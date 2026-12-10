import { json, getUser, validPath, cleanText, VIEW_GAP } from '../_common.js';

// One call per page load: who is signed in, the Google client id, this page's upvotes,
// and (for signed-in users, when ?view=1) a record of the visit.
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const u = await getUser(request, env);
  const out = {
    user: u ? { id: u.id, name: u.name, picture: u.picture, isAdmin: !!env.ADMIN_USER_ID && env.ADMIN_USER_ID === u.id } : null,
    clientId: env.GOOGLE_CLIENT_ID || null,
  };

  const path = url.searchParams.get('path');
  if (!validPath(path)) return json(out);

  const now = Math.floor(Date.now() / 1000);
  const stmts = [env.DB.prepare('SELECT COUNT(*) AS c FROM votes WHERE path = ?').bind(path)];
  if (u) {
    stmts.push(env.DB.prepare('SELECT 1 AS x FROM votes WHERE path = ? AND user_id = ?').bind(path, u.id));
    if (url.searchParams.get('view') === '1') {
      const title = cleanText(url.searchParams.get('t'), 150);
      stmts.push(env.DB.prepare(
        `INSERT INTO page_views (user_id, path, title, created_at)
         SELECT ?1, ?2, ?3, ?4
         WHERE NOT EXISTS (SELECT 1 FROM page_views WHERE user_id = ?1 AND path = ?2 AND created_at > ?5)`
      ).bind(u.id, path, title, now, now - VIEW_GAP));
    }
  }
  try {
    const r = await env.DB.batch(stmts);
    out.count = (r[0].results[0] || {}).c || 0;
    out.voted = !!(u && r[1].results.length);
  } catch (e) {
    // page_views table missing (migration not run yet) etc.: still answer the basics.
    out.count = 0; out.voted = false;
    try {
      out.count = ((await stmts[0].first()) || {}).c || 0;
      if (u) out.voted = !!(await stmts[1].first());
    } catch {}
  }
  return json(out);
}
