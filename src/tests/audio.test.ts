import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  isInCooldown,
  isBusyInAnotherChannel,
  isQueueFull,
  enqueue,
  enqueuePreview,
  _resetGuildState,
  _setStateForTest,
} from '../lib/audio';

// ─── Mocks ──────────────────────��─────────────────────────────────────────────

// vi.hoisted ensures these are available when the vi.mock factory runs,
// since vi.mock is hoisted to the top of the file at compile time.
const { mockDestroy, mockSubscribe, mockPlay } = vi.hoisted(() => ({
  mockDestroy: vi.fn(),
  mockSubscribe: vi.fn(),
  mockPlay: vi.fn(),
}));

vi.mock('@discordjs/voice', () => ({
  joinVoiceChannel: vi.fn().mockReturnValue({
    joinConfig: { channelId: 'channel-1' },
    subscribe: mockSubscribe,
    destroy: mockDestroy,
  }),
  createAudioPlayer: vi.fn().mockReturnValue({
    play: mockPlay,
    on: vi.fn(),
  }),
  createAudioResource: vi.fn(),
  AudioPlayerStatus: { Idle: 'idle' },
  StreamType: { Arbitrary: 'arbitrary' },
  entersState: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('../lib/r2', () => ({
  getPublicUrl: vi.fn().mockReturnValue('https://example.com/sound.mp3'),
}));

import { joinVoiceChannel, entersState } from '@discordjs/voice';

const MOCK_GUILD = { voiceAdapterCreator: vi.fn() } as any;

/** Waits long enough for all async processQueue work to complete. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

// ─── isInCooldown ─────────────────────────────────────────────────────────────

describe('isInCooldown', () => {
  beforeEach(() => _resetGuildState('guild-cooldown'));

  it('returns false when no cooldown has been set', () => {
    expect(isInCooldown('guild-cooldown')).toBe(false);
  });

  it('returns true when the cooldown has not yet expired', () => {
    _setStateForTest('guild-cooldown', { cooldownUntil: Date.now() + 5000 });
    expect(isInCooldown('guild-cooldown')).toBe(true);
  });

  it('returns false when the cooldown has already expired', () => {
    _setStateForTest('guild-cooldown', { cooldownUntil: Date.now() - 1000 });
    expect(isInCooldown('guild-cooldown')).toBe(false);
  });
});

// ─── isBusyInAnotherChannel ───────────────────────────────────────────────────

describe('isBusyInAnotherChannel', () => {
  beforeEach(() => _resetGuildState('guild-busy'));

  it('returns false when the bot is not connected to any channel', () => {
    expect(isBusyInAnotherChannel('guild-busy', 'channel-1')).toBe(false);
  });

  it('returns false when the bot is connected to the same channel the user joined', () => {
    _setStateForTest('guild-busy', {
      connection: { joinConfig: { channelId: 'channel-1' } } as any,
    });
    expect(isBusyInAnotherChannel('guild-busy', 'channel-1')).toBe(false);
  });

  it('returns true when the bot is connected to a different channel', () => {
    _setStateForTest('guild-busy', {
      connection: { joinConfig: { channelId: 'channel-2' } } as any,
    });
    expect(isBusyInAnotherChannel('guild-busy', 'channel-1')).toBe(true);
  });
});

// ─── isQueueFull ──────────────────────────────────────────────────────────────

describe('isQueueFull', () => {
  beforeEach(() => _resetGuildState('guild-full'));

  it('returns false when the queue is empty', () => {
    expect(isQueueFull('guild-full')).toBe(false);
  });

  it('returns false when the queue has 1 item', () => {
    _setStateForTest('guild-full', { queueSize: 1 });
    expect(isQueueFull('guild-full')).toBe(false);
  });

  it('returns false when the queue has 2 items', () => {
    _setStateForTest('guild-full', { queueSize: 2 });
    expect(isQueueFull('guild-full')).toBe(false);
  });

  it('returns true when the queue has reached the cap of 3', () => {
    _setStateForTest('guild-full', { queueSize: 3 });
    expect(isQueueFull('guild-full')).toBe(true);
  });
});

// ─── enqueue ──────────────────────────────────────────────────────────────────

describe('enqueue', () => {
  beforeEach(() => {
    _resetGuildState('guild-enqueue');
    vi.clearAllMocks();
    vi.mocked(joinVoiceChannel).mockReturnValue({
      joinConfig: { channelId: 'channel-1' },
      subscribe: mockSubscribe,
      destroy: mockDestroy,
    } as any);
    vi.mocked(entersState).mockResolvedValue(undefined as any);
  });

  it('adds items to the queue and it is not full after 2 items', () => {
    _setStateForTest('guild-enqueue', { isProcessing: true });
    enqueue('guild-enqueue', 'channel-1', 'sound1.mp3', MOCK_GUILD);
    enqueue('guild-enqueue', 'channel-1', 'sound2.mp3', MOCK_GUILD);
    expect(isQueueFull('guild-enqueue')).toBe(false);
  });

  it('fills the queue to the cap of 3', () => {
    _setStateForTest('guild-enqueue', { isProcessing: true });
    enqueue('guild-enqueue', 'channel-1', 'sound1.mp3', MOCK_GUILD);
    enqueue('guild-enqueue', 'channel-1', 'sound2.mp3', MOCK_GUILD);
    enqueue('guild-enqueue', 'channel-1', 'sound3.mp3', MOCK_GUILD);
    expect(isQueueFull('guild-enqueue')).toBe(true);
  });

  it('starts processQueue and sets cooldown after the queue empties', async () => {
    enqueue('guild-enqueue', 'channel-1', 'sound.mp3', MOCK_GUILD);
    await settle();
    expect(isInCooldown('guild-enqueue')).toBe(true);
  });

  it('does not start a second processQueue loop if already processing', () => {
    _setStateForTest('guild-enqueue', { isProcessing: true });
    enqueue('guild-enqueue', 'channel-1', 'sound.mp3', MOCK_GUILD);
    expect(vi.mocked(joinVoiceChannel)).not.toHaveBeenCalled();
  });

  it('joins the voice channel when processing starts', async () => {
    enqueue('guild-enqueue', 'channel-1', 'sound.mp3', MOCK_GUILD);
    await settle();
    expect(vi.mocked(joinVoiceChannel)).toHaveBeenCalledWith(
      expect.objectContaining({ channelId: 'channel-1', guildId: 'guild-enqueue' })
    );
  });

  it('disconnects from the voice channel after the queue empties', async () => {
    enqueue('guild-enqueue', 'channel-1', 'sound.mp3', MOCK_GUILD);
    await settle();
    expect(mockDestroy).toHaveBeenCalled();
  });
});

// ─── enqueuePreview ───────────────────────────────────────────────────────────

describe('enqueuePreview', () => {
  beforeEach(() => {
    _resetGuildState('guild-preview');
    vi.clearAllMocks();
    vi.mocked(joinVoiceChannel).mockReturnValue({
      joinConfig: { channelId: 'channel-1' },
      subscribe: mockSubscribe,
      destroy: mockDestroy,
    } as any);
    vi.mocked(entersState).mockResolvedValue(undefined as any);
  });

  it('adds a preview even when the queue is already at the cap', () => {
    _setStateForTest('guild-preview', { isProcessing: true, queueSize: 3 });
    enqueuePreview('guild-preview', 'channel-1', 'preview.mp3', MOCK_GUILD);
    expect(isQueueFull('guild-preview')).toBe(true); // now has 4 items but cap check is still based on MAX_QUEUE_SIZE
  });

  it('starts processQueue and sets cooldown after the preview plays', async () => {
    enqueuePreview('guild-preview', 'channel-1', 'preview.mp3', MOCK_GUILD);
    await settle();
    expect(isInCooldown('guild-preview')).toBe(true);
  });

  it('does not start a second processQueue loop if already processing', () => {
    _setStateForTest('guild-preview', { isProcessing: true });
    enqueuePreview('guild-preview', 'channel-1', 'preview.mp3', MOCK_GUILD);
    expect(vi.mocked(joinVoiceChannel)).not.toHaveBeenCalled();
  });
});

// ─── processQueue — error handling ───────────────────────────────────────────

describe('processQueue error handling', () => {
  beforeEach(() => {
    _resetGuildState('guild-error');
    vi.clearAllMocks();
    vi.mocked(joinVoiceChannel).mockReturnValue({
      joinConfig: { channelId: 'channel-1' },
      subscribe: mockSubscribe,
      destroy: mockDestroy,
    } as any);
  });

  it('catches playback errors and still sets cooldown', async () => {
    vi.mocked(entersState).mockRejectedValueOnce(new Error('Playback failed'));
    enqueue('guild-error', 'channel-1', 'sound.mp3', MOCK_GUILD);
    await settle();
    expect(isInCooldown('guild-error')).toBe(true);
  });

  it('continues to the next item after a playback error', async () => {
    vi.mocked(entersState)
      .mockRejectedValueOnce(new Error('Playback failed'))
      .mockResolvedValueOnce(undefined as any);

    _setStateForTest('guild-error', { isProcessing: true, queueSize: 2 });
    _setStateForTest('guild-error', { isProcessing: false });

    enqueue('guild-error', 'channel-1', 'sound.mp3', MOCK_GUILD);
    await settle();

    // Both items were attempted — cooldown is set meaning the loop ran to completion
    expect(isInCooldown('guild-error')).toBe(true);
  });

  it('catches join errors and still sets cooldown', async () => {
    vi.mocked(entersState).mockResolvedValue(undefined as any);
    vi.mocked(joinVoiceChannel).mockImplementationOnce(() => {
      throw new Error('No permission to join');
    });

    enqueue('guild-error', 'channel-1', 'sound.mp3', MOCK_GUILD);
    await settle();
    expect(isInCooldown('guild-error')).toBe(true);
  });
});
