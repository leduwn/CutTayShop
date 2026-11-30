/**
 * Middleware phiên đăng nhập: đọc cookie → gắn `req.user` và `req.sessionToken`.
 * Cũng cấp `req.cartKey` (khoá giỏ hàng cho khách chưa đăng nhập).
 */
import * as repo from '../repository.mjs';
import { readSessionCookie, newSessionToken, sessionCookie } from '../auth.mjs';

const GUEST_COOKIE = 'cts_guest';

function readCookie(cookieHeader, name) {
  for (const part of (cookieHeader || '').split(';')) {
    const idx = part.indexOf('=');
    if (idx < 0) continue;
    if (part.slice(0, idx).trim() === name) {
      const token = part.slice(idx + 1).trim();
      return /^[0-9a-f]{64}$/.test(token) ? token : null;
    }
  }
  return null;
}

/**
 * @returns {{ user: object|null, sessionToken: string|null, guestKey: string, setCookies: string[] }}
 */
export function resolveSession(req) {
  const cookieHeader = req.headers.cookie || '';
  const admin = req.pathname === '/admin' || req.pathname.startsWith('/admin/');
  const sessionToken = readSessionCookie(cookieHeader, admin);
  const user = sessionToken ? repo.getSessionUser(sessionToken, admin ? 'admin' : 'customer') : null;
  if (admin) return { user, sessionToken, guestKey: null, setCookies: [] };

  let guestKey = readCookie(cookieHeader, GUEST_COOKIE);
  const setCookies = [];

  if (!guestKey) {
    guestKey = newSessionToken();
    setCookies.push(`${GUEST_COOKIE}=${guestKey}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 30}${usesSecureCookies(req) ? '; Secure' : ''}`);
  }

  return { user, sessionToken, guestKey, setCookies };
}

export function usesSecureCookies(req) {
  return req.socket.encrypted || process.env.CUTTAY_SECURE_COOKIES === '1';
}

/** Khoá định danh giỏ hàng: ưu tiên tài khoản, fallback phiên khách. */
export function cartIdentity(req) {
  return req.user
    ? { userId: req.user.id, sessionKey: null }
    : { userId: null, sessionKey: req.guestKey };
}

export { sessionCookie, GUEST_COOKIE };
