import {cloud} from '../cloud-client.js';
const $=s=>document.querySelector(s),message=$('#account-message'),authPanel=$('#auth-panel'),signedPanel=$('#signed-in-panel'),form=$('#auth-form'),verify=$('#verify-form'),forgot=$('#forgot-form'),reset=$('#reset-form'),forgotLink=$('#forgot-password'),nameField=$('#name-field'),submit=$('#auth-submit');let mode='signin',pendingEmail='';
function say(text,error=false){message.textContent=text;message.classList.toggle('is-error',error);}
function setMode(next){mode=next;nameField.hidden=mode!=='signup';$('#account-password').autocomplete=mode==='signup'?'new-password':'current-password';submit.textContent=mode==='signup'?'Créer mon compte':'Se connecter';$('#tab-signin').classList.toggle('is-active',mode==='signin');$('#tab-signup').classList.toggle('is-active',mode==='signup');form.hidden=false;verify.hidden=true;forgot.hidden=true;reset.hidden=true;forgotLink.hidden=false;say('');}
async function loadSaves(id){
 const root=$('#saved-apps');root.replaceChildren();
 const {data,error}=await cloud.client.from('app_backups').select('app_slug,updated_at').eq('user_id',id).order('updated_at',{ascending:false});
 if(error){root.textContent='Impossible de charger tes sauvegardes pour le moment.';return;}
 if(!data?.length){root.textContent='Aucune sauvegarde pour le moment. Ouvre une application et clique sur « Sauvegarder dans mon compte ». ';return;}
 const labels={tripcheck:'TripCheck',packcheck:'PackCheck',focustimer:'FocusTimer',taskflow:'TaskFlow',dayplan:'DayPlan',habitcheck:'HabitCheck',weekplan:'WeekPlan',pacecalc:'PaceCalc',splitcheck:'SplitCheck',raceplan:'RacePlan',tracktimer:'TrackTimer',trainingcheck:'TrainingCheck',meetcheck:'MeetCheck',warmup:'WarmUp',recoverycheck:'RecoveryCheck',grocerycheck:'GroceryCheck',fridgecheck:'FridgeCheck',cleanplan:'CleanPlan'};
 data.forEach(row=>{
  const d=document.createElement('div');d.className='ll-saved-row';
  const info=document.createElement('div');info.className='ll-saved-info';
  const b=document.createElement('strong');b.textContent=labels[row.app_slug]||row.app_slug;
  const t=document.createElement('time');t.textContent=row.updated_at?new Date(row.updated_at).toLocaleString('fr-BE'):'Date inconnue';
  info.append(b,t);
  const del=document.createElement('button');del.type='button';del.className='ll-saved-delete';del.textContent='Supprimer';
  del.addEventListener('click',async()=>{
   if(!window.confirm('Supprimer la sauvegarde '+(labels[row.app_slug]||row.app_slug)+' ?'))return;
   del.disabled=true;
   const result=await cloud.client.from('app_backups').delete().eq('user_id',id).eq('app_slug',row.app_slug);
   if(result.error){say(result.error.message||'Suppression impossible.',true);del.disabled=false;return;}
   say('Sauvegarde supprimée.');await loadSaves(id);
  });
  d.append(info,del);root.append(d);
 });
}
async function render(){const {user}=await cloud.getSession();if(!user){authPanel.hidden=false;signedPanel.hidden=true;return;}authPanel.hidden=true;signedPanel.hidden=false;$('#signed-in-name').textContent=user.name||'Mon compte';$('#signed-in-email').textContent=user.email||'';await loadSaves(user.id);window.dispatchEvent(new CustomEvent('loouis-session-changed',{detail:{user}}));}
$('#tab-signin').onclick=()=>setMode('signin');$('#tab-signup').onclick=()=>setMode('signup');
forgotLink.addEventListener('click',()=>{const email=$('#account-email').value.trim().toLowerCase();if(email)$('#forgot-email').value=email;form.hidden=true;forgot.hidden=false;verify.hidden=true;reset.hidden=true;forgotLink.hidden=true;say('Indique ton adresse e-mail pour recevoir un code.');});
$('#back-to-login').addEventListener('click',()=>setMode('signin'));
forgot.addEventListener('submit',async e=>{e.preventDefault();const b=forgot.querySelector('button[type=submit]');b.disabled=true;pendingEmail=$('#forgot-email').value.trim().toLowerCase();say('Envoi du code…');try{const r=await cloud.auth.forgetPassword.emailOtp({email:pendingEmail});if(r.error)throw Error(r.error.message||'Envoi impossible.');forgot.hidden=true;reset.hidden=false;say('Un code de réinitialisation a été envoyé par e-mail.');}catch(err){say(err.message||'Envoi impossible.',true);}finally{b.disabled=false;}});
reset.addEventListener('submit',async e=>{e.preventDefault();const b=reset.querySelector('button[type=submit]');b.disabled=true;say('Réinitialisation en cours…');try{const r=await cloud.auth.emailOtp.resetPassword({email:pendingEmail,otp:$('#reset-code').value.trim(),password:$('#reset-password').value});if(r.error)throw Error(r.error.message||'Réinitialisation impossible.');reset.hidden=true;form.hidden=false;forgotLink.hidden=false;setMode('signin');say('Mot de passe réinitialisé. Tu peux maintenant te connecter.');}catch(err){say(err.message||'Code invalide ou expiré.',true);}finally{b.disabled=false;}});

form.addEventListener('submit',async e=>{e.preventDefault();submit.disabled=true;say('Connexion en cours…');const email=$('#account-email').value.trim().toLowerCase(),password=$('#account-password').value;try{const r=mode==='signup'?await cloud.auth.signUp.email({name:$('#account-name').value.trim()||email.split('@')[0],email,password}):await cloud.auth.signIn.email({email,password});if(r.error)throw Error(r.error.message||'Connexion impossible.');pendingEmail=email;const {user}=await cloud.getSession();if(user?.emailVerified){say('Compte connecté.');await render();return;}form.hidden=true;verify.hidden=false;say('Un code de vérification a été envoyé à ton adresse e-mail.');}catch(err){say(err.message||'Une erreur est survenue.',true);}finally{submit.disabled=false;}});
verify.addEventListener('submit',async e=>{e.preventDefault();const b=verify.querySelector('button[type=submit]');b.disabled=true;try{const r=await cloud.auth.emailOtp.verifyEmail({email:pendingEmail,otp:$('#verify-code').value.trim()});if(r.error)throw Error(r.error.message||'Code invalide.');say('Adresse vérifiée.');await render();}catch(err){say(err.message||'Code invalide ou expiré.',true);}finally{b.disabled=false;}});
$('#resend-code').onclick=async()=>{const b=$('#resend-code');b.disabled=true;try{const r=await cloud.auth.emailOtp.sendVerificationOtp({email:pendingEmail,type:'email-verification'});if(r.error)throw Error(r.error.message||'Envoi impossible.');say('Un nouveau code a été demandé.');}catch(err){say(err.message||'Envoi impossible.',true);}finally{b.disabled=false;}};
$('#signout').onclick=async()=>{const r=await cloud.auth.signOut();if(r.error)say(r.error.message||'Déconnexion impossible.',true);else{say('Tu es déconnecté.');window.dispatchEvent(new CustomEvent('loouis-session-changed',{detail:{user:null}}));await render();}};
try{await render();}catch(err){say('Service de compte momentanément indisponible. '+(err.message||''),true);}
