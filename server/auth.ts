import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const PASSKEYS_PATH = path.join(DATA_DIR, 'passkeys.json');

// Session secret uses env var if provided, or stable in-memory randomBytes(32) fallback
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

export interface SessionPayload {
  userId: string;
  email: string;
  exp: number;
}

export interface StoredPasskey {
  id: string; // base64url credentialId or pin_<id>
  userId: string;
  email: string;
  deviceName: string;
  kind?: 'webauthn' | 'pin';
  pinHash?: string;
  createdAt: string;
}

export type PublicPasskey = Omit<StoredPasskey, 'pinHash'>;

function toPublicPasskey(p: StoredPasskey): PublicPasskey {
  return {
    id: p.id,
    userId: p.userId,
    email: p.email,
    deviceName: p.deviceName,
    kind: p.kind || 'webauthn',
    createdAt: p.createdAt,
  };
}

interface ResetEntry {
  code: string;
  email: string;
  expiresAt: number;
}

const resetCodes = new Map<string, ResetEntry>();
const webauthnChallenges = new Map<string, { challenge: string; userId?: string; exp: number }>();

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = String(storedHash).split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function createSessionToken(userId: string, email: string, rememberMe = false): string {
  const ttlMs = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 12 * 60 * 60 * 1000;
  const payload: SessionPayload = {
    userId,
    email,
    exp: Date.now() + ttlMs,
  };
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null): SessionPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  if (!data || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed.userId || !parsed.exp || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function createResetCode(email: string): string {
  const normalized = email.trim().toLowerCase();
  const code = String(crypto.randomInt(100000, 999999));
  resetCodes.set(normalized, {
    code,
    email: normalized,
    expiresAt: Date.now() + 15 * 60 * 1000,
  });
  return code;
}

export function verifyAndConsumeResetCode(email: string, code: string): boolean {
  const normalized = email.trim().toLowerCase();
  const entry = resetCodes.get(normalized);
  if (!entry) return false;
  if (entry.expiresAt < Date.now()) {
    resetCodes.delete(normalized);
    return false;
  }
  const codeBuf = Buffer.from(entry.code);
  const inputBuf = Buffer.from(String(code).trim());
  if (codeBuf.length !== inputBuf.length || !crypto.timingSafeEqual(codeBuf, inputBuf)) {
    return false;
  }
  resetCodes.delete(normalized);
  return true;
}

function loadPasskeys(): StoredPasskey[] {
  try {
    if (!fs.existsSync(PASSKEYS_PATH)) return [];
    const raw = fs.readFileSync(PASSKEYS_PATH, 'utf8');
    return JSON.parse(raw) as StoredPasskey[];
  } catch {
    return [];
  }
}

function savePasskeys(list: StoredPasskey[]) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(PASSKEYS_PATH, JSON.stringify(list, null, 2));
}

export function getUserPasskeys(userId: string): PublicPasskey[] {
  return loadPasskeys().filter((p) => p.userId === userId).map(toPublicPasskey);
}

export function getPasskeysByEmail(email: string): StoredPasskey[] {
  const normalized = email.trim().toLowerCase();
  return loadPasskeys().filter((p) => p.email.toLowerCase() === normalized);
}

export function getPasskeysByCredentialIds(ids: string[]): StoredPasskey[] {
  const set = new Set(ids.map((id) => String(id)));
  return loadPasskeys().filter((p) => (p.kind || 'webauthn') === 'webauthn' && set.has(p.id));
}

export function findPasskeyById(credentialId: string): StoredPasskey | undefined {
  return loadPasskeys().find((p) => p.id === credentialId);
}

export function verifyBiometricPinForEmail(email: string, pin: string): StoredPasskey | undefined {
  const normalized = email.trim().toLowerCase();
  return loadPasskeys().find(
    (p) =>
      p.email.toLowerCase() === normalized &&
      p.kind === 'pin' &&
      Boolean(p.pinHash) &&
      verifyPassword(pin, p.pinHash!)
  );
}

export function saveUserPasskey(passkey: StoredPasskey) {
  const all = loadPasskeys().filter((p) => p.id !== passkey.id);
  all.push(passkey);
  savePasskeys(all);
}

export function deleteUserPasskey(userId: string, credentialId: string): boolean {
  const all = loadPasskeys();
  const filtered = all.filter((p) => !(p.userId === userId && p.id === credentialId));
  if (filtered.length === all.length) return false;
  savePasskeys(filtered);
  return true;
}

export function deleteAllPasskeysForUser(userId: string) {
  const all = loadPasskeys().filter((p) => p.userId !== userId);
  savePasskeys(all);
}

export function issueWebAuthnChallenge(userId?: string): string {
  const challenge = crypto.randomBytes(32).toString('base64url');
  webauthnChallenges.set(challenge, {
    challenge,
    userId,
    exp: Date.now() + 5 * 60 * 1000,
  });
  return challenge;
}

export function consumeWebAuthnChallenge(
  clientDataJSONBase64Url: string
): { valid: boolean; userId?: string } {
  try {
    const jsonStr = Buffer.from(clientDataJSONBase64Url, 'base64url').toString('utf8');
    const clientData = JSON.parse(jsonStr);
    const entry = webauthnChallenges.get(clientData.challenge);
    if (!entry || entry.exp < Date.now()) {
      return { valid: false };
    }
    webauthnChallenges.delete(clientData.challenge);
    return { valid: true, userId: entry.userId };
  } catch {
    return { valid: false };
  }
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    cookies[key] = val;
  }
  return cookies;
}
