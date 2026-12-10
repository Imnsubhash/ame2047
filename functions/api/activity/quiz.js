import { json, getUser, sameOrigin, validPath, cleanText } from '../../_common.js';

const QUIZ_RE = /^[a-z0-9-]{1,40}$/;
const MAX_PER_10_MIN = 30;

function int(v, lo, hi) {
  const n = Number(v);
  return Number.isInteger(n) && n >= lo && n <= hi ? n : null;
}

// GET /api/activity/quiz?quiz=module-mock-m3 -> this user's best % and tries per chapter
export async function onRequestGet({ request, env }) {
  const quiz = new URL(request.url).searchParams.get('quiz');
  if (!quiz || !QUIZ_RE.test(quiz)) return json({ error: 'bad quiz' }, 400);
  const user = await getUser(request, env);
  if (!user) return json({ user: null, chapters: {} });
  const rows = await env.DB.prepare(
    `SELECT chapter, MAX(CAST(ROUND(score * 100.0 / total) AS INTEGER)) AS best, COUNT(*) AS tries
     FROM quiz_attempts WHERE user_id = ? AND quiz = ? GROUP BY chapter`
  ).bind(user.id, quiz).all();
  const chapters = {};
  (rows.results || []).forEach((r) => { chapters[r.chapter] = { best: r.best, tries: r.tries }; });
  return json({ user: { name: user.name }, chapters });
}

// POST /api/activity/quiz -> save one finished attempt
export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return json({ error: 'forbidden' }, 403);
  const user = await getUser(request, env);
  if (!user) return json({ error: 'login required' }, 401);

  let b;
  try { b = await request.json(); } catch { return json({ error: 'bad request' }, 400); }
  if (!b || typeof b.quiz !== 'string' || !QUIZ_RE.test(b.quiz) || !validPath(b.path)) return json({ error: 'bad request' }, 400);
  const total = int(b.total, 1, 1000);
  const score = total === null ? null : int(b.score, 0, total);
  if (score === null) return json({ error: 'bad score' }, 400);
  const answered = b.answered == null ? null : int(b.answered, 0, total);
  const duration = b.durationS == null ? null : int(b.durationS, 0, 86400);
  const chapter = (typeof b.chapter === 'string' ? b.chapter : String(b.chapter ?? '')).slice(0, 40);

  const now = Math.floor(Date.now() / 1000);
  const r = await env.DB.prepare(
    `INSERT INTO quiz_attempts (user_id, quiz, quiz_title, path, chapter, chapter_name, score, total, answered, duration_s, created_at)
     SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11
     WHERE (SELECT COUNT(*) FROM quiz_attempts WHERE user_id = ?1 AND quiz = ?2 AND created_at > ?12) < ?13`
  ).bind(
    user.id, b.quiz, cleanText(b.quizTitle, 120), b.path, chapter, cleanText(b.chapterName, 120),
    score, total, answered, duration, now, now - 600, MAX_PER_10_MIN
  ).run();
  if (!r.meta || !r.meta.changes) return json({ error: 'slow down' }, 429);
  return json({ ok: true });
}
