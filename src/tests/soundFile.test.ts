import { describe, it, expect, vi, beforeEach } from 'vitest';
import { validateSoundFile } from '../validation/soundFile';

// Mock file-type and music-metadata so tests don't need real audio files
vi.mock('file-type', () => ({
  default: { fromBuffer: vi.fn() },
}));

vi.mock('music-metadata', () => ({
  parseBuffer: vi.fn(),
}));

import FileType from 'file-type';
import { parseBuffer } from 'music-metadata';

const DUMMY_BUFFER = Buffer.alloc(1);
const VALID_SIZE = 1024; // 1KB — well under the 5MB limit

beforeEach(() => {
  vi.clearAllMocks();
});

describe('validateSoundFile — size check', () => {
  it('rejects files over 10MB', async () => {
    const result = await validateSoundFile(DUMMY_BUFFER, 11 * 1024 * 1024);
    expect(result).toEqual({ valid: false, reason: 'too_large' });
  });

  it('accepts files exactly at 10MB', async () => {
    vi.mocked(FileType.fromBuffer).mockResolvedValue({ mime: 'audio/mpeg', ext: 'mp3' } as any);
    vi.mocked(parseBuffer).mockResolvedValue({ format: { duration: 10 } } as any);
    const result = await validateSoundFile(DUMMY_BUFFER, 10 * 1024 * 1024);
    expect(result).toEqual({ valid: true, mime: 'audio/mpeg', ext: 'mp3' });
  });
});

describe('validateSoundFile — format check', () => {
  it('rejects files with an unrecognized format (file-type returns nothing)', async () => {
    vi.mocked(FileType.fromBuffer).mockResolvedValue(undefined);
    const result = await validateSoundFile(DUMMY_BUFFER, VALID_SIZE);
    expect(result).toEqual({ valid: false, reason: 'wrong_format' });
  });

  it('rejects files with an unsupported mime type (e.g. video/mp4)', async () => {
    vi.mocked(FileType.fromBuffer).mockResolvedValue({ mime: 'video/mp4', ext: 'mp4' } as any);
    const result = await validateSoundFile(DUMMY_BUFFER, VALID_SIZE);
    expect(result).toEqual({ valid: false, reason: 'wrong_format' });
  });

  it('accepts MP3 files', async () => {
    vi.mocked(FileType.fromBuffer).mockResolvedValue({ mime: 'audio/mpeg', ext: 'mp3' } as any);
    vi.mocked(parseBuffer).mockResolvedValue({ format: { duration: 10 } } as any);
    const result = await validateSoundFile(DUMMY_BUFFER, VALID_SIZE);
    expect(result).toEqual({ valid: true, mime: 'audio/mpeg', ext: 'mp3' });
  });

  it('accepts OGG files', async () => {
    vi.mocked(FileType.fromBuffer).mockResolvedValue({ mime: 'audio/ogg', ext: 'ogg' } as any);
    vi.mocked(parseBuffer).mockResolvedValue({ format: { duration: 10 } } as any);
    const result = await validateSoundFile(DUMMY_BUFFER, VALID_SIZE);
    expect(result).toEqual({ valid: true, mime: 'audio/ogg', ext: 'ogg' });
  });

  it('accepts WAV files', async () => {
    vi.mocked(FileType.fromBuffer).mockResolvedValue({ mime: 'audio/wav', ext: 'wav' } as any);
    vi.mocked(parseBuffer).mockResolvedValue({ format: { duration: 10 } } as any);
    const result = await validateSoundFile(DUMMY_BUFFER, VALID_SIZE);
    expect(result).toEqual({ valid: true, mime: 'audio/wav', ext: 'wav' });
  });
});

describe('validateSoundFile — duration check', () => {
  it('rejects files over 20 seconds', async () => {
    vi.mocked(FileType.fromBuffer).mockResolvedValue({ mime: 'audio/mpeg', ext: 'mp3' } as any);
    vi.mocked(parseBuffer).mockResolvedValue({ format: { duration: 21 } } as any);
    const result = await validateSoundFile(DUMMY_BUFFER, VALID_SIZE);
    expect(result).toEqual({ valid: false, reason: 'too_long' });
  });

  it('accepts files exactly at 20 seconds', async () => {
    vi.mocked(FileType.fromBuffer).mockResolvedValue({ mime: 'audio/mpeg', ext: 'mp3' } as any);
    vi.mocked(parseBuffer).mockResolvedValue({ format: { duration: 20 } } as any);
    const result = await validateSoundFile(DUMMY_BUFFER, VALID_SIZE);
    expect(result).toEqual({ valid: true, mime: 'audio/mpeg', ext: 'mp3' });
  });

  it('treats missing duration metadata as 0 seconds (accepts the file)', async () => {
    vi.mocked(FileType.fromBuffer).mockResolvedValue({ mime: 'audio/mpeg', ext: 'mp3' } as any);
    vi.mocked(parseBuffer).mockResolvedValue({ format: {} } as any);
    const result = await validateSoundFile(DUMMY_BUFFER, VALID_SIZE);
    expect(result).toEqual({ valid: true, mime: 'audio/mpeg', ext: 'mp3' });
  });
});
