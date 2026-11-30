/**
 * Xác thực thật: băm mật khẩu bằng scrypt (built-in crypto) và quản lý phiên
 * đăng nhập lưu trong SQLite. Không dùng thư viện ngoài.
 */
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const KEY_LEN = 64;
const REMEMBER_SECONDS = 60 * 60 * 24 * 7;
export const MIN_PASSWORD_LENGTH = 12;

export function validPassword(password) {
  return typeof password === 'string' && password.length >= MIN_PASSWORD_LENGTH && password.length <= 128;
}

export function validEmail(value) {
  return typeof value === 'string' && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

/** `scrypt$<saltHex>$<hashHex>` */
export function hashPassword(plain) {
  const salt = randomBytes(16);
  const hash = scryptSync(String(plain), salt, KEY_LEN);
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

export function verifyPassword(plain, stored) {
  if (!stored || typeof stored !== 'string') return false;
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;

  const salt = Buffer.from(parts[1], 'hex');
  const expected = Buffer.from(parts[2], 'hex');
  if (expected.length !== KEY_LEN) return false;

  const actual = scryptSync(String(plain), salt, KEY_LEN);
  return timingSafeEqual(actual, expected);
}

export function newSessionToken() {
  return randomBytes(32).toString('hex');
}

export function sessionExpiry(remember = false) {
  return new Date(Date.now() + (remember ? REMEMBER_SECONDS : 43_200) * 1000).toISOString();
}

export const SESSION_COOKIE = 'cts_session';
const ADMIN_SESSION_COOKIE = 'cts_admin_session';

export function tokenDigest(token) {
  return createHash('sha256').update(token).digest('hex');
}

/** Đọc cookie phiên từ header. */
export function readSessionCookie(cookieHeader = '', admin = false) {
  const name = admin ? ADMIN_SESSION_COOKIE : SESSION_COOKIE;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx < 0) continue;
    if (part.slice(0, idx).trim() === name) {
      const token = part.slice(idx + 1).trim();
      return /^[0-9a-f]{64}$/.test(token) ? token : null;
    }
  }
  return null;
}

export function sessionCookie(token, remember = false, secure = false, admin = false) {
  const cookie = admin ? ADMIN_SESSION_COOKIE : SESSION_COOKIE;
  return `${cookie}=${token}; Path=${admin ? '/admin' : '/'}; HttpOnly; SameSite=Lax${remember ? `; Max-Age=${REMEMBER_SECONDS}` : ''}${secure ? '; Secure' : ''}`;
}

export function clearSessionCookie(secure = false, admin = false) {
  return `${sessionCookie('', false, secure, admin)}; Max-Age=0`;
}
