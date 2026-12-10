import { json, getUser, sameOrigin, validPath } from '../_common.js';

async function countFor(env, path) {
  const r = await env.DB.prepare('SELECT COUNT(*) AS c FROM votes WHERE path = ?').bind(path).first();
  return r ? r.c : 0;
}

export async function onRequestGet({ request, env }) {
  const path = new URL(request.url).searchParams.get('path');
  if (!validPath(path)) return json({ error: 'bad path' }, 400);
  const user = await getUser(request, env);
  const count = await countFor(env, path);
  let voted = false;
  if (user) {
    voted = !!(await env.DB.prepare('SELECT 1 AS x FROM votes WHERE path = ? AND user_id = ?').bind(path, user.id).first());
  }
  return json({ count, voted });
}

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return json({ error: 'forbidden' }, 403);
  const user = await getUser(request, env);
  if (!user) return json({ error: 'login required' }, 401);

  let body;
  try { body = await request.json(); } catch { return json({ error: 'bad request' }, 400); }
  if (!body || !validPath(body.path)) return json({ error: 'bad path' }, 400);

  const now = Math.floor(Date.now() / 1000);
  const r = await env.DB.prepare('INSERT OR IGNORE INTO votes (path, user_id, created_at) VALUES (?, ?, ?)')
    .bind(body.path, user.id, now).run();

  if (r.meta && r.meta.changes > 0) {
    await env.DB.prepare(
      'INSERT INTO pages (path, upvotes) VALUES (?, 1) ON CONFLICT(path) DO UPDATE SET upvotes = upvotes + 1'
    ).bind(body.path).run();
  }
  return json({ count: await countFor(env, body.path), voted: true });
}
