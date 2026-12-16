import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { BadRequestError } from './errors';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export const imageUploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(
        new BadRequestError(
          'Only JPEG, PNG, and WebP images up to 5MB are allowed'
        )
      );
      return;
    }
    cb(null, true);
  },
});

/**
 * Store an uploaded image to Cloudinary when credentials are configured,
 * or safely persist locally under `/uploads` in development.
 */
export async function storeImageBuffer(
  buffer: Buffer,
  mimetype: string,
  folder = 'profiles'
): Promise<{ url: string; publicId: string }> {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (cloudName && apiKey && apiSecret) {
    const timestamp = Math.floor(Date.now() / 1000);
    const paramsToSign = `folder=soulmate/${folder}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto
      .createHash('sha1')
      .update(paramsToSign)
      .digest('hex');

    const form = new FormData();
    const blob = new Blob([new Uint8Array(buffer)], { type: mimetype });
    form.append('file', blob);
    form.append('api_key', apiKey);
    form.append('timestamp', String(timestamp));
    form.append('folder', `soulmate/${folder}`);
    form.append('signature', signature);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      { method: 'POST', body: form }
    );

    if (response.ok) {
      const json = (await response.json()) as {
        secure_url: string;
        public_id: string;
      };
      return { url: json.secure_url, publicId: json.public_id };
    }
  }

  // Local fallback storage for development environments without Cloudinary keys
  const ext =
    mimetype === 'image/png'
      ? 'png'
      : mimetype === 'image/webp'
        ? 'webp'
        : 'jpg';
  const fileName = `${crypto.randomUUID()}.${ext}`;
  const targetDir = path.resolve(process.cwd(), 'uploads', folder);
  await fs.promises.mkdir(targetDir, { recursive: true });
  await fs.promises.writeFile(path.join(targetDir, fileName), buffer);

  return {
    url: `/uploads/${folder}/${fileName}`,
    publicId: `local:${folder}/${fileName}`,
  };
}
