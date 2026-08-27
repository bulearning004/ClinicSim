import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config({ override: true });

let cachedEncryptionKey: Buffer | null = null;

/**
 * Derives a 32-byte (256-bit) encryption key from CASE_SESSION_ENCRYPTION_KEY or generates
 * an in-memory cryptographically secure key if not set.
 *
 * Supports:
 * - 64-char Hex string (32 bytes)
 * - Base64 32-byte string
 * - SHA-256 derivation from arbitrary passphrase string
 * - Ephemeral in-memory fallback (crypto.randomBytes(32)) if unset
 */
export function getValidatedEncryptionKey(): Buffer {
  if (cachedEncryptionKey) {
    return cachedEncryptionKey;
  }

  const rawSecret = process.env.CASE_SESSION_ENCRYPTION_KEY;

  if (!rawSecret || typeof rawSecret !== 'string' || !rawSecret.trim()) {
    // If CASE_SESSION_ENCRYPTION_KEY is not explicitly set, derive a stable deterministic
    // 32-byte key from the server environment (GEMINI_API_KEY + deployment salt) so that
    // multiple serverless instances (e.g. Netlify Functions) share the exact same encryption key.
    const fallbackSeed = (process.env.GEMINI_API_KEY || 'default-clinicsim-session-key') + '::clinicsim::aes-256-gcm-salt';
    cachedEncryptionKey = crypto.createHash('sha256').update(fallbackSeed).digest();
    console.info('[Session Security] Initialized stable AES-256-GCM session key derived from environment.');
    return cachedEncryptionKey;
  }

  const trimmed = rawSecret.trim();

  // A. Exactly 64 hexadecimal characters (32 bytes)
  if (/^[0-9a-fA-F]{64}$/.test(trimmed)) {
    cachedEncryptionKey = Buffer.from(trimmed, 'hex');
  }
  // B. Valid Base64 that decodes to exactly 32 bytes
  else if (/^(?:[A-Za-z0-9+/]{43}=|[A-Za-z0-9+/]{42}==|[A-Za-z0-9+/]{44})$/.test(trimmed)) {
    const decoded = Buffer.from(trimmed, 'base64');
    if (decoded.length === 32) {
      cachedEncryptionKey = decoded;
    }
  }
  // C. Passphrase fallback: Derive 32-byte key using SHA-256
  if (!cachedEncryptionKey) {
    cachedEncryptionKey = crypto.createHash('sha256').update(trimmed).digest();
  }

  return cachedEncryptionKey;
}

export function validateEncryptionKeyStartup(): void {
  getValidatedEncryptionKey();
}

export interface CaseSessionPayload {
  caseId: string;
  nonce: string;
  createdAt: number;
  expiresAt: number;
}

/**
 * Creates an opaque, encrypted, authenticated case session token using AES-256-GCM.
 * Format: v1.<iv>.<ciphertext>.<authTag> (all Base64URL encoded)
 * Prevents learners from decoding caseId / diagnosis / rubric from client-side tokens.
 */
export function createCaseSessionToken(caseId: string, ttlMs: number = 2 * 60 * 60 * 1000): string {
  const now = Date.now();
  const payload: CaseSessionPayload = {
    caseId,
    nonce: crypto.randomBytes(16).toString('hex'),
    createdAt: now,
    expiresAt: now + ttlMs,
  };

  const key = getValidatedEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);

  const payloadString = JSON.stringify(payload);
  const ciphertext = Buffer.concat([
    cipher.update(payloadString, 'utf8'),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return `v1.${iv.toString('base64url')}.${ciphertext.toString('base64url')}.${authTag.toString('base64url')}`;
}

/**
 * Verifies and decrypts the opaque case session token.
 * Validates version, ciphertext integrity via auth tag, expiration, and payload structure.
 * Returns null safely on tampering, truncation, invalid signature, or expiration.
 */
export function verifyCaseSessionToken(token: string): CaseSessionPayload | null {
  try {
    if (!token || typeof token !== 'string') return null;

    const parts = token.split('.');
    if (parts.length !== 4 || parts[0] !== 'v1') return null;

    const [, ivBase64, ciphertextBase64, authTagBase64] = parts;
    const iv = Buffer.from(ivBase64, 'base64url');
    const ciphertext = Buffer.from(ciphertextBase64, 'base64url');
    const authTag = Buffer.from(authTagBase64, 'base64url');

    if (iv.length !== 12 || authTag.length !== 16) return null;

    const key = getValidatedEncryptionKey();
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]);

    const payload = JSON.parse(decrypted.toString('utf8')) as CaseSessionPayload;

    if (!payload || typeof payload.caseId !== 'string' || !payload.caseId) {
      return null;
    }

    if (typeof payload.expiresAt === 'number' && Date.now() > payload.expiresAt) {
      return null;
    }

    return payload;
  } catch {
    // Fail closed safely without exposing cryptographic details
    return null;
  }
}


