import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Request, Response, NextFunction } from 'express';

const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET && process.env.ADMIN_SESSION_SECRET.length >= 16
    ? process.env.ADMIN_SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const BOOTSTRAPPED_ADMIN_EMAIL = 'nuriddinlegend0101@gmail.com';

// In-memory claimed passcode hash when ADMIN_PASSCODE env var is not configured
let claimedAdminHash: string | null = null;

let cachedFirebaseApiKey: string | null = null;
function getFirebaseWebApiKey(): string | null {
  if (cachedFirebaseApiKey !== null) return cachedFirebaseApiKey || null;
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { apiKey?: string };
      cachedFirebaseApiKey = parsed.apiKey?.trim() || '';
      return cachedFirebaseApiKey || null;
    }
  } catch {
    // Ignore read errors
  }
  cachedFirebaseApiKey = '';
  return null;
}

export interface VerifiedFirebaseUser {
  ok: boolean;
  uid?: string;
  email?: string;
  emailVerified?: boolean;
  displayName?: string;
}

const verifiedTokenCache = new Map<string, { expiresAt: number; user: VerifiedFirebaseUser }>();

export async function verifyFirebaseUserToken(idToken: string | undefined): Promise<VerifiedFirebaseUser> {
  if (!idToken || idToken.length < 32) return { ok: false };
  const tokenHash = crypto.createHash('sha256').update(idToken).digest('hex');
  const cached = verifiedTokenCache.get(tokenHash);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.user;
  }

  const apiKey = getFirebaseWebApiKey();
  if (!apiKey) return { ok: false };
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
        signal: AbortSignal.timeout(6000),
      }
    );
    if (!res.ok) return { ok: false };
    const data = (await res.json()) as {
      users?: Array<{
        localId?: string;
        email?: string;
        emailVerified?: boolean;
        disabled?: boolean;
        displayName?: string;
      }>;
    };
    const user = data.users?.[0];
    if (user && !user.disabled && typeof user.email === 'string' && typeof user.localId === 'string') {
      const result: VerifiedFirebaseUser = {
        ok: true,
        uid: user.localId,
        email: user.email,
        emailVerified: user.emailVerified === true,
        displayName: user.displayName,
      };
      if (verifiedTokenCache.size > 300) {
        const first = verifiedTokenCache.keys().next().value;
        if (first) verifiedTokenCache.delete(first);
      }
      verifiedTokenCache.set(tokenHash, { expiresAt: Date.now() + 3 * 60 * 1000, user: result });
      return result;
    }
  } catch {
    // Verification failed or timed out
  }
  return { ok: false };
}

export async function verifyFirebaseAdminIdToken(idToken: string | undefined): Promise<{
  ok: boolean;
  email?: string;
}> {
  const checked = await verifyFirebaseUserToken(idToken);
  if (
    checked.ok &&
    checked.emailVerified === true &&
    typeof checked.email === 'string' &&
    checked.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL
  ) {
    return { ok: true, email: checked.email };
  }
  return { ok: false };
}

export async function resolveRequestUser(req: Request): Promise<{
  authenticated: boolean;
  uid?: string;
  email?: string;
  emailVerified: boolean;
  clientIp: string;
}> {
  const forwarded = req.headers['x-forwarded-for'];
  const rawIp = Array.isArray(forwarded) ? forwarded[0] : typeof forwarded === 'string' ? forwarded.split(',')[0] : req.ip;
  const clientIp = (rawIp || '127.0.0.1').trim();
  const fbTokenHeader = req.headers['x-firebase-id-token'];
  const fbToken = typeof fbTokenHeader === 'string' ? fbTokenHeader.trim() : undefined;
  if (fbToken) {
    const user = await verifyFirebaseUserToken(fbToken);
    if (user.ok && user.email) {
      return {
        authenticated: true,
        uid: user.uid,
        email: user.email,
        emailVerified: user.emailVerified === true,
        clientIp,
      };
    }
  }
  return { authenticated: false, emailVerified: false, clientIp };
}

export function hashPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPasscodeHash(passcode: string, stored: string): boolean {
  const [salt, hex] = stored.split(':');
  if (!salt || !hex) return false;
  const candidate = crypto.scryptSync(passcode, salt, 64);
  const expected = Buffer.from(hex, 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

export function isEnvPasscodeConfigured(): boolean {
  const raw = process.env.ADMIN_PASSCODE;
  return Boolean(raw && raw.trim().length > 0);
}

export function isAdminSetupRequired(): boolean {
  return !isEnvPasscodeConfigured() && claimedAdminHash === null;
}

export function claimInitialAdminPasscode(passcode: string): { ok: boolean; error?: string } {
  if (isEnvPasscodeConfigured()) {
    return { ok: false, error: 'Admin passcode is already managed via environment configuration.' };
  }
  if (claimedAdminHash !== null) {
    return { ok: false, error: 'Admin passcode has already been claimed.' };
  }
  const trimmed = passcode.trim();
  if (trimmed.length < 6) {
    return { ok: false, error: 'Choose an admin passcode with at least 6 characters.' };
  }
  claimedAdminHash = hashPasscode(trimmed);
  return { ok: true };
}

export function verifyAdminPasscode(passcode: string): boolean {
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass && envPass.length > 0) {
    const a = Buffer.from(passcode);
    const b = Buffer.from(envPass);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  if (claimedAdminHash) {
    return verifyPasscodeHash(passcode, claimedAdminHash);
  }
  return false;
}

export function issueAdminToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'admin',
      exp: Date.now() + TOKEN_TTL_MS,
      nonce: crypto.randomBytes(8).toString('hex'),
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyAdminToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return decoded.role === 'admin' && typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

export async function isRequestAdminAuthorized(req: Request): Promise<{ authenticated: boolean; via: 'passcode' | 'firebase' | 'none' }> {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
  if (verifyAdminToken(token)) {
    return { authenticated: true, via: 'passcode' };
  }
  const fbTokenHeader = req.headers['x-firebase-id-token'];
  const fbToken = typeof fbTokenHeader === 'string' ? fbTokenHeader.trim() : undefined;
  if (fbToken) {
    const fbCheck = await verifyFirebaseAdminIdToken(fbToken);
    if (fbCheck.ok) {
      return { authenticated: true, via: 'firebase' };
    }
  }
  return { authenticated: false, via: 'none' };
}

export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const status = await isRequestAdminAuthorized(req);
  if (!status.authenticated) {
    return res.status(401).json({ error: 'Admin authentication required.' });
  }
  next();
}
