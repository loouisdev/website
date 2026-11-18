let clientPromise;
const AUTH_CDN='https://cdn.jsdelivr.net/npm/@neon/auth/+esm';
async function client() {
  if (!clientPromise) clientPromise=import(AUTH_CDN).then(mod=>mod.createAuthClient(location.origin+'/api/auth'));
  return clientPromise;
}
export async function sessionState() {
  const auth=await client(), result=await auth.getSession();
  if(result.error) throw new Error(result.error.message||'Session indisponible.');
  return {auth,session:result.data?.session||null,user:result.data?.user||null};
}
export async function authHeaders() {
  const state=await sessionState();
  if(!state.user) return {};
  const result=await state.auth.token();
  if(result.error) throw new Error(result.error.message||'Impossible de vérifier la session.');
  const token=result.data?.token;
  if(!token) throw new Error('Aucun jeton de session disponible. Reconnecte-toi.');
  return {Authorization:'Bearer '+token};
}
export async function setupAuthUI() {
  const root=document.getElementById('authWidget');
  if(!root)return;
  root.innerHTML='<button class="comm-account-button" type="button" id="commAccountOpen">Connexion</button>'+
  '<dialog class="comm-auth-dialog" id="commAuthDialog"><form class="comm-auth-panel" id="commAuthForm">'+
  '<div class="comm-dialog-head"><div><span class="comm-kicker">COMPTE LOOUIS</span><h2 id="commAuthTitle">Connexion</h2></div><button class="comm-close" type="button" id="commAuthClose" aria-label="Fermer">×</button></div>'+
  '<p class="comm-auth-note">Le compte est facultatif. Tu peux utiliser les applications sans te connecter.</p>'+
  '<label id="commNameWrap" hidden>Nom affiché<input name="name" maxlength="40" autocomplete="nickname" placeholder="Membre"></label>'+
  '<label>Adresse e-mail<input name="email" type="email" required maxlength="254" autocomplete="email"></label>'+
  '<label>Mot de passe<input name="password" type="password" required minlength="8" maxlength="128" autocomplete="current-password"></label>'+
  '<p class="comm-form-message" id="commAuthMessage" aria-live="polite"></p><button class="comm-primary" id="commAuthSubmit" type="submit">Se connecter</button>'+
  '<button class="comm-text-button" id="commAuthMode" type="button">Créer un compte</button></form></dialog>';
  const dialog=root.querySelector('#commAuthDialog'), form=root.querySelector('#commAuthForm');
  const nameWrap=root.querySelector('#commNameWrap'), title=root.querySelector('#commAuthTitle'), submit=root.querySelector('#commAuthSubmit'), mode=root.querySelector('#commAuthMode'), message=root.querySelector('#commAuthMessage');
  let signUp=false, auth=null;
  function say(text,kind){message.textContent=text;message.className='comm-form-message'+(kind?' is-'+kind:'');}
  function paint(user){root.querySelector('#commAccountOpen').textContent=user?'Connecté':'Connexion';}
  function modePaint(){title.textContent=signUp?'Créer un compte':'Connexion';submit.textContent=signUp?'Créer mon compte':'Se connecter';mode.textContent=signUp?'J’ai déjà un compte':'Créer un compte';nameWrap.hidden=!signUp;form.elements.password.autocomplete=signUp?'new-password':'current-password';}
  root.querySelector('#commAccountOpen').addEventListener('click',async()=>{
    try{
      const s=await sessionState();auth=s.auth;
      if(s.user){if(confirm('Compte connecté ('+(s.user.email||'membre')+'). Se déconnecter ?')){await auth.signOut();paint(null);root.dispatchEvent(new CustomEvent('loouis-auth-change',{detail:{user:null}}));}return;}
      dialog.showModal();
    }catch{dialog.showModal();say('Le service de connexion est momentanément indisponible.','error');}
  });
  root.querySelector('#commAuthClose').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
  mode.addEventListener('click',()=>{signUp=!signUp;modePaint();say('');});
  form.addEventListener('submit',async e=>{
    e.preventDefault();submit.disabled=true;say('Vérification…');
    try{
      auth=auth||await client();
      const email=String(form.elements.email.value).trim(), password=String(form.elements.password.value);
      const result=signUp?await auth.signUp.email({name:String(form.elements.name.value).trim()||'Membre',email,password}):await auth.signIn.email({email,password});
      if(result.error)throw new Error(result.error.message||'La connexion a échoué.');
      const state=await auth.getSession();paint(state.data?.user||result.data?.user||null);form.reset();dialog.close();
      root.dispatchEvent(new CustomEvent('loouis-auth-change',{detail:{user:state.data?.user||result.data?.user||null}}));
    }catch(error){say(error.message||'Une erreur est survenue.','error');}
    finally{submit.disabled=false;}
  });
  modePaint();
  try{const s=await sessionState();auth=s.auth;paint(s.user);}catch{paint(null);}
}
