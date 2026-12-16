import crypto from 'crypto';
import bcrypt from 'bcryptjs';

const BCRYPT_COST = 12;

/** Hash a user password with bcrypt. */
export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_COST);
}

/** Verify a plaintext password against a stored bcrypt hash. */
export async function verifyPassword(
  plain: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

/** Generate a cryptographically random 6-digit numeric OTP code. */
export function generateOtpCode(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

/** Hash an arbitrary token or OTP code with SHA-256 for safe database lookup. */
export function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

/** Constant-time equality check for two hex digests. */
export function safeCompareHashes(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/** Generate a random opaque token for refresh cookies. */
export function generateOpaqueToken(): string {
  return crypto.randomBytes(48).toString('hex');
}
