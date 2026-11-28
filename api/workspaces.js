'use strict';
const { neon } = require('@neondatabase/serverless');
const { randomBytes, createHash, createPublicKey, verify, randomUUID } = require('node:crypto');
const AUTH_BASE_URL = 'https://ep-green-mode-zagy4kke.neonauth.c-2.eu-west-2.aws.neon.tech/neondb/auth';
const AUTH_ORIGIN = new URL(AUTH_BASE_URL).origin;
const AUTH_JWKS_URL = AUTH_BASE_URL + '/.well-known/jwks.json';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
let sql, jwks = {keys:[],expires:0};
function db(){if(!process.env.DATABASE_URL){const e=new Error('DATABASE_URL manquant');e.code='DATABASE_NOT_CONFIGURED';throw e;}if(!sql)sql=neon(process.env.DATABASE_URL);return sql;}
function reply(res,status,data){res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store, max-age=0');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.end(JSON.stringify(data));}
function sameOrigin(req){if(!req.headers.origin||!req.headers.host)return true;try{return new URL(req.headers.origin).host.toLowerCase()===String(req.headers.host).toLowerCase();}catch{return false;}}
function bodyOf(req){if(req.body&&typeof req.body==='object')return req.body;if(typeof req.body==='string')return JSON.parse(req.body);return {};}
const clean=(value,max=20000)=>typeof value==='string'?value.trim().replace(/\r\n?/g,'\n').slice(0,max):'';
async function keys(){if(jwks.expires>Date.now()&&jwks.keys.length)return jwks.keys;const response=await fetch(AUTH_JWKS_URL,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(5000)});if(!response.ok)throw new Error('AUTH_JWKS_UNAVAILABLE');const data=await response.json();if(!Array.isArray(data.keys)||!data.keys.length)throw new Error('AUTH_JWKS_EMPTY');jwks={keys:data.keys,expires:Date.now()+600000};return jwks.keys;}
async function getUser(req){
  const header=String(req.headers.authorization||'');const match=header.match(/^Bearer\s+([A-Za-z0-9._-]{30,8192})$/i);if(!match)return null;
  try{
    const parts=match[1].split('.');if(parts.length!==3)throw new Error('jwt');const decode=v=>Buffer.from(v,'base64url');
    const head=JSON.parse(decode(parts[0]).toString('utf8'));const payload=JSON.parse(decode(parts[1]).toString('utf8'));
    if(head.alg!=='EdDSA'||!head.kid)throw new Error('alg');
    const keyData=(await keys()).find(key=>key.kid===head.kid&&key.kty==='OKP'&&key.crv==='Ed25519');if(!keyData)throw new Error('key');
    const key=createPublicKey({key:keyData,format:'jwk'});if(!verify(null,Buffer.from(parts[0]+'.'+parts[1]),key,decode(parts[2])))throw new Error('sig');
    const now=Math.floor(Date.now()/1000),aud=Array.isArray(payload.aud)?payload.aud:[payload.aud];
    if(payload.iss!==AUTH_ORIGIN||!aud.includes(AUTH_ORIGIN)||!Number.isFinite(payload.exp)||payload.exp<=now||(payload.nbf&&payload.nbf>now)||!UUID.test(String(payload.sub||'')))throw new Error('claims');
    return {id:payload.sub};
  }catch(_){const e=new Error('Session invalide ou expirée. Reconnecte-toi.');e.status=401;throw e;}
}
function serialize(row){const source=row.payload&&typeof row.payload==='object'?row.payload:{};return {id:row.id,name:row.name,role:row.role,revision:Number(row.revision||1),payload:{prompts:sanitizePrompts(source.prompts),publishedAt:clean(source.publishedAt,40)||null},memberCount:Number(row.member_count||1),createdAt:row.created_at,updatedAt:row.updated_at};}
function sanitizePrompts(input){
  if(!Array.isArray(input))return [];
  return input.slice(0,1000).map(item=>{
    const title=clean(item&&item.title,120),content=clean(item&&item.content,20000);if(!title||!content)return null;
    const tags=Array.isArray(item.tags)?item.tags.map(tag=>clean(tag,32)).filter(Boolean).slice(0,12):[];
    return {id:UUID.test(String(item.id||''))?item.id:randomUUID(),title,content,category:clean(item.category,60)||'Autre',model:clean(item.model,40)||'Tous les modèles',tags,favorite:Boolean(item.favorite),updatedAt:clean(item.updatedAt,40)||new Date().toISOString()};
  }).filter(Boolean);
}
async function listWorkspaces(q,userId){
  const rows=await q.query(
    'SELECT w.id,w.name,w.owner_id,w.revision,w.payload,w.created_at,w.updated_at,m.role,(SELECT count(*)::int FROM public.promptflow_workspace_members mm WHERE mm.workspace_id=w.id) AS member_count FROM public.promptflow_workspaces w JOIN public.promptflow_workspace_members m ON m.workspace_id=w.id WHERE m.user_id=$1::uuid ORDER BY w.updated_at DESC',
    [userId]
  );
  return rows.map(serialize);
}
async function handler(req,res){
  if(!sameOrigin(req))return reply(res,403,{error:'Requête refusée.'});
  if(req.method!=='GET'&&req.method!=='POST'){res.setHeader('Allow','GET, POST');return reply(res,405,{error:'Méthode non autorisée.'});}
  let body={};if(req.method==='POST'){try{body=bodyOf(req);}catch(_){return reply(res,400,{error:'Format de requête invalide.'});}}
  try{
    const user=await getUser(req);if(!user)return reply(res,401,{error:'Connecte-toi pour accéder aux espaces.'});
    const q=db();
    if(req.method==='GET')return reply(res,200,{workspaces:await listWorkspaces(q,user.id)});
    const action=clean(body.action,24);
    if(action==='create'){
      const name=clean(body.name,80);if(!name)return reply(res,400,{error:'Donne un nom à cet espace.'});
      const id=randomUUID();
      const rows=await q.query("INSERT INTO public.promptflow_workspaces(id,owner_id,name,payload) VALUES($1::uuid,$2::uuid,$3,'{\"prompts\":[]}'::jsonb) RETURNING id,name,owner_id,revision,payload,created_at,updated_at",[id,user.id,name]);
      await q.query("INSERT INTO public.promptflow_workspace_members(workspace_id,user_id,role) VALUES($1::uuid,$2::uuid,'owner') ON CONFLICT DO NOTHING",[id,user.id]);
      return reply(res,201,{workspace:(await listWorkspaces(q,user.id)).find(item=>item.id===id)||serialize({...rows[0],role:'owner',member_count:1})});
    }
    if(action==='invite'){
      const workspaceId=clean(body.workspaceId,36);if(!UUID.test(workspaceId))return reply(res,400,{error:'Espace invalide.'});
      const members=await q.query('SELECT role FROM public.promptflow_workspace_members WHERE workspace_id=$1::uuid AND user_id=$2::uuid LIMIT 1',[workspaceId,user.id]);
      if(!members.length||!['owner','admin'].includes(members[0].role))return reply(res,403,{error:'Seuls les propriétaires et administrateurs peuvent inviter.'});
      const token=randomBytes(32).toString('base64url'),hash=createHash('sha256').update(token).digest('hex');
      await q.query("INSERT INTO public.promptflow_workspace_invites(id,workspace_id,token_hash,created_by,expires_at,uses_remaining) VALUES($1::uuid,$2::uuid,$3,$4::uuid,now()+interval '7 days',5)",[randomUUID(),workspaceId,hash,user.id]);
      return reply(res,200,{inviteUrl:'https://www.loouis.xyz/promptflow/?workspaceInvite='+token,expiresInDays:7,usesRemaining:5});
    }
    if(action==='join'){
      const token=clean(body.inviteCode,128);if(!/^[A-Za-z0-9_-]{30,100}$/.test(token))return reply(res,400,{error:'Lien d’invitation invalide.'});
      const hash=createHash('sha256').update(token).digest('hex');
      const joined=await q.query(
        "WITH invite AS (SELECT id,workspace_id FROM public.promptflow_workspace_invites WHERE token_hash=$1 AND expires_at>now() AND uses_remaining>0 FOR UPDATE), " +
        "member AS (INSERT INTO public.promptflow_workspace_members(workspace_id,user_id,role) SELECT workspace_id,$2::uuid,'editor' FROM invite ON CONFLICT(workspace_id,user_id) DO NOTHING RETURNING workspace_id), " +
        "consumed AS (UPDATE public.promptflow_workspace_invites SET uses_remaining=uses_remaining-1 WHERE id IN (SELECT id FROM invite) AND EXISTS(SELECT 1 FROM member) RETURNING workspace_id) " +
        "SELECT workspace_id FROM consumed",
        [hash,user.id]
      );
      if(!joined.length){
        const existing=await q.query("SELECT m.workspace_id FROM public.promptflow_workspace_invites i JOIN public.promptflow_workspace_members m ON m.workspace_id=i.workspace_id WHERE i.token_hash=$1 AND i.expires_at>now() AND m.user_id=$2::uuid LIMIT 1",[hash,user.id]);
        if(!existing.length)return reply(res,404,{error:'Ce lien est expiré ou a atteint sa limite d’utilisations.'});
      }
      return reply(res,200,{ok:true,workspaces:await listWorkspaces(q,user.id)});
    }
    if(action==='save'){
      const workspaceId=clean(body.workspaceId,36),revision=Number(body.revision);
      if(!UUID.test(workspaceId)||!Number.isSafeInteger(revision)||revision<1)return reply(res,400,{error:'Espace ou révision invalide.'});
      const members=await q.query('SELECT role FROM public.promptflow_workspace_members WHERE workspace_id=$1::uuid AND user_id=$2::uuid LIMIT 1',[workspaceId,user.id]);
      if(!members.length||!['owner','admin','editor'].includes(members[0].role))return reply(res,403,{error:'Tu n’as pas le droit de publier dans cet espace.'});
      const prompts=sanitizePrompts(body.prompts);
      const payload=JSON.stringify({prompts,publishedAt:new Date().toISOString()});
      const rows=await q.query('UPDATE public.promptflow_workspaces SET payload=$3::jsonb,revision=revision+1,updated_at=now() WHERE id=$1::uuid AND revision=$2 RETURNING id,name,owner_id,revision,payload,created_at,updated_at', [workspaceId,revision,payload]);
      if(!rows.length){const current=await q.query('SELECT revision FROM public.promptflow_workspaces WHERE id=$1::uuid',[workspaceId]);return reply(res,409,{error:'Conflit de synchronisation.',revision:Number(current[0]?.revision||revision)});}
      return reply(res,200,{ok:true,revision:Number(rows[0].revision)});
    }
    return reply(res,400,{error:'Action inconnue.'});
  }catch(error){
    if(error&&error.code==='DATABASE_NOT_CONFIGURED')return reply(res,503,{error:'DATABASE_NOT_CONFIGURED',message:'Configure DATABASE_URL dans Vercel.'});
    if(Number(error&&error.status)===401)return reply(res,401,{error:error.message});
    console.error('PromptFlow workspaces error:',String(error&&error.message||error).slice(0,300));
    return reply(res,500,{error:'Service d’espaces momentanément indisponible.'});
  }
}
module.exports=handler;
