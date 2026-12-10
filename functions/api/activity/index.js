import { json, getUser, sameOrigin } from '../../_common.js';

const DAY = 86400;

// GET /api/activity -> everything the My activity page shows, for the signed-in user only.
export async function onRequestGet({ request, env }) {
  const user = await getUser(request, env);
  if (!user) return json({ user: null }, 401);
  const id = user.id;
  const now = Math.floor(Date.now() / 1000);
  const since = now - 371 * DAY;
  const titleOf = (col) =>
    `(SELECT pv.title FROM page_views pv WHERE pv.user_id = ?1 AND pv.path = ${col} ORDER BY pv.created_at DESC LIMIT 1)`;

  const q = (sql, ...args) => env.DB.prepare(sql).bind(id, ...args);
  const [hours, chapters, attempts, recent, top, votes, comments, totals] = await env.DB.batch([
    // activity per hour for the heat-map (the page turns hours into local days)
    q(`SELECT h, SUM(c) AS c FROM (
         SELECT created_at / 3600 AS h, COUNT(*) AS c FROM page_views    WHERE user_id = ?1 AND created_at > ?2 GROUP BY h
         UNION ALL SELECT created_at / 3600, COUNT(*) FROM quiz_attempts WHERE user_id = ?1 AND created_at > ?2 GROUP BY 1
         UNION ALL SELECT created_at / 3600, COUNT(*) FROM votes         WHERE user_id = ?1 AND created_at > ?2 GROUP BY 1
         UNION ALL SELECT created_at / 3600, COUNT(*) FROM comments      WHERE user_id = ?1 AND created_at > ?2 AND status = 'approved' GROUP BY 1
       ) GROUP BY h`, since),
    // per quiz chapter: tries, best, average, latest
    q(`SELECT quiz, chapter, MAX(quiz_title) AS quiz_title, MAX(chapter_name) AS chapter_name, MAX(path) AS path,
              COUNT(*) AS tries, MAX(CAST(ROUND(score * 100.0 / total) AS INTEGER)) AS best,
              CAST(ROUND(AVG(score * 100.0 / total)) AS INTEGER) AS avg, MAX(created_at) AS last_at,
              (SELECT CAST(ROUND(a2.score * 100.0 / a2.total) AS INTEGER) FROM quiz_attempts a2
                 WHERE a2.user_id = ?1 AND a2.quiz = a.quiz AND a2.chapter = a.chapter
                 ORDER BY a2.created_at DESC, a2.id DESC LIMIT 1) AS latest
       FROM quiz_attempts a WHERE user_id = ?1 GROUP BY quiz, chapter ORDER BY quiz, chapter`),
    q(`SELECT quiz, quiz_title, path, chapter, chapter_name, score, total, answered, duration_s, created_at
       FROM quiz_attempts WHERE user_id = ?1 ORDER BY created_at DESC, id DESC LIMIT 100`),
    q(`SELECT path, title, created_at FROM page_views WHERE user_id = ?1 ORDER BY created_at DESC, id DESC LIMIT 60`),
    q(`SELECT path, MAX(title) AS title, COUNT(*) AS n, MAX(created_at) AS last_at FROM page_views
       WHERE user_id = ?1 AND created_at > ?2 GROUP BY path ORDER BY n DESC, last_at DESC LIMIT 10`, now - 90 * DAY),
    q(`SELECT v.path, v.created_at, ${titleOf('v.path')} AS title FROM votes v
       WHERE v.user_id = ?1 ORDER BY v.created_at DESC LIMIT 50`),
    q(`SELECT c.id, c.path, c.body, c.created_at, ${titleOf('c.path')} AS title FROM comments c
       WHERE c.user_id = ?1 AND c.status = 'approved' ORDER BY c.created_at DESC LIMIT 50`),
    q(`SELECT (SELECT COUNT(*) FROM page_views WHERE user_id = ?1) AS views,
              (SELECT COUNT(DISTINCT path) FROM page_views WHERE user_id = ?1) AS pages,
              (SELECT COUNT(*) FROM quiz_attempts WHERE user_id = ?1) AS attempts,
              (SELECT COUNT(*) FROM votes WHERE user_id = ?1) AS votes,
              (SELECT COUNT(*) FROM comments WHERE user_id = ?1 AND status = 'approved') AS comments,
              (SELECT created_at FROM users WHERE id = ?1) AS joined`),
  ]);

  return json({
    user: { name: user.name, picture: user.picture },
    now,
    hours: hours.results.map((r) => [r.h, r.c]),
    chapters: chapters.results,
    attempts: attempts.results,
    recent: recent.results,
    top: top.results,
    votes: votes.results,
    comments: comments.results,
    totals: totals.results[0] || {},
  });
}

// DELETE /api/activity -> forget this user's page visits and quiz attempts.
// (Upvotes and comments are public and are managed where they were made.)
export async function onRequestDelete({ request, env }) {
  if (!sameOrigin(request)) return json({ error: 'forbidden' }, 403);
  const user = await getUser(request, env);
  if (!user) return json({ error: 'login required' }, 401);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM page_views WHERE user_id = ?').bind(user.id),
    env.DB.prepare('DELETE FROM quiz_attempts WHERE user_id = ?').bind(user.id),
  ]);
  return json({ ok: true });
}
