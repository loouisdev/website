'use strict';
const { neon } = require('@neondatabase/serverless');
const { createHmac, randomBytes } = require('node:crypto');
const { getUser, UUID } = require('../lib/neon-auth');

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
function reply(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.end(JSON.stringify(data));
}
function sameOrigin(req) {
  if (!req.headers.origin || !req.headers.host) return true;
  try { return new URL(req.headers.origin).host.toLowerCase() === String(req.headers.host).toLowerCase(); }
  catch { return false; }
}
function bodyOf(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body);
  return {};
}
const clean = (value, max = 20000) => typeof value === 'string' ? value.trim().replace(/\r\n?/g, '\n').slice(0, max) : '';
function safeTags(value) {
  return Array.isArray(value) ? value.map(v => clean(v, 32)).filter(Boolean).slice(0, 12) : [];
}
function rateHash(value) {
  const secret = process.env.PROMPTFLOW_RATE_LIMIT_SECRET || process.env.DATABASE_URL;
  if (!secret) throw new Error('DATABASE_NOT_CONFIGURED');
  return createHmac('sha256', secret).update(value).digest('hex');
}
async function rateLimit(q, req, action, max) {
  await q.query("DELETE FROM public.promptflow_rate_limits WHERE window_started_at < now() - interval '24 hours'");
  const ip = req.headers['x-real-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() ||
    (req.socket && req.socket.remoteAddress) || 'unknown';
  const rows = await q.query(
    "INSERT INTO public.promptflow_rate_limits (ip_hash,action,window_started_at,request_count) VALUES ($1,$2,now(),1) " +
    "ON CONFLICT (ip_hash,action) DO UPDATE SET request_count=CASE WHEN public.promptflow_rate_limits.window_started_at < now()-interval '1 hour' THEN 1 ELSE public.promptflow_rate_limits.request_count+1 END, " +
    "window_started_at=CASE WHEN public.promptflow_rate_limits.window_started_at < now()-interval '1 hour' THEN now() ELSE public.promptflow_rate_limits.window_started_at END RETURNING request_count",
    [rateHash(String(ip)), action]
  );
  return Number(rows[0] && rows[0].request_count || 0) <= max;
}
function serializePrompt(row) {
  return {
    id: row.id, title: row.title, content: row.content, category: row.category, model: row.model,
    tags: row.tags || [], notes: row.notes || '', versions: row.versions || [], variants: row.variants || [], favorite: row.favorite,
    usageCount: row.usage_count, collectionId: row.collection_id,
    createdAt: row.created_at, updatedAt: row.updated_at, lastUsedAt: row.last_used_at,
    isPublic: row.is_public, shareCode: row.public_share_code, workspacePromptId: row.workspace_prompt_id || null
  };
}
function serializeCollection(row) {
  return { id: row.id, name: row.name, color: row.color, createdAt: row.created_at, updatedAt: row.updated_at };
}
const PROMPT_SELECT = 'id,title,content,notes,category,model,tags,versions,variants,favorite,usage_count,collection_id,created_at,updated_at,last_used_at,is_public,public_share_code,workspace_prompt_id';
async function getLibrary(q, userId) {
  const [prompts, collections, tombstones] = await Promise.all([
    q.query('SELECT ' + PROMPT_SELECT + ' FROM public.promptflow_prompts WHERE user_id=$1::uuid ORDER BY updated_at DESC', [userId]),
    q.query('SELECT id,name,color,created_at,updated_at FROM public.promptflow_collections WHERE user_id=$1::uuid ORDER BY lower(name)', [userId]),
    q.query('SELECT entity_type,entity_id,deleted_at FROM public.promptflow_tombstones WHERE user_id=$1::uuid ORDER BY deleted_at DESC LIMIT 2000', [userId])
  ]);
  return { prompts: prompts.map(serializePrompt), collections: collections.map(serializeCollection),
    tombstones: tombstones.map(row => ({ type: row.entity_type, id: row.entity_id, deletedAt: row.deleted_at })) };
}
async function syncLibrary(q, userId, body) {
  const collections = Array.isArray(body.collections) ? body.collections.slice(0, 200) : [];
  const prompts = Array.isArray(body.prompts) ? body.prompts.slice(0, 1000) : [];
  const deletedPrompts = Array.isArray(body.deletedPromptIds) ? body.deletedPromptIds.filter(id => UUID.test(String(id))).slice(0, 1000) : [];
  const deletedCollections = Array.isArray(body.deletedCollectionIds) ? body.deletedCollectionIds.filter(id => UUID.test(String(id))).slice(0, 200) : [];

  for (const item of collections) {
    if (!UUID.test(String(item.id || ''))) continue;
    const name = clean(item.name, 80);
    if (!name) continue;
    await q.query(
      'INSERT INTO public.promptflow_collections (id,user_id,name,color,created_at,updated_at) VALUES ($1::uuid,$2::uuid,$3,$4,COALESCE($5::timestamptz,now()),COALESCE($6::timestamptz,now())) ' +
      'ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name,color=EXCLUDED.color,updated_at=EXCLUDED.updated_at WHERE promptflow_collections.user_id=$2::uuid AND promptflow_collections.updated_at <= EXCLUDED.updated_at',
      [item.id, userId, name, clean(item.color, 16) || '#8392df', item.createdAt || null, item.updatedAt || null]
    );
  }

  for (const item of prompts) {
    if (!UUID.test(String(item.id || ''))) continue;
    const title = clean(item.title, 120), content = clean(item.content, 20000);
    if (!title || !content) continue;
    const collectionId = UUID.test(String(item.collectionId || '')) ? item.collectionId : null;
    const versions = Array.isArray(item.versions) ? item.versions.slice(-25).map(version => ({
      title: clean(version.title, 120), content: clean(version.content, 20000), notes: clean(version.notes, 5000),
      category: clean(version.category, 60), model: clean(version.model, 40),
      tags: safeTags(version.tags), savedAt: version.savedAt || null
    })) : [];
    const variants = Array.isArray(item.variants) ? item.variants.slice(0, 15).map(variant => ({
      id: clean(variant.id, 64), title: clean(variant.title, 80), content: clean(variant.content, 20000),
      createdAt: variant.createdAt || null
    })).filter(variant => variant.title && variant.content) : [];
    await q.query(
      'INSERT INTO public.promptflow_prompts (id,user_id,collection_id,title,content,notes,category,model,tags,versions,variants,favorite,usage_count,created_at,updated_at,last_used_at,is_public,public_share_code,workspace_prompt_id) ' +
      'VALUES ($1::uuid,$2::uuid,$3::uuid,$4,$5,$6,$7,$8,$9::text[],$10::jsonb,$11::jsonb,$12,$13,COALESCE($14::timestamptz,now()),COALESCE($15::timestamptz,now()),$16::timestamptz,$17,$18,$19::uuid) ' +
      'ON CONFLICT (id) DO UPDATE SET collection_id=EXCLUDED.collection_id,title=EXCLUDED.title,content=EXCLUDED.content,notes=EXCLUDED.notes,category=EXCLUDED.category,model=EXCLUDED.model,tags=EXCLUDED.tags,versions=EXCLUDED.versions,variants=EXCLUDED.variants,favorite=EXCLUDED.favorite,usage_count=GREATEST(promptflow_prompts.usage_count,EXCLUDED.usage_count),created_at=LEAST(promptflow_prompts.created_at,EXCLUDED.created_at),updated_at=EXCLUDED.updated_at,last_used_at=GREATEST(promptflow_prompts.last_used_at,EXCLUDED.last_used_at),is_public=EXCLUDED.is_public,public_share_code=EXCLUDED.public_share_code,workspace_prompt_id=EXCLUDED.workspace_prompt_id ' +
      'WHERE promptflow_prompts.user_id=$2::uuid AND promptflow_prompts.updated_at <= EXCLUDED.updated_at',
      [item.id, userId, collectionId, title, content, clean(item.notes, 5000), clean(item.category, 60) || 'Autre', clean(item.model, 40) || 'Tous les modèles',
        safeTags(item.tags), JSON.stringify(versions), JSON.stringify(variants), Boolean(item.favorite), Math.max(0, Math.min(1000000, Number(item.usageCount) || 0)),
        item.createdAt || null, item.updatedAt || null, item.lastUsedAt || null, Boolean(item.isPublic),
        /^[A-Za-z0-9_-]{20,64}$/.test(String(item.shareCode || '')) ? item.shareCode : null, UUID.test(String(item.workspacePromptId || '')) ? item.workspacePromptId : null]
    );
  }

  if (deletedPrompts.length) {
    await q.query(
      "INSERT INTO public.promptflow_tombstones (user_id,entity_type,entity_id) SELECT $1::uuid,'prompt',x::uuid FROM unnest($2::text[]) x ON CONFLICT (user_id,entity_type,entity_id) DO UPDATE SET deleted_at=now()",
      [userId, deletedPrompts]
    );
    await q.query('DELETE FROM public.promptflow_prompts WHERE user_id=$1::uuid AND id=ANY($2::uuid[])', [userId, deletedPrompts]);
  }
  if (deletedCollections.length) {
    await q.query(
      "INSERT INTO public.promptflow_tombstones (user_id,entity_type,entity_id) SELECT $1::uuid,'collection',x::uuid FROM unnest($2::text[]) x ON CONFLICT (user_id,entity_type,entity_id) DO UPDATE SET deleted_at=now()",
      [userId, deletedCollections]
    );
    await q.query('DELETE FROM public.promptflow_collections WHERE user_id=$1::uuid AND id=ANY($2::uuid[])', [userId, deletedCollections]);
  }

  const activeIds = prompts.map(item => item && item.id).filter(id => UUID.test(String(id || '')));
  if (activeIds.length) {
    await q.query(
      "DELETE FROM public.promptflow_tombstones WHERE user_id=$1::uuid AND entity_type='prompt' AND entity_id=ANY($2::uuid[])",
      [userId, activeIds]
    );
  }
  const activeCollectionIds = collections.map(item => item && item.id).filter(id => UUID.test(String(id || '')));
  if (activeCollectionIds.length) {
    await q.query(
      "DELETE FROM public.promptflow_tombstones WHERE user_id=$1::uuid AND entity_type='collection' AND entity_id=ANY($2::uuid[])",
      [userId, activeCollectionIds]
    );
  }
  return getLibrary(q, userId);
}
async function optimizePrompt(req, res, q, body) {
  if (!process.env.OPENAI_API_KEY) return reply(res, 503, { error: 'AI_NOT_CONFIGURED', message: 'Configure OPENAI_API_KEY dans Vercel pour activer l’optimiseur IA.' });
  if (!await rateLimit(q, req, 'optimize', 12)) return reply(res, 429, { error: 'Trop d’optimisations. Réessaie dans une heure.' });
  const prompt = clean(body.prompt, 12000);
  if (prompt.length < 10) return reply(res, 400, { error: 'Ajoute un prompt suffisamment détaillé.' });
  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + process.env.OPENAI_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: process.env.PROMPTFLOW_AI_MODEL || 'gpt-4.1-mini',
      instructions: 'Tu es un expert en conception de prompts. Réécris le prompt fourni pour le rendre précis, contextualisé, exploitable et facile à réutiliser. Conserve l’intention, les faits et les contraintes présents. N’invente aucune donnée. Ajoute uniquement des sections utiles : rôle, contexte, tâche, contraintes, format de sortie et critères de réussite. Garde les variables {{...}} intactes. Retourne uniquement le prompt final, sans commentaire ni préambule.',
      input: prompt,
      max_output_tokens: 2200
    }),
    signal: AbortSignal.timeout(25000)
  });
  const data = await response.json();
  if (!response.ok) {
    console.error('PromptFlow AI provider error:', response.status, JSON.stringify(data).slice(0, 600));
    return reply(res, 502, { error: 'Le service IA est momentanément indisponible.' });
  }
  const output = Array.isArray(data.output) ? data.output.flatMap(item => Array.isArray(item.content) ? item.content : [])
    .filter(item => item.type === 'output_text').map(item => item.text || '').join('\n') : '';
  const result = clean(data.output_text || output, 20000);
  if (!result) return reply(res, 502, { error: 'Le service IA n’a renvoyé aucun texte.' });
  return reply(res, 200, { ok: true, optimizedPrompt: result, model: data.model || process.env.PROMPTFLOW_AI_MODEL || 'gpt-4.1-mini' });
}
module.exports = async function handler(req, res) {
  if (!sameOrigin(req)) return reply(res, 403, { error: 'Requête refusée.' });
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return reply(res, 405, { error: 'Méthode non autorisée.' });
  }
  let body = {};
  if (req.method === 'POST') {
    try { body = bodyOf(req); } catch (_) { return reply(res, 400, { error: 'Le format de la requête est invalide.' }); }
    if (clean(body.website, 200)) return reply(res, 202, { ok: true });
  }
  try {
    const q = db();
    if (req.method === 'GET') {
      const share = clean(req.query && req.query.share, 64);
      if (share) {
        const rows = await q.query('SELECT id,title,content,category,model,tags,usage_count,updated_at FROM public.promptflow_prompts WHERE is_public=true AND public_share_code=$1 LIMIT 1', [share]);
        if (!rows.length) return reply(res, 404, { error: 'Ce lien de partage n’existe plus.' });
        const row = rows[0];
        return reply(res, 200, { prompt: {
          id: row.id, title: row.title, content: row.content, category: row.category,
          model: row.model, tags: row.tags || [], usageCount: row.usage_count, updatedAt: row.updated_at
        } });
      }
      if (req.query && req.query.public === '1') {
        const rows = await q.query('SELECT id,title,content,category,model,tags,usage_count,updated_at FROM public.promptflow_prompts WHERE is_public=true ORDER BY updated_at DESC LIMIT 100');
        return reply(res, 200, { prompts: rows.map(row => ({ id: row.id, title: row.title, content: row.content, category: row.category, model: row.model, tags: row.tags || [], usageCount: row.usage_count, updatedAt: row.updated_at })) });
      }
      const user = await getUser(req);
      if (!user) return reply(res, 401, { error: 'Connecte-toi pour synchroniser ta bibliothèque.' });
      return reply(res, 200, await getLibrary(q, user.id));
    }
    if (body.action === 'optimize') return await optimizePrompt(req, res, q, body);
    const user = await getUser(req);
    if (!user) return reply(res, 401, { error: 'Connecte-toi pour synchroniser ta bibliothèque.' });
    if (body.action === 'sync') return reply(res, 200, await syncLibrary(q, user.id, body));
    if (body.action === 'share') {
      const id = clean(body.promptId, 36);
      if (!UUID.test(id)) return reply(res, 400, { error: 'Prompt invalide.' });
      const enabled = Boolean(body.enabled);
      const code = enabled ? randomBytes(18).toString('base64url') : null;
      const rows = await q.query(
        'UPDATE public.promptflow_prompts SET is_public=$3,public_share_code=$4,updated_at=now() WHERE id=$1::uuid AND user_id=$2::uuid RETURNING public_share_code,is_public',
        [id, user.id, enabled, code]
      );
      if (!rows.length) return reply(res, 404, { error: 'Prompt introuvable.' });
      return reply(res, 200, { ok: true, enabled: rows[0].is_public, shareCode: rows[0].public_share_code });
    }
    if (body.action === 'use') {
      const id = clean(body.promptId, 36);
      if (!UUID.test(id)) return reply(res, 400, { error: 'Prompt invalide.' });
      const rows = await q.query(
        'UPDATE public.promptflow_prompts SET usage_count=usage_count+1,last_used_at=now(),updated_at=now() WHERE id=$1::uuid AND user_id=$2::uuid RETURNING usage_count,last_used_at',
        [id, user.id]
      );
      if (!rows.length) return reply(res, 404, { error: 'Prompt introuvable.' });
      return reply(res, 200, { ok: true, usageCount: rows[0].usage_count, lastUsedAt: rows[0].last_used_at });
    }
    return reply(res, 400, { error: 'Action inconnue.' });
  } catch (error) {
    if (error && error.code === 'DATABASE_NOT_CONFIGURED') return reply(res, 503, { error: 'DATABASE_NOT_CONFIGURED', message: 'Configure DATABASE_URL dans les variables Vercel.' });
    const status = Number(error && error.status);
    if (status === 401) return reply(res, 401, { error: error.message });
    if (status === 503) return reply(res, 503, { error: 'Service d’authentification momentanément indisponible.' });
    const diagnostic = error && typeof error === 'object' ? {
      name: error.name || 'UnknownError',
      code: typeof error.code === 'string' ? error.code : undefined,
      message: typeof error.message === 'string' ? error.message.replace(/postgres(?:ql)?:\/\/[^\s'"]+/gi, '[DATABASE_URL masquée]').slice(0, 400) : undefined
    } : { name: 'UnknownError' };
    console.error('PromptFlow API error:', JSON.stringify(diagnostic));
    return reply(res, 500, { error: 'Le service est momentanément indisponible.' });
  }
};
