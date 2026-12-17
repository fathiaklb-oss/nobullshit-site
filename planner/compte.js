/* NO BULLSHIT : connexion, accès payé et sauvegarde.
   Ce fichier entoure le planner sans le modifier. Le planner écrit tout dans localStorage « nb-t1 ». */
(()=>{
const U='https://hwmuacpsfhoaadzdnphm.supabase.co',P='sb_publishable_iJJo9zEkzfm6MKkmp_vqjg_O86w6pPc',K='nb-t1';
const LS=localStorage,poser=Storage.prototype.setItem,$=i=>document.getElementById(i);
const lis=k=>{try{return JSON.parse(LS.getItem(k))}catch(e){return null}},ecris=(k,v)=>{try{poser.call(LS,k,JSON.stringify(v))}catch(e){}},ote=k=>LS.removeItem(k);
const eg=(a,b)=>a===b||JSON.stringify(tri(a))===JSON.stringify(tri(b));
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x),tri=x=>Array.isArray(x)?x.map(tri):obj(x)?Object.keys(x).sort().reduce((o,k)=>(x[k]!==undefined&&(o[k]=tri(x[k])),o),{}):x;

/* ---------- ce qui part en ligne (seulement si elle a dit oui) ----------
   Tout champ absent de ces listes reste dans le téléphone : compléments, humeur, sommeil, kit de survie, sport, foi, position. */
const HAUT=['name','th','mode','goal','len','week','w','hab','scr','co','rc','td','r','sac','on','ct','dem','t0','en','tv','csn'],JOUR=['b','w','p','t','q','e','g','x','z'];
const prends=(o,l)=>l.reduce((r,k)=>(o[k]!==undefined&&(r[k]=o[k]),r),{});
function filtre(S){const o=prends(S,HAUT);o.days={};for(const j in S.days||{}){const d=prends(S.days[j],JOUR);if(obj(d.b)){d.b={...d.b};delete d.b[2]}o.days[j]=d}return JSON.parse(JSON.stringify(o))}
const jour=()=>({b:{},w:0,m:null,p:{t:'',d:false},t:[0,1,2].map(()=>({t:'',d:false})),s:{},n:null,q:0,e:null,k:{}});
function greffe(S,M){S={...S};HAUT.forEach(k=>{if(M[k]===undefined)delete S[k];else S[k]=M[k]});const D={...(S.days||{})};
 for(const j in M.days||{}){const a=D[j]||jour(),n={...a};JOUR.forEach(k=>{if(M.days[j][k]!==undefined)n[k]=M.days[j][k];else if(!(k in jour()))delete n[k]});if(a.b&&a.b[2]!==undefined)n.b={...n.b,2:a.b[2]};D[j]=n}
 S.days=D;return S}
/* fusion à trois : b = dernier état commun, l = ce téléphone, r = en ligne */
function fusion(b,l,r){if(eg(l,r))return l;if(eg(l,b))return r;if(eg(r,b))return l;
 if(obj(l)&&obj(r)){const o={};new Set([...Object.keys(r),...Object.keys(l)]).forEach(k=>{const v=fusion(obj(b)?b[k]:undefined,l[k],r[k]);if(v!==undefined)o[k]=v});return o}
 if(Array.isArray(l)&&Array.isArray(r)){const ids=a=>a.every(x=>obj(x)&&x.id!=null),B=Array.isArray(b)?b:[];
  if(ids(l)&&ids(r)&&ids(B)){const t=(a,i)=>a.find(x=>x.id===i),o=[];l.concat(r.filter(x=>!t(l,x.id))).forEach(x=>{const v=fusion(t(B,x.id),t(l,x.id),t(r,x.id));if(v)o.push(v)});return o}
  if(l.length===r.length&&l.every(obj)&&r.every(obj))return l.map((x,i)=>fusion(B[i],x,r[i]))}
 return l===undefined?r:l}

/* ---------- réseau ---------- */
class Err extends Error{constructor(s,c){super(c||s);this.s=s;this.c=c}}
async function req(u,o={},jeton,ms=12000){const A=new AbortController(),t=setTimeout(()=>A.abort(),ms);let r;
 try{r=await fetch(U+u,{method:o.m||'GET',signal:A.signal,keepalive:!!o.k,headers:{apikey:P,...(jeton?{Authorization:'Bearer '+jeton}:{}),...(o.b?{'Content-Type':'application/json'}:{}),...(o.h||{})},body:o.b?JSON.stringify(o.b):undefined})}catch(e){throw new Err(0)}finally{clearTimeout(t)}
 const x=await r.text();let j=null;try{j=x?JSON.parse(x):null}catch(e){}if(!r.ok)throw new Err(r.status,j&&(j.error_code||j.code));return j}
const ses=()=>lis('nb-s'),garde=j=>ecris('nb-s',{at:j.access_token,rt:j.refresh_token,ex:Date.now()+(j.expires_in-90)*1000,u:j.user.id,m:j.user.email,d:j.user.user_metadata||{}});
let rf=null;async function jeton(){const s=ses();if(!s)throw new Err(401);if(s.ex>Date.now())return s.at;
 return rf=rf||(async()=>{try{const j=await req('/auth/v1/token?grant_type=refresh_token',{m:'POST',b:{refresh_token:s.rt}});garde(j);return j.access_token}
  catch(e){const n=ses();if(n&&n.rt!==s.rt)return n.at;if(e.s===400||e.s===401||e.s===403){ote('nb-s');throw new Err(401)}throw e}finally{rf=null}})()}
const api=async(u,o,ms)=>req(u,o,await jeton(),ms);
const propre=t=>String(t||'').trim().replace(/\s+/g,' ').replace(/'/g,'’').slice(0,20);
async function fiche(d){const s=ses();if(!s)return;const n={...s.d,...d};if(eg(n,s.d))return;const j=await api('/auth/v1/user',{m:'PUT',b:{data:d}});const z=ses();if(z)ecris('nb-s',{...z,d:j.user_metadata||n})}

/* ---------- sauvegarde ---------- */
const oui=()=>{const s=ses();return !!s&&s.d.garde==='oui'};
let occ=false,encore=false,tm=null,ouvert=false,hors=false;
async function synchro(applique,ms){if(!oui())return false;if(occ){encore=true;return false}occ=true;let change=false;
 try{for(let i=0;i<4;i++){
  const l0=await api('/rest/v1/planners?select=data,updated_at',{},ms),li=l0&&l0[0],S=lis(K),L=S?filtre(S):null,B=lis('nb-b');
  if(!oui())break;
  const M=li?(L?fusion(B||{},L,li.data):li.data):L;if(!M)break;
  if(!li||!eg(M,li.data)){
   const q=li?await api('/rest/v1/planners?user_id=eq.'+ses().u+'&updated_at=eq.'+encodeURIComponent(li.updated_at),{m:'PATCH',b:{data:M},h:{Prefer:'return=representation'}},ms)
    :await api('/rest/v1/planners?on_conflict=user_id',{m:'POST',b:{data:M},h:{Prefer:'return=representation,resolution=ignore-duplicates'}},ms);
   if(!q||!q.length)continue}
  if(!oui()){await efface();break}
  if(applique&&(!L||!eg(M,L))&&eg(lis(K),S)){ecris(K,greffe(S||{},M));ecris('nb-b',M);change=true}else if(L)ecris('nb-b',L);
  hors=false;const z=lis(K)||{};fiche({name:propre(z.name),th:String(z.th||0)}).catch(()=>{});break}
 }catch(e){if(e.s===0&&ouvert&&!hors){hors=true;bulle('T’as plus de réseau. Continue d’écrire, j’enregistre tout dès que ça revient.')}else if(e.s===401&&ouvert)bulle('Reconnecte-toi pour que j’enregistre la suite.','Me reconnecter',()=>location.reload());tm=tm||setTimeout(()=>{tm=null;synchro()},20000)}
 finally{occ=false;if(encore){encore=false;bientot()}}return change}
const bientot=()=>{clearTimeout(tm);tm=setTimeout(()=>{tm=null;synchro()},1500)};
const efface=()=>api('/rest/v1/planners?user_id=eq.'+ses().u,{m:'DELETE'});
/* plusieurs comptes sur le même appareil : chacun garde ses notes */
function range(){const u=LS.getItem('nb-u');if(u){['nb-t1','nb-b'].forEach(k=>{const v=LS.getItem(k);if(v!=null)poser.call(LS,k+':'+u,v);ote(k)})}ote('nb-u')}
function chezElle(u){const a=LS.getItem('nb-u');if(a===u)return;if(a)range();['nb-t1','nb-b'].forEach(k=>{const v=LS.getItem(k+':'+u);if(v!=null){poser.call(LS,k,v);ote(k+':'+u)}});poser.call(LS,'nb-u',u)}

/* ---------- écrans ---------- */
const ech=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ecran=h=>{const m=$('m');m.innerHTML=h;scrollTo(0,0);const t=m.querySelector('h1');if(t){t.tabIndex=-1;t.focus({preventScroll:true})}},dis=t=>{const e=$('er');if(e)e.textContent=t||''};
const TX={reseau:'T’as plus de réseau. Réessaie dans un instant.',trop:'Doucement. Attends une minute avant de demander un autre code.',faux:'Ce code est faux ou il est mort. Demandes-en un autre.',mail:'Cet e-mail est bizarre. Vérifie-le.',panne:'Ça bugue de mon côté. Réessaie dans une minute.'};
const quoi=e=>e.s===0?TX.reseau:e.s===429?TX.trop:(e.s===400||e.s===422)&&/email|validation/.test(e.c||'')?TX.mail:TX.panne;
let qui={n:'',m:''},rb=0;
const envoie=()=>{const z=lis(K)||{};return req('/auth/v1/otp',{m:'POST',b:{email:qui.m,create_user:true,data:{name:propre(qui.n),th:String(z.th||0)}}})};
function porte(){const z=lis(K)||{};qui.n=qui.n||z.name||'';
 ecran(`<h1>C’est qui&nbsp;?</h1><p>Mets ton prénom et l’e-mail de ton achat. Je t’envoie un code.</p><form id="f" novalidate><label>Ton prénom<input id="n" maxlength="20" autocomplete="given-name" value="${ech(qui.n)}"></label><label>Ton e-mail<input id="e" type="email" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false" value="${ech(qui.m)}"></label><div class="e" id="er" role="alert"></div><button class="b">Envoie-moi le code</button></form>`);
 $('f').onsubmit=async ev=>{ev.preventDefault();const n=$('n').value.trim(),m=$('e').value.trim().toLowerCase(),b=$('f').querySelector('.b');if(!n)return $('n').focus();if(!/^\S+@\S+\.\S{2,}$/.test(m)){dis(TX.mail);return $('e').focus()}
  qui={n:n[0].toUpperCase()+n.slice(1),m};b.disabled=true;dis();try{await envoie();code()}catch(e){if(e.s===429&&rb>Date.now()-6e5)return code();dis(quoi(e));b.disabled=false}}}
function code(){rb=Date.now();ecran(`<h1>Va voir tes mails.</h1><p>Je t’ai envoyé un code à 6 chiffres. Regarde aussi dans tes spams, il aime bien s’y cacher.</p><form id="f" novalidate><label>Ton code<input id="c" inputmode="numeric" autocomplete="one-time-code" maxlength="7"></label><div class="e" id="er" role="alert"></div><button class="b">Ouvre mon planner</button></form><button class="l" id="rv" disabled></button><button class="l" id="ch">Changer d’e-mail</button>`);
 const rv=$('rv'),tic=()=>{if(!rv.isConnected)return;const s=60-Math.floor((Date.now()-rb)/1000);rv.disabled=s>0;rv.textContent=s>0?'Renvoie-moi un code ('+s+' s)':'Renvoie-moi un code';if(s>0)setTimeout(tic,1000)};tic();
 rv.onclick=async()=>{rv.disabled=true;dis();try{await envoie();rb=Date.now();$('c').value='';dis('C’est reparti. Prends bien le dernier code reçu.')}catch(e){dis(quoi(e))}tic()};$('ch').onclick=porte;
 let en=false;const va=async()=>{const c=$('c').value.replace(/\D/g,''),b=$('f').querySelector('.b');if(c.length<6)return $('c').focus();if(en)return;en=true;b.disabled=true;dis();
  try{const j=await req('/auth/v1/verify',{m:'POST',b:{type:'email',email:qui.m,token:c}});garde(j);chezElle(j.user.id);await entre(true)}
  catch(e){en=false;if(!$('er'))return coince(e);dis(e.s===400||e.s===401||e.s===403||e.s===422?TX.faux:quoi(e));b.disabled=false;$('c').select()}};
 $('f').onsubmit=e=>{e.preventDefault();va()};$('c').oninput=()=>{if($('c').value.replace(/\D/g,'').length===6)va()}}
function accord(){return new Promise(ok=>{ecran(`<h1 class="q">Si tu changes de téléphone, tu veux retrouver ce que tu as écrit&nbsp;?</h1><button class="b n" data-g="oui">Oui, enregistre-le en ligne</button><button class="b n" data-g="non">Non, je vis dangereusement</button><div class="e" id="er" role="alert"></div><p class="s">Si tu dis non et que tu perds ton téléphone, tu perds tout ce que tu as écrit. Ta foi et ta santé ne sont jamais enregistrées en ligne.</p>`);
 $('m').querySelectorAll('[data-g]').forEach(b=>b.onclick=async()=>{const t=$('m').querySelectorAll('.b');t.forEach(x=>x.disabled=true);dis();try{await fiche({garde:b.dataset.g,garde_le:new Date().toISOString()});ok()}catch(e){dis(quoi(e));t.forEach(x=>x.disabled=false)}})})}
const rienDuTout=()=>{ecran(`<h1 class="q">Je ne trouve aucun achat avec cet e-mail.</h1><p>Tu en as peut-être utilisé un autre. On en a toutes trois.</p><p class="s">Tu es connectée avec ${ech(ses().m)}</p><button class="b" id="au">Essayer un autre e-mail</button><a class="b n" href="/">Voir le planner</a>`);$('au').onclick=()=>{qui.m='';sors()}};
const coince=e=>{if(e.s===401)return porte();ecran(`<h1 class="q">${ech(e.s===0?TX.reseau:TX.panne)}</h1><button class="b" id="re">Réessayer</button>`);$('re').onclick=()=>location.reload()};
const attends=()=>{$('m').innerHTML='<div class="w" role="status" aria-label="Ouverture"></div>'};
function sors(){const s=ses();if(s&&s.ex>Date.now())req('/auth/v1/logout?scope=local',{m:'POST',k:1},s.at).catch(()=>{});range();ote('nb-s');if(ouvert)location.reload();else porte()}

/* ---------- le planner : fichier chiffré, la clé n'est donnée qu'à celles qui ont payé ---------- */
const boite=()=>window.caches?caches.open('nb-planner'):Promise.reject();
const cache=async()=>{try{const r=await(await boite()).match('/planner/ouvert');return r?await r.text():null}catch(e){return null}},jette=async()=>{try{await caches.delete('nb-planner')}catch(e){}};
async function frais(){const k=await api('/rest/v1/cles?select=cle&id=eq.planner');if(!k||!k.length)throw new Err(402);
 let r;try{r=await fetch('p.bin',{cache:'no-cache'})}catch(e){throw new Err(0)}if(!r.ok)throw new Err(r.status);const d=new Uint8Array(await r.arrayBuffer()),c=Uint8Array.from(atob(k[0].cle),x=>x.charCodeAt(0));
 const key=await crypto.subtle.importKey('raw',c,'AES-GCM',false,['decrypt']),h=new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:d.slice(0,12)},key,d.slice(12)));
 try{await(await boite()).put('/planner/ouvert',new Response(h,{headers:{'Content-Type':'text/html;charset=utf-8'}}))}catch(e){}return h}
async function entre(nouveau){attends();const s=ses();chezElle(s.u);let h=nouveau?null:await cache();
 if(h)frais().catch(async e=>{if(e.s===402){await jette();location.reload()}});
 else{try{h=await frais()}catch(e){if(e.s===402)return rienDuTout();throw e}}
 if(!ses().d.garde)await accord();attends();
 await synchro(true,nouveau?12000:4000);
 const z=lis(K);if(!z||!z.name)ecris(K,{...(z||{}),name:(qui.n||ses().d.name||'').replace(/’/g,"'")});
 ouvre(h)}
function ouvre(h){ouvert=true;Storage.prototype.setItem=function(k,v){const r=poser.call(this,k,v);if(this===LS&&k===K)bientot();return r};
 document.open();document.write(h);document.close();branche()}
function branche(){let vu=Date.now();
 document.addEventListener('visibilitychange',async()=>{if(document.hidden){vu=Date.now();if(tm){clearTimeout(tm);tm=null;synchro()}return}
  if(Date.now()-vu<15000)return bientot();const f=document.activeElement,pris=()=>document.querySelector('dialog[open]')||(document.activeElement&&document.activeElement!==f&&document.activeElement.matches('input,textarea'));
  if(await synchro(!pris())){if(!pris())location.reload()}});
 addEventListener('online',bientot);addEventListener('pageshow',e=>{if(e.persisted)bientot()});
 const dc=()=>$('dc'),pose=()=>{const d=dc();if(d&&!d._nb){d._nb=1;new MutationObserver(()=>compte(d)).observe(d,{childList:true})}};pose();addEventListener('DOMContentLoaded',pose);setTimeout(()=>{pose();bientot()},800)}
/* « Mon compte », ajouté sous les réglages de couleurs */
function compte(d){if(!d.querySelector('[data-mo]')||d.querySelector('#nbc'))return;const s=ses();if(!s)return;const b=document.createElement('div');b.id='nbc';
 b.innerHTML=`<p class="lbl">Mon compte</p><p class="sub">${ech(s.m)}</p><p class="sub" style="margin-top:10px">J’enregistre ce que tu écris en ligne&nbsp;?</p><div class="sg"><button type="button" data-nb="oui" class="${oui()?'on':''}" aria-pressed="${oui()}">Oui</button><button type="button" data-nb="non" class="${oui()?'':'on'}" aria-pressed="${!oui()}">Non</button></div><button type="button" class="btn o" data-nb="sors" style="margin-top:16px">Me déconnecter</button>`;
 d.append(b);b.onclick=async e=>{const t=e.target.closest('[data-nb]');if(!t)return;e.stopPropagation();const v=t.dataset.nb;
  if(v==='sors'){t.disabled=true;if(tm){clearTimeout(tm);tm=null;await synchro()}return sors()}
  if((v==='oui')===oui())return;try{await fiche({garde:v,garde_le:new Date().toISOString()});if(v==='non'){await efface();ote('nb-b');bulle('C’est effacé en ligne. Tes notes sont seulement dans ton téléphone.')}else{await synchro();bulle('C’est enregistré. Tu peux perdre ton téléphone.')}}catch(x){bulle(quoi(x))}
  b.remove();compte(d)}}
function bulle(t,a,fn){const e=document.createElement('div');e.setAttribute('role','status');e.style.cssText='position:fixed;left:14px;right:14px;top:calc(12px + env(safe-area-inset-top));margin:auto;max-width:460px;z-index:99;background:#171717;color:#f8f1e4;border:2px solid #f8f1e4;border-radius:16px;padding:13px 16px;font:700 15px/1.35 Inter,sans-serif';e.textContent=t;
 if(a){const b=document.createElement('button');b.textContent=a;b.style.cssText='display:block;margin-top:6px;min-height:40px;font:800 15px Inter,sans-serif;color:#ff6a6e;text-decoration:underline;background:none;border:0;padding:0';b.onclick=fn;e.append(b)}
 const g=document.querySelector('dialog[open]');(g||document.body).append(e);setTimeout(()=>e.remove(),a?15000:5000)}

(async()=>{if(!ses())return porte();try{await entre(false)}catch(e){coince(e)}})();
})();
