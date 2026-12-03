import crypto from 'crypto';
import dotenv from 'dotenv';

if (!process.env.NETLIFY) {
  dotenv.config({ override: process.env.NODE_ENV !== 'production' });
}

export class SessionConfigError extends Error {
  readonly code = 'missing_session_encryption_key' as const;
  readonly httpStatus = 500;

  constructor(message: string) {
    super(message);
    this.name = 'SessionConfigError';
  }
}

export interface SessionKeyOptions {
  /** Require CASE_SESSION_ENCRYPTION_KEY to be explicitly set (always true on Netlify). */
  requireConfiguredKey?: boolean;
}

let cachedSecretValue: string | null = null;
let cachedDerivedKey: Buffer | null = null;
let ephemeralLocalKey: Buffer | null = null;
let warnedMissingLocalKey = false;
let warnedMissingNetlifyKey = false;

function isStrictKeyRequired(options?: SessionKeyOptions): boolean {
  return Boolean(options?.requireConfiguredKey || process.env.NETLIFY);
}

/**
 * Derives a 32-byte (256-bit) encryption key from CASE_SESSION_ENCRYPTION_KEY.
 *
 * Supports:
 * - 64-char Hex string (32 bytes)
 * - Base64 32-byte string
 * - SHA-256 derivation from arbitrary passphrase string
 *
 * On Netlify (or when requireConfiguredKey is true), missing CASE_SESSION_ENCRYPTION_KEY
 * throws SessionConfigError and never falls back to a default key.
 * For local non-Netlify development only, an ephemeral in-memory key is generated per process.
 */
export function getValidatedEncryptionKey(options: SessionKeyOptions = {}): Buffer {
  const rawSecret =
    typeof process.env.CASE_SESSION_ENCRYPTION_KEY === 'string'
      ? process.env.CASE_SESSION_ENCRYPTION_KEY.trim()
      : '';

  if (!rawSecret) {
    if (isStrictKeyRequired(options)) {
      throw new SessionConfigError(
        'ยังไม่ได้ตั้งค่า CASE_SESSION_ENCRYPTION_KEY บนเซิร์ฟเวอร์ Netlify กรุณากำหนดตัวแปรสภาพแวดล้อมนี้ใน Netlify ก่อนใช้งาน'
      );
    }

    if (!ephemeralLocalKey) {
      ephemeralLocalKey = crypto.randomBytes(32);
    }
    if (!warnedMissingLocalKey) {
      warnedMissingLocalKey = true;
      console.warn(
        '[Session Security] CASE_SESSION_ENCRYPTION_KEY is not set; using an ephemeral in-memory session key for this local process. Set CASE_SESSION_ENCRYPTION_KEY explicitly in production.'
      );
    }
    return ephemeralLocalKey;
  }

  if (cachedDerivedKey && cachedSecretValue === rawSecret) {
    return cachedDerivedKey;
  }

  let derived: Buffer | null = null;

  // A. Exactly 64 hexadecimal characters (32 bytes)
  if (/^[0-9a-fA-F]{64}$/.test(rawSecret)) {
    derived = Buffer.from(rawSecret, 'hex');
  }
  // B. Valid Base64 that decodes to exactly 32 bytes
  else if (/^(?:[A-Za-z0-9+/]{43}=|[A-Za-z0-9+/]{42}==|[A-Za-z0-9+/]{44})$/.test(rawSecret)) {
    const decoded = Buffer.from(rawSecret, 'base64');
    if (decoded.length === 32) {
      derived = decoded;
    }
  }
  // C. Passphrase fallback: Derive 32-byte key using SHA-256
  if (!derived) {
    derived = crypto.createHash('sha256').update(rawSecret).digest();
  }

  cachedSecretValue = rawSecret;
  cachedDerivedKey = derived;
  return derived;
}

export function validateEncryptionKeyStartup(options: SessionKeyOptions = {}): void {
  const rawSecret =
    typeof process.env.CASE_SESSION_ENCRYPTION_KEY === 'string'
      ? process.env.CASE_SESSION_ENCRYPTION_KEY.trim()
      : '';

  if (!rawSecret && isStrictKeyRequired(options)) {
    if (!warnedMissingNetlifyKey) {
      warnedMissingNetlifyKey = true;
      console.error(
        '[Session Security] CASE_SESSION_ENCRYPTION_KEY is missing in Netlify runtime. Session endpoints will return a configuration error until it is set.'
      );
    }
    return;
  }

  getValidatedEncryptionKey(options);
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
export function createCaseSessionToken(
  caseId: string,
  ttlMs: number = 2 * 60 * 60 * 1000,
  options: SessionKeyOptions = {}
): string {
  const key = getValidatedEncryptionKey(options);
  const now = Date.now();
  const payload: CaseSessionPayload = {
    caseId,
    nonce: crypto.randomBytes(16).toString('hex'),
    createdAt: now,
    expiresAt: now + ttlMs,
  };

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
 * Validates encryption key configuration first (re-throwing SessionConfigError on Netlify when unset),
 * then verifies version, ciphertext integrity via auth tag, expiration, and payload structure.
 * Returns null safely on tampering, truncation, invalid signature, or expiration.
 */
export function verifyCaseSessionToken(
  token: string,
  options: SessionKeyOptions = {}
): CaseSessionPayload | null {
  // Enforce required encryption key before evaluating any token so missing Netlify config
  // always surfaces as a configuration error and never accepts a default-key session.
  const key = getValidatedEncryptionKey(options);

  try {
    if (!token || typeof token !== 'string') return null;

    const parts = token.split('.');
    if (parts.length !== 4 || parts[0] !== 'v1') return null;

    const [, ivBase64, ciphertextBase64, authTagBase64] = parts;
    const iv = Buffer.from(ivBase64, 'base64url');
    const ciphertext = Buffer.from(ciphertextBase64, 'base64url');
    const authTag = Buffer.from(authTagBase64, 'base64url');

    if (iv.length !== 12 || authTag.length !== 16) return null;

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
  } catch (err: unknown) {
    if (err instanceof SessionConfigError) {
      throw err;
    }
    // Fail closed safely without exposing cryptographic details
    return null;
  }
}



