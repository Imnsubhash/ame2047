import { json, getUser, sameOrigin, validPath } from '../_common.js';

const MAX_LEN = 1000;
const RATE_LIMIT = 5;        // comments
const RATE_WINDOW = 600;     // per 10 minutes

function isAdmin(env, user) {
  return !!(user && env.ADMIN_USER_ID && env.ADMIN_USER_ID === user.id);
}

export async function onRequestGet({ request, env }) {
  const path = new URL(request.url).searchParams.get('path');
  if (!validPath(path)) return json({ error: 'bad path' }, 400);
  const user = await getUser(request, env);
  const admin = isAdmin(env, user);

  const rows = await env.DB.prepare(
    `SELECT c.id, c.body, c.created_at, c.user_id, u.name, u.picture
     FROM comments c JOIN users u ON u.id = c.user_id
     WHERE c.path = ? AND c.status = 'approved'
     ORDER BY c.created_at DESC, c.id DESC LIMIT 100`
  ).bind(path).all();

  const comments = (rows.results || []).map((r) => ({
    id: r.id,
    body: r.body,
    created_at: r.created_at,
    name: r.name,
    picture: r.picture,
    canDelete: !!user && (admin || r.user_id === user.id),
  }));
  return json({ comments });
}

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return json({ error: 'forbidden' }, 403);
  const user = await getUser(request, env);
  if (!user) return json({ error: 'login required' }, 401);

  let data;
  try { data = await request.json(); } catch { return json({ error: 'bad request' }, 400); }
  if (!data || !validPath(data.path) || typeof data.body !== 'string') return json({ error: 'bad request' }, 400);

  let body = data.body.replace(/\r/g, '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
  body = body.replace(/\n{3,}/g, '\n\n');
  if (body.length < 1) return json({ error: 'empty' }, 400);
  if (body.length > MAX_LEN) return json({ error: 'too long' }, 400);
  if ((body.match(/https?:\/\/|www\./gi) || []).length >= 3) return json({ error: 'too many links' }, 400);

  const now = Math.floor(Date.now() / 1000);
  const recent = await env.DB.prepare('SELECT COUNT(*) AS c FROM comments WHERE user_id = ? AND created_at > ?')
    .bind(user.id, now - RATE_WINDOW).first();
  if (recent && recent.c >= RATE_LIMIT) return json({ error: 'slow down' }, 429);

  const dup = await env.DB.prepare(
    "SELECT 1 AS x FROM comments WHERE user_id = ? AND path = ? AND body = ? AND status = 'approved'"
  ).bind(user.id, data.path, body).first();
  if (dup) return json({ error: 'duplicate' }, 409);

  const r = await env.DB.prepare(
    "INSERT INTO comments (path, user_id, body, status, created_at) VALUES (?, ?, ?, 'approved', ?)"
  ).bind(data.path, user.id, body, now).run();

  return json({
    comment: {
      id: r.meta.last_row_id,
      body,
      created_at: now,
      name: user.name,
      picture: user.picture,
      canDelete: true,
    },
  });
}

export async function onRequestDelete({ request, env }) {
  if (!sameOrigin(request)) return json({ error: 'forbidden' }, 403);
  const user = await getUser(request, env);
  if (!user) return json({ error: 'login required' }, 401);

  let data;
  try { data = await request.json(); } catch { return json({ error: 'bad request' }, 400); }
  const id = data && Number(data.id);
  if (!Number.isInteger(id)) return json({ error: 'bad request' }, 400);

  if (isAdmin(env, user)) {
    await env.DB.prepare("UPDATE comments SET status = 'hidden' WHERE id = ?").bind(id).run();
  } else {
    await env.DB.prepare("UPDATE comments SET status = 'hidden' WHERE id = ? AND user_id = ?").bind(id, user.id).run();
  }
  return json({ ok: true });
}
