import {
  joinVoiceChannel,
  createAudioPlayer,
  createAudioResource,
  AudioPlayerStatus,
  StreamType,
  entersState,
  VoiceConnection,
  AudioPlayer,
} from '@discordjs/voice';
import { Readable } from 'stream';
import { Guild } from 'discord.js';
import { getPublicUrl } from './r2';

/** How long to wait (in milliseconds) after the queue empties before new sounds can trigger. */
const COOLDOWN_MS = 2000;

/** Maximum number of sounds that can be waiting in the queue at once. Joins beyond this are dropped. */
const MAX_QUEUE_SIZE = 3;

/**
 * Represents a single sound waiting to be played.
 */
interface QueueItem {
  /** The R2 file key used to build the public URL for streaming (e.g. "456/123/1711929600000.mp3"). */
  fileKey: string;
  /** The Discord voice channel ID the bot should join to play this sound. */
  channelId: string;
}

/**
 * All audio-related state for a single Discord server (guild).
 * One of these exists per server, stored in the guildStates Map.
 */
interface GuildAudioState {
  /** The ordered list of sounds waiting to be played. First item plays next. */
  queue: QueueItem[];
  /**
   * The bot's active voice connection for this server, or null if the bot is not
   * currently connected to any voice channel in this server.
   */
  connection: VoiceConnection | null;
  /**
   * The audio player responsible for playing sounds through the voice connection.
   * Null when the bot is not connected. One player is reused for the entire queue.
   */
  player: AudioPlayer | null;
  /**
   * A Unix timestamp (milliseconds) representing when the cooldown expires.
   * If Date.now() is less than this value, new sounds cannot be triggered.
   * Set to 0 by default, meaning no cooldown is active.
   */
  cooldownUntil: number;
  /**
   * Whether the bot is currently working through the queue (joining, playing, or
   * waiting between sounds). Prevents two processQueue loops from running at once
   * for the same server.
   */
  isProcessing: boolean;
}

/**
 * In-memory store of audio state for every active server.
 * Keyed by Discord guild ID. State is lost if the bot restarts — this is intentional,
 * since the queue is short-lived and the cooldown is only 2 seconds.
 */
const guildStates = new Map<string, GuildAudioState>();

/**
 * Returns the audio state for a given server, creating a fresh default state
 * if this server has not been seen before.
 *
 * @param guildId - The Discord guild (server) ID.
 * @returns The current audio state for that server.
 */
function getState(guildId: string): GuildAudioState {
  if (!guildStates.has(guildId)) {
    guildStates.set(guildId, {
      queue: [],
      connection: null,
      player: null,
      cooldownUntil: 0,
      isProcessing: false,
    });
  }
  return guildStates.get(guildId)!;
}

/**
 * Returns true if this server is currently in cooldown, meaning new join sounds
 * should be ignored. The cooldown starts after the queue empties and lasts 2 seconds.
 *
 * @param guildId - The Discord guild (server) ID.
 */
export function isInCooldown(guildId: string): boolean {
  return Date.now() < getState(guildId).cooldownUntil;
}

/**
 * Returns true if the bot is currently connected to a voice channel in this server
 * that is different from the given channel. Used to enforce the rule that the bot
 * ignores joins in other channels while it is busy.
 *
 * @param guildId - The Discord guild (server) ID.
 * @param channelId - The voice channel ID the user just joined.
 */
export function isBusyInAnotherChannel(guildId: string, channelId: string): boolean {
  const state = getState(guildId);
  if (!state.connection) return false;
  return state.connection.joinConfig.channelId !== channelId;
}

/**
 * Returns true if the queue for this server is already at the maximum size (3).
 * Join events received when the queue is full are silently dropped.
 *
 * @param guildId - The Discord guild (server) ID.
 */
export function isQueueFull(guildId: string): boolean {
  return getState(guildId).queue.length >= MAX_QUEUE_SIZE;
}

/**
 * Adds a sound to the back of the queue for this server and starts processing
 * if the bot is not already doing so. Used for automatic join sounds.
 *
 * @param guildId - The Discord guild (server) ID.
 * @param channelId - The voice channel ID to join and play the sound in.
 * @param fileKey - The R2 file key for the sound to play.
 * @param guild - The Discord Guild object, needed to join the voice channel.
 */
export function enqueue(guildId: string, channelId: string, fileKey: string, guild: Guild): void {
  const state = getState(guildId);
  state.queue.push({ fileKey, channelId });
  if (!state.isProcessing) {
    processQueue(guildId, guild);
  }
}

/**
 * Adds a sound to the front of the queue for this server, bypassing the queue cap
 * and cooldown. Used by the /joincue preview command so the user hears their sound
 * immediately without waiting behind others.
 *
 * @param guildId - The Discord guild (server) ID.
 * @param channelId - The voice channel ID the user is currently in.
 * @param fileKey - The R2 file key for the sound to preview.
 * @param guild - The Discord Guild object, needed to join the voice channel.
 */
export function enqueuePreview(guildId: string, channelId: string, fileKey: string, guild: Guild): void {
  const state = getState(guildId);
  state.queue.unshift({ fileKey, channelId });
  if (!state.isProcessing) {
    processQueue(guildId, guild);
  }
}

/**
 * The core playback loop. Plays the next sound in the queue, waits for it to finish,
 * then calls itself to handle the next item. When the queue is empty, disconnects
 * from the voice channel and starts the cooldown timer.
 *
 * If a sound fails to play (e.g. the channel was deleted, permissions were revoked,
 * or the R2 URL was unreachable), the error is logged and the loop moves on to the
 * next item rather than stopping entirely.
 *
 * This function is intentionally not exported — only enqueue and enqueuePreview
 * should trigger it.
 *
 * @param guildId - The Discord guild (server) ID.
 * @param guild - The Discord Guild object, needed to join voice channels.
 */
async function processQueue(guildId: string, guild: Guild): Promise<void> {
  const state = getState(guildId);

  if (state.queue.length === 0) {
    // Queue is empty — clean up and start cooldown
    if (state.connection) {
      state.connection.destroy();
      state.connection = null;
    }
    state.player = null;
    state.isProcessing = false;
    state.cooldownUntil = Date.now() + COOLDOWN_MS;
    return;
  }

  state.isProcessing = true;
  const item = state.queue.shift()!;

  try {
    // Join the voice channel if not already connected
    if (!state.connection) {
      state.connection = joinVoiceChannel({
        channelId: item.channelId,
        guildId,
        adapterCreator: guild.voiceAdapterCreator,
      });
    }

    // Create one audio player per server and reuse it across queue items
    if (!state.player) {
      state.player = createAudioPlayer();
      state.connection.subscribe(state.player);
      // Log player errors — without this listener they are silently swallowed
      state.player.on('error', (error) => {
        console.error(`[audio] Player error for guild ${guildId}:`, error);
      });
    }

    // Fetch the audio file from R2 in Node.js and pass the stream to FFmpeg.
    // Passing a URL string directly to createAudioResource makes FFmpeg fetch
    // the URL itself, which fails in some hosted environments.
    const url = getPublicUrl(item.fileKey);
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Failed to fetch audio from R2: ${response.status} ${response.statusText}`);
    const buffer = Buffer.from(await response.arrayBuffer());
    const resource = createAudioResource(Readable.from(buffer), { inputType: StreamType.Arbitrary });
    state.player.play(resource);

    // Wait until the player goes idle (sound finished). Timeout is set to 30 seconds,
    // which comfortably covers the 20-second maximum sound duration.
    await entersState(state.player, AudioPlayerStatus.Idle, 30_000);
  } catch (error) {
    console.error(`[audio] Error playing sound for guild ${guildId}:`, error);
  }

  // Move on to the next item in the queue
  processQueue(guildId, guild);
}

// ─── Test helpers ────────────────────────────────────────────────────────────
// These are only intended for use in unit tests. They are prefixed with _
// to make their test-only purpose clear.

/**
 * Removes all state for a guild. Call this in beforeEach to ensure tests
 * don't bleed state into each other.
 *
 * @param guildId - The guild ID to clear.
 */
export function _resetGuildState(guildId: string): void {
  guildStates.delete(guildId);
}

/**
 * Directly sets specific state properties for a guild. Used in tests to
 * set up scenarios (e.g. active cooldown, bot connected to a channel)
 * without needing to run the full audio playback flow.
 *
 * @param guildId - The guild ID to modify.
 * @param overrides - The state properties to set.
 */
export function _setStateForTest(guildId: string, overrides: {
  cooldownUntil?: number;
  connection?: VoiceConnection | null;
  isProcessing?: boolean;
  queueSize?: number;
}): void {
  const state = getState(guildId);
  if (overrides.cooldownUntil !== undefined) state.cooldownUntil = overrides.cooldownUntil;
  if (overrides.connection !== undefined) state.connection = overrides.connection;
  if (overrides.isProcessing !== undefined) state.isProcessing = overrides.isProcessing;
  if (overrides.queueSize !== undefined) {
    state.queue = Array(overrides.queueSize).fill({ fileKey: 'test.mp3', channelId: 'channel-1' });
  }
}
