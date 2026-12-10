import { json, sameOrigin, sha256hex, COOKIE } from '../_common.js';

function b64urlToBytes(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function verifyGoogleToken(idToken, clientId) {
  const parts = idToken.split('.');
  if (parts.length !== 3) throw new Error('bad token');
  const header = JSON.parse(new TextDecoder().decode(b64urlToBytes(parts[0])));
  const payload = JSON.parse(new TextDecoder().decode(b64urlToBytes(parts[1])));
  if (header.alg !== 'RS256') throw new Error('bad alg');

  const jwks = await (await fetch('https://www.googleapis.com/oauth2/v3/certs')).json();
  const jwk = (jwks.keys || []).find((k) => k.kid === header.kid);
  if (!jwk) throw new Error('unknown key');

  const key = await crypto.subtle.importKey(
    'jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']
  );
  const ok = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5', key, b64urlToBytes(parts[2]), new TextEncoder().encode(parts[0] + '.' + parts[1])
  );
  if (!ok) throw new Error('bad signature');

  const now = Math.floor(Date.now() / 1000);
  if (!['https://accounts.google.com', 'accounts.google.com'].includes(payload.iss)) throw new Error('bad iss');
  if (payload.aud !== clientId) throw new Error('bad aud');
  if (!payload.exp || payload.exp < now) throw new Error('expired');
  if (!payload.sub) throw new Error('no sub');
  return payload;
}

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return json({ error: 'forbidden' }, 403);
  if (!env.GOOGLE_CLIENT_ID) return json({ error: 'not configured' }, 500);

  let body;
  try { body = await request.json(); } catch { return json({ error: 'bad request' }, 400); }
  if (!body || typeof body.credential !== 'string') return json({ error: 'bad request' }, 400);

  let p;
  try { p = await verifyGoogleToken(body.credential, env.GOOGLE_CLIENT_ID); }
  catch { return json({ error: 'invalid token' }, 401); }

  const now = Math.floor(Date.now() / 1000);
  const name = String(p.name || 'Reader').slice(0, 80);
  const picture = typeof p.picture === 'string' ? p.picture.slice(0, 500) : null;

  // Email is intentionally NOT stored.
  await env.DB.prepare(
    `INSERT INTO users (id, name, picture, created_at) VALUES (?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET name = excluded.name, picture = excluded.picture`
  ).bind(p.sub, name, picture, now).run();

  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const token = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
  const hash = await sha256hex(token);
  const maxAge = 60 * 60 * 24 * 30;

  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(now),
    env.DB.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').bind(hash, p.sub, now + maxAge),
  ]);

  return json({ user: { name, picture } }, 200, {
    'set-cookie': `${COOKIE}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${maxAge}`,
  });
}
