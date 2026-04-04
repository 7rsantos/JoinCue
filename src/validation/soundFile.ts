import FileType from 'file-type';
import { parseBuffer } from 'music-metadata';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB in bytes
const MAX_DURATION = 20; // seconds
const ALLOWED_MIME_TYPES = ['audio/mpeg', 'audio/ogg', 'audio/wav', 'audio/x-wav'];

export type ValidationResult =
  | { valid: true; mime: string; ext: string }
  | { valid: false; reason: 'too_large' | 'wrong_format' | 'too_long' };

export async function validateSoundFile(buffer: Buffer, fileSize: number): Promise<ValidationResult> {
  if (fileSize > MAX_FILE_SIZE) {
    return { valid: false, reason: 'too_large' };
  }

  const type = await FileType.fromBuffer(buffer);
  if (!type || !ALLOWED_MIME_TYPES.includes(type.mime)) {
    return { valid: false, reason: 'wrong_format' };
  }

  const metadata = await parseBuffer(buffer, type.mime);
  const duration = metadata.format.duration ?? 0;
  if (duration > MAX_DURATION) {
    return { valid: false, reason: 'too_long' };
  }

  return { valid: true, mime: type.mime, ext: type.ext };
}
