// Shared helpers for AME2047 login + votes
export function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extraHeaders },
  });
}

export function parseCookies(request) {
  const out = {};
  (request.headers.get('cookie') || '').split(';').forEach((p) => {
    const i = p.indexOf('=');
    if (i > -1) out[p.slice(0, i).trim()] = p.slice(i + 1).trim();
  });
  return out;
}

export async function sha256hex(str) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function sameOrigin(request) {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try { return new URL(origin).host === new URL(request.url).host; } catch { return false; }
}

export function validPath(p) {
  return typeof p === 'string' && p.startsWith('/') && p.length <= 200 && !/[\s<>"']/.test(p);
}

export async function getUser(request, env) {
  const token = parseCookies(request)['p2047_session'];
  if (!token) return null;
  const hash = await sha256hex(token);
  const row = await env.DB.prepare(
    'SELECT u.id, u.name, u.picture FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?'
  ).bind(hash, Math.floor(Date.now() / 1000)).first();
  return row || null;
}

export const COOKIE = 'p2047_session';

export const VIEW_GAP = 30 * 60; // a page visit is saved at most once per 30 minutes per user and page

export function cleanText(v, max) {
  if (typeof v !== 'string') return null;
  const s = v.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim();
  return s ? s.slice(0, max) : null;
}
