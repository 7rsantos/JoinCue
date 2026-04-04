import { VoiceState } from 'discord.js';
import prisma from '../lib/db';
import { enqueue, isInCooldown, isBusyInAnotherChannel, isQueueFull } from '../lib/audio';

/**
 * Handles the voiceStateUpdate event fired by Discord whenever a user's voice state
 * changes in a server (joining, leaving, muting, deafening, switching channels, etc.).
 *
 * This handler only acts when a user has moved into a voice channel — either by
 * joining from outside, or by switching from one channel to another. All other state
 * changes (mute, unmute, deafen, server mute, etc.) are ignored.
 *
 * @param oldState - The user's voice state before the change.
 * @param newState - The user's voice state after the change.
 */
export async function handleVoiceStateUpdate(oldState: VoiceState, newState: VoiceState): Promise<void> {
  // Ignore bots (including ourselves)
  if (newState.member?.user.bot) return;

  // Only act when a user has entered a channel.
  // newState.channelId is null if the user is not in any channel.
  // If old and new channel are the same, it's a mute/deafen — not a channel move.
  const userJoinedChannel =
    newState.channelId !== null &&
    newState.channelId !== oldState.channelId;

  if (!userJoinedChannel) return;

  const guildId = newState.guild.id;
  const channelId = newState.channelId!;

  // Check cooldown — the 2-second window after the queue empties
  if (isInCooldown(guildId)) return;

  // Check if the channel is whitelisted for join sounds
  const whitelisted = await prisma.whitelistedChannel.findUnique({
    where: { guildId_channelId: { guildId, channelId } },
  });
  if (!whitelisted) return;

  // Check if the user has a sound set for this server
  const userId = newState.member!.id;
  const userSound = await prisma.userSound.findUnique({
    where: { userId_guildId: { userId, guildId } },
  });
  if (!userSound) return;

  // Check if the bot is already busy in a different voice channel in this server
  if (isBusyInAnotherChannel(guildId, channelId)) return;

  // Check if the queue is already full
  if (isQueueFull(guildId)) return;

  // All checks passed — add the sound to the queue
  enqueue(guildId, channelId, userSound.fileKey, newState.guild);
}
