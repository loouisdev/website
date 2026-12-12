'use strict';
const { neon } = require('@neondatabase/serverless');
const { createHmac, randomUUID } = require('node:crypto');

const COOKIE = 'loouis_idea_voter';
const CATEGORIES = new Set(['feature', 'tool', 'design', 'bug', 'other']);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
let sql;

function db() {
  if (!process.env.DATABASE_URL) {
    const error = new Error('DATABASE_URL manquant');
    error.code = 'DATABASE_NOT_CONFIGURED';
    throw error;
  }
  if (!sql) sql = neon(process.env.DATABASE_URL);
  return sql;
}
function reply(res, code, data) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(data));
}
function originAllowed(req) {
  if (!req.headers.origin || !req.headers.host) return true;
  try { return new URL(req.headers.origin).host.toLowerCase() === String(req.headers.host).toLowerCase(); }
  catch { return false; }
}
function getVoter(req, res) {
  const raw = String(req.headers.cookie || '');
  const match = raw.match(new RegExp('(?:^|;\\s*)' + COOKIE + '=([0-9a-f-]{36})(?:;|$)', 'i'));
  if (match && UUID.test(match[1])) return match[1];
  const id = randomUUID();
  res.setHeader('Set-Cookie', COOKIE + '=' + id + '; Path=/api/ideas; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax');
  return id;
}
function ipHash(req) {
  const secret = process.env.IDEAS_RATE_LIMIT_SECRET || process.env.DATABASE_URL;
  const ip = req.headers['x-real-ip'] ||
    String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() ||
    (req.socket && req.socket.remoteAddress) || 'unknown';
  return createHmac('sha256', secret).update(String(ip)).digest('hex');
}
async function allowed(dbQuery, req, action, max) {
  const rows = await dbQuery.query(
    "WITH expired AS (DELETE FROM public.idea_rate_limits WHERE window_started_at < now() - interval '24 hours' RETURNING ip_hash), " +
    "bumped AS (" +
      "INSERT INTO public.idea_rate_limits (ip_hash, action, window_started_at, request_count) VALUES ($1, $2, now(), 1) " +
      "ON CONFLICT (ip_hash, action) DO UPDATE SET " +
      "request_count = CASE WHEN public.idea_rate_limits.window_started_at < now() - interval '1 hour' THEN 1 ELSE public.idea_rate_limits.request_count + 1 END, " +
      "window_started_at = CASE WHEN public.idea_rate_limits.window_started_at < now() - interval '1 hour' THEN now() ELSE public.idea_rate_limits.window_started_at END " +
      "RETURNING request_count) SELECT request_count FROM bumped",
    [ipHash(req), action]
  );
  return Number(rows[0] && rows[0].request_count || 0) <= max;
}
function bodyOf(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body);
  return {};
}
const clean = value => typeof value === 'string' ? value.trim().replace(/\r\n?/g, '\n') : '';
const length = value => Array.from(value).length;

module.exports = async function handler(req, res) {
  if (!originAllowed(req)) return reply(res, 403, { error: 'Requête refusée.' });
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return reply(res, 405, { error: 'Méthode non autorisée.' });
  }
  try {
    const query = db();
    if (req.method === 'GET') {
      const voter = getVoter(req, res);
      await query.query("DELETE FROM public.idea_rate_limits WHERE window_started_at < now() - interval '24 hours'");
      const sort = req.query && req.query.sort === 'recent' ? 'recent' : 'popular';
      const order = sort === 'recent' ? 'i.created_at DESC' : 'i.vote_count DESC, i.created_at DESC';
      const rows = await query.query(
        "SELECT i.id, i.title, i.description, i.category, i.status, i.vote_count, i.created_at, " +
        "EXISTS (SELECT 1 FROM public.idea_votes v WHERE v.idea_id = i.id AND v.voter_id = $1::uuid) AS has_voted " +
        "FROM public.ideas i WHERE i.status <> 'declined' ORDER BY " + order + " LIMIT 100",
        [voter]
      );
      const stats = await query.query("SELECT count(*)::int AS total, COALESCE(sum(vote_count),0)::int AS votes FROM public.ideas WHERE status <> 'declined'");
      return reply(res, 200, { ideas: rows, stats: stats[0] || { total: 0, votes: 0 } });
    }

    let body;
    try { body = bodyOf(req); }
    catch { return reply(res, 400, { error: 'Le format de la requête est invalide.' }); }
    if (clean(body.website)) return reply(res, 202, { ok: true });

    if (body.action === 'submit') {
      const title = clean(body.title).replace(/\s+/g, ' ');
      const description = clean(body.description);
      const category = clean(body.category);
      if (length(title) < 5 || length(title) > 100) return reply(res, 400, { error: 'Le titre doit contenir entre 5 et 100 caractères.' });
      if (length(description) < 20 || length(description) > 1200) return reply(res, 400, { error: 'La description doit contenir entre 20 et 1 200 caractères.' });
      if (!CATEGORIES.has(category)) return reply(res, 400, { error: 'Choisis une catégorie valide.' });
      if (!(await allowed(query, req, 'submit', 3))) return reply(res, 429, { error: 'Trop de propositions. Réessaie dans une heure.' });
      const rows = await query.query(
        "INSERT INTO public.ideas (title, description, category) VALUES ($1,$2,$3) RETURNING id,title,description,category,status,vote_count,created_at",
        [title, description, category]
      );
      return reply(res, 201, { ok: true, idea: rows[0] });
    }

    if (body.action === 'vote') {
      const id = clean(body.ideaId);
      if (!UUID.test(id)) return reply(res, 400, { error: 'Cette idée est invalide.' });
      if (!(await allowed(query, req, 'vote', 40))) return reply(res, 429, { error: 'Trop de votes. Réessaie dans une heure.' });
      const voter = getVoter(req, res);
      const result = await query.query(
        "WITH fresh_vote AS (" +
          "INSERT INTO public.idea_votes (idea_id,voter_id) SELECT i.id,$2::uuid FROM public.ideas i " +
          "WHERE i.id=$1::uuid AND i.status <> 'declined' ON CONFLICT (idea_id,voter_id) DO NOTHING RETURNING idea_id" +
        "), updated AS (" +
          "UPDATE public.ideas i SET vote_count=i.vote_count+1,updated_at=now() FROM fresh_vote f WHERE i.id=f.idea_id RETURNING i.vote_count" +
        ") SELECT EXISTS(SELECT 1 FROM public.ideas WHERE id=$1::uuid AND status <> 'declined') AS eligible, " +
          "EXISTS(SELECT 1 FROM updated) AS added, COALESCE((SELECT vote_count FROM updated),(SELECT vote_count FROM public.ideas WHERE id=$1::uuid)) AS vote_count",
        [id, voter]
      );
      const row = result[0];
      if (!row || !row.eligible) return reply(res, 404, { error: 'Cette idée n’est plus disponible.' });
      return reply(res, 200, { ok: true, alreadyVoted: !row.added, voteCount: Number(row.vote_count || 0) });
    }
    return reply(res, 400, { error: 'Action inconnue.' });
  } catch (error) {
    if (error && error.code === 'DATABASE_NOT_CONFIGURED') {
      return reply(res, 503, { error: 'Configure DATABASE_URL dans les variables d’environnement Vercel pour activer les idées.' });
    }
    const diagnostic = error && typeof error === 'object' ? {
      name: error.name || 'UnknownError',
      code: typeof error.code === 'string' ? error.code : undefined,
      message: typeof error.message === 'string'
        ? error.message.replace(/postgres(?:ql)?:\/\/[^\s'"]+/gi, '[DATABASE_URL masquée]').slice(0, 500)
        : undefined
    } : { name: 'UnknownError' };
    console.error('Ideas API error:', JSON.stringify(diagnostic));
    return reply(res, 500, { error: 'Le service est momentanément indisponible.' });
  }
};
