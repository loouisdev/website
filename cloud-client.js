import { createClient } from 'https://cdn.jsdelivr.net/npm/@neon/neon-js@0.10.2/+esm';
const client=createClient({
 auth:{url:new URL('/api/neon-auth',window.location.origin).toString()},
 dataApi:{url:'https://ep-green-mode-zagy4kke.apirest.c-2.eu-west-2.aws.neon.tech/neondb/rest/v1'}
});
async function getSession(){
 const result=await client.auth.getSession(),data=result?.data||null;
 return {session:data?.session||null,user:data?.user||data?.session?.user||null,error:result?.error||null};
}
export const cloud={client,auth:client.auth,getSession};
window.LoouisCloud=cloud;
window.dispatchEvent(new CustomEvent('loouis-cloud-ready'));
