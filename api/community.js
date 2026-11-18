'use strict';
const { neon } = require('@neondatabase/serverless');
const { createHmac, randomUUID, createPublicKey, verify } = require('node:crypto');

const AUTH_BASE_URL = 'https://ep-green-mode-zagy4kke.neonauth.c-2.eu-west-2.aws.neon.tech/neondb/auth';
const AUTH_JWKS_URL = AUTH_BASE_URL + '/.well-known/jwks.json';
const AUTH_ORIGIN = new URL(AUTH_BASE_URL).origin;
const COOKIE = 'loouis_community_visitor';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const TABLES = { scamradar:'scam_reports', statusboard:'status_reports', freealternatives:'software_alternatives' };
const NOTICE_TABLES = { ...TABLES, ideas:'ideas' };
const CATEGORIES = {
  scamradar:new Set(['phishing','fake_shop','impersonation','malware','subscription_trap','other']),
  statusboard:new Set(['social','gaming','cloud','developer','streaming','finance','shopping','other']),
  freealternatives:new Set(['productivity','design','development','security','media','office','other'])
};
let sql;
let jwks = { keys:[], expires:0 };

function db() {
  if (!process.env.DATABASE_URL) { const e = new Error('DATABASE_URL manquant'); e.code = 'DATABASE_NOT_CONFIGURED'; throw e; }
  if (!sql) sql = neon(process.env.DATABASE_URL);
  return sql;
}
function reply(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type','application/json; charset=utf-8');
  res.setHeader('Cache-Control','no-store, max-age=0');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.end(JSON.stringify(data));
}
function sameOrigin(req) {
  if (!req.headers.origin || !req.headers.host) return true;
  try { return new URL(req.headers.origin).host.toLowerCase() === String(req.headers.host).toLowerCase(); } catch { return false; }
}
function bodyOf(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body);
  return {};
}
const clean = (v,max=2000) => typeof v === 'string' ? v.trim().replace(/\r\n?/g,'\n').slice(0,max) : '';
const count = v => Array.from(v).length;
function safeUrl(value, required=false) {
  const raw = clean(value,2048);
  if (!raw) return required ? null : '';
  try { const u = new URL(raw); if (!['https:','http:'].includes(u.protocol) || !u.hostname || u.username || u.password) return null; return u.toString(); } catch { return null; }
}
function visitor(req,res) {
  const match = String(req.headers.cookie||'').match(new RegExp('(?:^|;\\s*)'+COOKIE+'=([0-9a-f-]{36})(?:;|$)','i'));
  if (match && UUID.test(match[1])) return match[1];
  const id = randomUUID();
  res.setHeader('Set-Cookie',COOKIE+'='+id+'; Path=/api/community; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax');
  return id;
}
function hmac(value) {
  const secret = process.env.COMMUNITY_RATE_LIMIT_SECRET || process.env.DATABASE_URL;
  return createHmac('sha256',secret).update(value).digest('hex');
}
async function rateLimit(q,req,action,max) {
  await q.query("DELETE FROM public.community_rate_limits WHERE window_started_at < now() - interval '24 hours'");
  const ip = req.headers['x-real-ip'] || String(req.headers['x-forwarded-for']||'').split(',')[0].trim() || (req.socket&&req.socket.remoteAddress) || 'unknown';
  const rows = await q.query(
    "INSERT INTO public.community_rate_limits (ip_hash,action,window_started_at,request_count) VALUES ($1,$2,now(),1) " +
    "ON CONFLICT (ip_hash,action) DO UPDATE SET request_count=CASE WHEN public.community_rate_limits.window_started_at < now()-interval '1 hour' THEN 1 ELSE public.community_rate_limits.request_count+1 END, " +
    "window_started_at=CASE WHEN public.community_rate_limits.window_started_at < now()-interval '1 hour' THEN now() ELSE public.community_rate_limits.window_started_at END RETURNING request_count",
    [hmac(String(ip)),action]
  );
  return Number(rows[0]?.request_count||0) <= max;
}
async function jwksKeys() {
  if (jwks.expires > Date.now() && jwks.keys.length) return jwks.keys;
  const response = await fetch(AUTH_JWKS_URL,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(5000)});
  if (!response.ok) throw new Error('AUTH_JWKS_UNAVAILABLE');
  const data = await response.json();
  if (!Array.isArray(data.keys) || !data.keys.length) throw new Error('AUTH_JWKS_EMPTY');
  jwks = {keys:data.keys,expires:Date.now()+600000};
  return jwks.keys;
}
async function getUser(req) {
  const header = String(req.headers.authorization||'');
  if (!header) return null;
  const match = header.match(/^Bearer\s+([A-Za-z0-9._-]{30,8192})$/i);
  if (!match) { const e=new Error('Session invalide'); e.status=401; throw e; }
  try {
    const parts = match[1].split('.');
    if (parts.length !== 3) throw new Error('JWT invalide');
    const decode = v => Buffer.from(v,'base64url');
    const head = JSON.parse(decode(parts[0]).toString('utf8'));
    const payload = JSON.parse(decode(parts[1]).toString('utf8'));
    if (head.alg !== 'EdDSA' || !head.kid) throw new Error('Algorithme invalide');
    const keyData = (await jwksKeys()).find(k=>k.kid===head.kid&&k.kty==='OKP'&&k.crv==='Ed25519');
    if (!keyData) throw new Error('Clé de signature inconnue');
    const key = createPublicKey({key:keyData,format:'jwk'});
    if (!verify(null,Buffer.from(parts[0]+'.'+parts[1]),key,decode(parts[2]))) throw new Error('Signature invalide');
    const now = Math.floor(Date.now()/1000);
    const aud = Array.isArray(payload.aud)?payload.aud:[payload.aud];
    if (payload.iss!==AUTH_ORIGIN || !aud.includes(AUTH_ORIGIN) || !Number.isFinite(payload.exp) || payload.exp<=now || (payload.nbf&&payload.nbf>now) || !UUID.test(String(payload.sub||''))) throw new Error('Claims invalides');
    return {id:payload.sub};
  } catch (_) { const e=new Error('Session invalide ou expirée. Reconnecte-toi.'); e.status=401; throw e; }
}
async function moderator(q,user) {
  if (!user) return false;
  const rows = await q.query('SELECT 1 FROM public.community_moderators WHERE user_id=$1::uuid LIMIT 1',[user.id]);
  return rows.length>0;
}
function tableFor(app) { return TABLES[app]; }
async function listItems(q,app,hash,sort) {
  const table = tableFor(app);
  const select = {
    scamradar:"SELECT s.id,s.report_type,s.target_url,s.title,s.summary,s.category,s.vote_count,s.author_label,s.created_at,EXISTS(SELECT 1 FROM public.community_votes v WHERE v.app_key='scamradar' AND v.item_id=s.id AND v.voter_hash=$1) AS has_voted FROM public.scam_reports s WHERE s.moderation_status='published' ",
    statusboard:"SELECT s.id,s.service_name,s.service_url,s.category,s.reported_state,s.summary,s.vote_count,s.author_label,s.created_at,EXISTS(SELECT 1 FROM public.community_votes v WHERE v.app_key='statusboard' AND v.item_id=s.id AND v.voter_hash=$1) AS has_voted FROM public.status_reports s WHERE s.moderation_status='published' ",
    freealternatives:"SELECT s.id,s.original_name,s.alternative_name,s.alternative_url,s.category,s.pricing_model,s.platforms,s.summary,s.vote_count,s.author_label,s.created_at,EXISTS(SELECT 1 FROM public.community_votes v WHERE v.app_key='freealternatives' AND v.item_id=s.id AND v.voter_hash=$1) AS has_voted FROM public.software_alternatives s WHERE s.moderation_status='published' "
  };
  const order = app==='statusboard'||sort==='recent' ? 'ORDER BY s.created_at DESC' : 'ORDER BY s.vote_count DESC,s.created_at DESC';
  const rows = await q.query(select[app]+order+' LIMIT 100',[hash]);
  const stats = await q.query('SELECT count(*)::int AS total,COALESCE(sum(vote_count),0)::int AS votes FROM public.'+table+" WHERE moderation_status='published'");
  return {items:rows,stats:stats[0]||{total:0,votes:0}};
}
async function submit(q,req,b,app,user) {
  const authorId = user?.id||null;
  const authorLabel = user?'Membre':'Visiteur';
  if (app==='scamradar') {
    const type=clean(b.reportType,24), title=clean(b.title,140), summary=clean(b.summary,1600);
    let url=safeUrl(b.targetUrl);
    if (url) { const parsed = new URL(url); parsed.search = ''; parsed.hash = ''; url = parsed.toString(); }
    const category=clean(b.category,40);
    if (!['website','email','sms','message','other'].includes(type)||count(title)<6||count(summary)<20||!CATEGORIES.scamradar.has(category)||url===null) return {status:400,body:{error:'Vérifie les champs et décris les faits sans données personnelles.'}};
    if (/(\+?\d[\d\s().-]{7,}\d)|[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/.test(summary)) return {status:400,body:{error:'Ne publie pas de numéro de téléphone ni d’adresse e-mail personnelle.'}};
    if (!await rateLimit(q,req,'submit_scam',3)) return {status:429,body:{error:'Trop de propositions. Réessaie dans une heure.'}};
    const rows=await q.query('INSERT INTO public.scam_reports (report_type,target_url,title,summary,category,author_user_id,author_label) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id',[type,url||null,title,summary,category,authorId,authorLabel]);
    return {status:201,body:{ok:true,id:rows[0].id,message:'Signalement envoyé pour vérification avant publication.'}};
  }
  if (app==='statusboard') {
    const name=clean(b.serviceName,100), url=safeUrl(b.serviceUrl), category=clean(b.category,40), state=clean(b.reportedState,20), summary=clean(b.summary,1200);
    if(count(name)<2||count(summary)<10||!CATEGORIES.statusboard.has(category)||!['operational','degraded','outage','maintenance'].includes(state)||url===null) return {status:400,body:{error:'Vérifie le service, son état et la description.'}};
    if (!await rateLimit(q,req,'submit_status',4)) return {status:429,body:{error:'Trop de signalements. Réessaie dans une heure.'}};
    const rows=await q.query('INSERT INTO public.status_reports (service_name,service_url,category,reported_state,summary,author_user_id,author_label) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id',[name,url||null,category,state,summary,authorId,authorLabel]);
    return {status:201,body:{ok:true,id:rows[0].id,message:'État envoyé pour validation avant publication.'}};
  }
  if (app==='freealternatives') {
    const original=clean(b.originalName,120), alternative=clean(b.alternativeName,120), url=safeUrl(b.alternativeUrl,true), category=clean(b.category,40), pricing=clean(b.pricingModel,20), platforms=clean(b.platforms,160), summary=clean(b.summary,1200);
    if(count(original)<2||count(alternative)<2||!url||!CATEGORIES.freealternatives.has(category)||!['free','freemium','open_source','paid'].includes(pricing)||count(platforms)<2||count(summary)<15) return {status:400,body:{error:'Vérifie le logiciel, l’alternative, son URL et ses détails.'}};
    if (!await rateLimit(q,req,'submit_alternative',5)) return {status:429,body:{error:'Trop de propositions. Réessaie dans une heure.'}};
    const rows=await q.query('INSERT INTO public.software_alternatives (original_name,alternative_name,alternative_url,category,pricing_model,platforms,summary,author_user_id,author_label) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id',[original,alternative,url,category,pricing,platforms,summary,authorId,authorLabel]);
    return {status:201,body:{ok:true,id:rows[0].id,message:'Alternative envoyée pour validation avant publication.'}};
  }
  return {status:400,body:{error:'Application inconnue.'}};
}
async function vote(q,req,b,app,user,visitorId) {
  const id=clean(b.itemId,36), table=tableFor(app);
  if (!table||!UUID.test(id)) return {status:400,body:{error:'Élément invalide.'}};
  if (!await rateLimit(q,req,'vote',40)) return {status:429,body:{error:'Trop de votes. Réessaie dans une heure.'}};
  const hash=hmac(user?'user:'+user.id:'visitor:'+visitorId);
  const query="WITH eligible AS (SELECT id FROM public."+table+" WHERE id=$1::uuid AND moderation_status='published'), " +
    "new_vote AS (INSERT INTO public.community_votes (app_key,item_id,voter_hash) SELECT $2,$1::uuid,$3 FROM eligible ON CONFLICT DO NOTHING RETURNING 1), " +
    "updated AS (UPDATE public."+table+" s SET vote_count=s.vote_count+1,updated_at=now() FROM new_vote WHERE s.id=$1::uuid RETURNING s.vote_count) " +
    "SELECT EXISTS(SELECT 1 FROM eligible) AS eligible,EXISTS(SELECT 1 FROM new_vote) AS added,COALESCE((SELECT vote_count FROM updated),(SELECT vote_count FROM public."+table+" WHERE id=$1::uuid)) AS vote_count";
  const rows=await q.query(query,[id,app,hash]), row=rows[0];
  if (!row?.eligible) return {status:404,body:{error:'Cet élément n’est pas disponible.'}};
  return {status:200,body:{ok:true,alreadyVoted:!row.added,voteCount:Number(row.vote_count||0)}};
}
async function saveNotice(q,req,b) {
  const app=clean(b.app,24), id=clean(b.itemId,36), name=clean(b.name,120), email=clean(b.email,254).toLowerCase();
  const reason=clean(b.reason,40), explanation=clean(b.explanation,2000), table=NOTICE_TABLES[app];
  if (!table||!UUID.test(id)||count(name)<2||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!['illegal','personal_data','copyright','defamation','spam','false_information','other'].includes(reason)||count(explanation)<20) return {status:400,body:{error:'Complète le nom, l’adresse e-mail, le motif et une explication détaillée.'}};
  if (!await rateLimit(q,req,'notice',5)) return {status:429,body:{error:'Trop de signalements. Réessaie plus tard.'}};
  const visible = app==='ideas' ? "status <> 'declined'" : "moderation_status='published'";
  const exists=await q.query('SELECT 1 FROM public.'+table+' WHERE id=$1::uuid AND '+visible+' LIMIT 1',[id]);
  if (!exists.length) return {status:404,body:{error:'Contenu introuvable ou déjà retiré.'}};
  await q.query('INSERT INTO public.community_notices (app_key,item_id,reporter_name,reporter_email,reason,explanation) VALUES ($1,$2::uuid,$3,$4,$5,$6)',[app,id,name,email,reason,explanation]);
  return {status:201,body:{ok:true,message:'Signalement transmis à la modération.'}};
}
async function moderationData(q) {
  const a=await q.query("SELECT id,title,summary,category,created_at FROM public.scam_reports WHERE moderation_status='pending' ORDER BY created_at ASC LIMIT 100");
  const b=await q.query("SELECT id,service_name AS title,summary,category,reported_state AS detail,created_at FROM public.status_reports WHERE moderation_status='pending' ORDER BY created_at ASC LIMIT 100");
  const c=await q.query("SELECT id,original_name || ' → ' || alternative_name AS title,summary,category,pricing_model AS detail,created_at FROM public.software_alternatives WHERE moderation_status='pending' ORDER BY created_at ASC LIMIT 100");
  const d=await q.query("SELECT id,app_key,item_id,reporter_name,reporter_email,reason,explanation,created_at FROM public.community_notices WHERE status='pending' ORDER BY created_at ASC LIMIT 100");
  return {pending:[...a.map(x=>({...x,app:'scamradar'})),...b.map(x=>({...x,app:'statusboard'})),...c.map(x=>({...x,app:'freealternatives'}))],notices:d};
}
module.exports = async function handler(req,res) {
  if (!sameOrigin(req)) return reply(res,403,{error:'Requête refusée.'});
  if (req.method!=='GET'&&req.method!=='POST') { res.setHeader('Allow','GET, POST'); return reply(res,405,{error:'Méthode non autorisée.'}); }
  try {
    const q=db(), user=await getUser(req);
    if (req.method==='GET') {
      const app=clean(req.query?.app,24), action=clean(req.query?.action,20), visitorId=visitor(req,res);
      if (action==='admin') {
        if (!await moderator(q,user)) return reply(res,403,{error:'Accès réservé à la modération.'});
        return reply(res,200,await moderationData(q));
      }
      if (!tableFor(app)) return reply(res,400,{error:'Application inconnue.'});
      const hash=hmac(user?'user:'+user.id:'visitor:'+visitorId);
      return reply(res,200,await listItems(q,app,hash,clean(req.query?.sort,12)));
    }
    let b; try { b=bodyOf(req); } catch { return reply(res,400,{error:'Format de requête invalide.'}); }
    if (clean(b.website)) return reply(res,202,{ok:true});
    const visitorId=visitor(req,res), app=clean(b.app,24);
    let result;
    if (b.action==='submit') result=await submit(q,req,b,app,user);
    else if (b.action==='vote') result=await vote(q,req,b,app,user,visitorId);
    else if (b.action==='notice') result=await saveNotice(q,req,b);
    else if (b.action==='moderate') {
      if (!await moderator(q,user)) return reply(res,403,{error:'Accès réservé à la modération.'});
      const table=tableFor(app), id=clean(b.itemId,36), state=clean(b.status,16);
      if (!table||!UUID.test(id)||!['published','rejected'].includes(state)) return reply(res,400,{error:'Action de modération invalide.'});
      const rows=await q.query('UPDATE public.'+table+' SET moderation_status=$2,updated_at=now() WHERE id=$1::uuid RETURNING id',[id,state]);
      result=rows.length?{status:200,body:{ok:true}}:{status:404,body:{error:'Contenu introuvable.'}};
    } else if (b.action==='review_notice') {
      if (!await moderator(q,user)) return reply(res,403,{error:'Accès réservé à la modération.'});
      const id=clean(b.noticeId,36), state=clean(b.status,16);
      if (!UUID.test(id)||!['reviewed','rejected'].includes(state)) return reply(res,400,{error:'Signalement invalide.'});
      const rows=await q.query('UPDATE public.community_notices SET status=$2,reviewed_at=now() WHERE id=$1::uuid RETURNING id',[id,state]);
      result=rows.length?{status:200,body:{ok:true}}:{status:404,body:{error:'Signalement introuvable.'}};
    } else return reply(res,400,{error:'Action inconnue.'});
    return reply(res,result.status,result.body);
  } catch (error) {
    const status=error?.status||(error?.code==='DATABASE_NOT_CONFIGURED'?503:error?.code==='23505'?409:500);
    if (status>=500) console.error('Community API error:',JSON.stringify({name:error?.name||'Error',code:error?.code,message:String(error?.message||'UnknownError').replace(/postgres(?:ql)?:\/\/[^\s'"]+/gi,'[DATABASE_URL masquée]').slice(0,400)}));
    return reply(res,status,{error:status===401?'Session invalide ou expirée. Reconnecte-toi.':status===503?'Configure DATABASE_URL dans Vercel.':status===409?'Cette proposition existe déjà dans la base.':'Le service est momentanément indisponible.'});
  }
};
