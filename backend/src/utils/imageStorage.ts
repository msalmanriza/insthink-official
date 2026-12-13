import { randomUUID } from 'crypto';
import { promises as fs } from 'fs';
import path from 'path';
import { ApiError } from './ApiError';

// Resolves to backend/uploads in both dev (src/utils) and compiled (dist/utils).
export const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');
export const UPLOADS_PUBLIC_PATH = '/uploads';

const DATA_URL_PATTERN = /^data:(image\/[a-z0-9.+-]+);base64,([\s\S]+)$/i;

const MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
};

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

/**
 * Cheap magic-byte check so a spoofed MIME type in the data URL cannot smuggle
 * arbitrary content into the uploads directory.
 */
const matchesSignature = (mime: string, buffer: Buffer): boolean => {
  switch (mime) {
    case 'image/jpeg':
    case 'image/jpg':
      return buffer.length > 2 && buffer[0] === 0xff && buffer[1] === 0xd8;
    case 'image/png':
      return (
        buffer.length > 7 &&
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47
      );
    case 'image/gif':
      return buffer.length > 5 && buffer.subarray(0, 3).toString('ascii') === 'GIF';
    case 'image/webp':
      return (
        buffer.length > 11 &&
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    case 'image/avif':
      return (
        buffer.length > 11 &&
        buffer.subarray(4, 8).toString('ascii') === 'ftyp' &&
        /avi[fs]/.test(buffer.subarray(8, 12).toString('ascii'))
      );
    default:
      return false;
  }
};

export const isImageDataUrl = (value: string): boolean => /^data:image\//i.test(value);

/**
 * Persist a base64 image data URL to backend/uploads/<folder> and return the
 * public path (`/uploads/<folder>/<file>`). Non data URLs (http(s):// or a
 * relative path) are returned untouched so the admin picker can keep mixing
 * URL input with local uploads.
 */
export const persistImageDataUrl = async (
  value: string,
  folder: 'products' | 'categories'
): Promise<string> => {
  const raw = value.trim();
  if (!isImageDataUrl(raw)) {
    if (/^data:/i.test(raw)) {
      throw new ApiError(400, 'Unsupported image data URL.');
    }
    // Only allow http(s) URLs or local upload paths; reject javascript:, file:
    // and other schemes that could be abused when rendered as an image.
    if (/^https?:\/\//i.test(raw) || /^\/uploads\//i.test(raw)) {
      return raw;
    }
    if (raw.startsWith('/')) {
      return raw;
    }
    throw new ApiError(400, 'Image must be an upload, an http(s) URL, or a file path.');
  }

  const match = DATA_URL_PATTERN.exec(raw);
  if (!match) {
    throw new ApiError(400, 'Image data URL must be base64 encoded.');
  }

  const mime = match[1].toLowerCase();
  const extension = MIME_EXTENSIONS[mime];
  if (!extension) {
    throw new ApiError(400, 'Unsupported image type. Use JPG, PNG, WEBP, GIF or AVIF.');
  }

  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0) {
    throw new ApiError(400, 'Image data URL is empty.');
  }
  if (buffer.length > MAX_UPLOAD_BYTES) {
    throw new ApiError(400, 'Image is too large. Maximum size is 4 MB.');
  }
  if (!matchesSignature(mime, buffer)) {
    throw new ApiError(400, 'Image content does not match its declared type.');
  }

  const directory = path.join(UPLOADS_DIR, folder);
  await fs.mkdir(directory, { recursive: true });

  const filename = `${Date.now()}-${randomUUID()}.${extension}`;
  await fs.writeFile(path.join(directory, filename), buffer);

  return `${UPLOADS_PUBLIC_PATH}/${folder}/${filename}`;
};
