/* SichoSana — PWA locale, écrans adaptés iPhone/iPad/ordinateur.
   Conserver la charte graphique dans styles.css et l'identité Vivienne ResurGo. */
'use strict';
import * as Accounts from './auth.js';
const $ = (s) => document.querySelector(s);
const APP_VERSION='2.3.2', UI_BUILD='20261219-r12';
let serverVersion=null, serverBuild=null, versionChecked=false;
function versionPanel(){return '<section class="card version-panel"><h2>À propos de SichoSana</h2><p id="ui-version">Application : '+APP_VERSION+' · '+UI_BUILD+'</p><p id="server-version">Serveur : '+escapeHTML((serverVersion?(serverVersion+(serverBuild?' · '+serverBuild:'')):(versionChecked?'indisponible':'vérification…')))+'</p>'+(serverVersion&&(serverVersion!==APP_VERSION||(serverBuild&&serverBuild!==UI_BUILD))?'<p class="attention">Versions différentes. Actualise l’application avant de poursuivre.</p>':'')+'<button class="secondary" data-action="check-version">Vérifier la version</button></section>';}
async function checkVersion(){try{const r=await fetch('/api/health',{cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);const d=await r.json();serverVersion=typeof d.version==='string'?d.version:null;serverBuild=typeof d.build==='string'?d.build:null;}catch(_){serverVersion=null;}versionChecked=true;if(!session&&(page==='profile'||page==='admin')&&Accounts.loggedIn()&&!Accounts.mustChangePassword())render();}
for(const event of ['gesturestart','gesturechange','gestureend'])document.addEventListener(event,e=>e.preventDefault(),{passive:false});
document.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault();},{passive:false});
const escapeHTML = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2));
const formatTime = (n) => { const s = Math.max(0, Math.ceil(n)); return Math.floor(s/60).toString().padStart(2,'0')+':'+(s%60).toString().padStart(2,'0'); };
const todayKey = () => { const d = new Date(); return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'); };
const logo = '<img class="lotus-mark" src="/icon.svg" alt="" width="40" height="40">';
const nav = [{id:'home',text:'Accueil',glyph:'home'},{id:'yoga',text:'Yoga',glyph:'lotus'},{id:'meditate',text:'Méditer',glyph:'sun'},{id:'astro',text:'Astro',glyph:'moon'},{id:'profile',text:'Profil',glyph:'user'}];
const iconPaths={
 home:'<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-7h6v7"/>',
 lotus:'<path d="M12 20C7.5 17 6 11 12 4c6 7 4.5 13 0 16z"/><path d="M11 20c-5 1-9-3-9-9 4 0 8 2 9 9zm2 0c5 1 9-3 9-9-4 0-8 2-9 9z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.5 1.5m11.2 11.2 1.5 1.5m0-14.2-1.5 1.5M6.4 17.6l-1.5 1.5"/>',
 moon:'<path d="M20.3 15.7A9 9 0 0 1 8.3 3.7 9 9 0 1 0 20.3 15.7z"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 3.6-8 8-8s8 3 8 8"/>',
 settings:'<circle cx="12" cy="12" r="3.5"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2.3 2.3m9.4 9.4L19 19m0-14-2.3 2.3m-9.4 9.4L5 19"/>',
 bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9z"/><path d="M10 21h4"/>'
};
function uiIcon(key){return '<svg aria-hidden="true" viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+(iconPaths[key]||iconPaths.lotus)+'</svg>';}
const signs = ['Bélier','Taureau','Gémeaux','Cancer','Lion','Vierge','Balance','Scorpion','Sagittaire','Capricorne','Verseau','Poissons'];
let advancedArt={files:{}}, variantArt={easy:{},files:{},alternatives:{}}, transitions={routes:{}}, reflections={reflections:[]}, poseMedia={photos:[]}, poseGuidance={poses:{}}, originalArt={files:[]}, originalBundleReady=false, donationUrl=null, salutations={routines:[],extraPoses:[]}, astrologyLive=null, astroPeriod='daily', yogaTab='seances';
const defaultProfile = () => ({id:uid(),name:'Mon espace',theme:'linen',meditationStyle:'equilibree',practiceMode:'initiation',dailyGoal:'varie',dailyDuration:20,zodiac:'',favorites:[],history:[],masteredPoseStatus:{},poseVariantStatus:{},learningPoseStatus:{},createdAt:Date.now(),modifiedAt:Date.now()});
const initialState = () => { const p=defaultProfile(); return {schemaVersion:1,profiles:[p],activeProfileId:p.id,revision:0}; };
let db, state, yoga={poses:[],routines:[]}, meditations={sessions:[]}, programs={programs:[]}, page='home', routineFilter='Tous', poseFilter='Essentielles', meditationFilter='Toutes', modal='', session=null, timer=null, audio=null, manifest=null, voiceStatus='', syncBusy=false, conflict=null, syncTimer=null, syncStatus='';
function openDB(){
 return new Promise((resolve,reject)=>{
   const request=indexedDB.open('sichosana-v1',1);
   request.onupgradeneeded=()=>{const d=request.result;if(!d.objectStoreNames.contains('state'))d.createObjectStore('state');};
   request.onerror=()=>reject(request.error);request.onsuccess=()=>resolve(request.result);
 });
}
function dbRead(key){return new Promise((resolve,reject)=>{const t=db.transaction('state','readonly').objectStore('state').get(key);t.onsuccess=()=>resolve(t.result);t.onerror=()=>reject(t.error);});}
function dbWrite(key,value){return new Promise((resolve,reject)=>{const t=db.transaction('state','readwrite').objectStore('state').put(value,key);t.onsuccess=()=>resolve();t.onerror=()=>reject(t.error);});}
function profile(){return state.profiles.find(x=>x.id===state.activeProfileId)||state.profiles[0];}
async function save(auto=true){try{if(Accounts.user())await dbWrite('account:'+Accounts.user().id,state);if(auto)scheduleAutoSync();}catch(err){notice('Sauvegarde locale impossible : '+err.message);}}
function touch(){profile().modifiedAt=Date.now();save();}
function notice(text){const e=$('#toast');e.textContent=text;e.classList.add('show');clearTimeout(notice.timeout);notice.timeout=setTimeout(()=>e.classList.remove('show'),4000);}
function brand(){return '<div class="brand">'+logo+'<span>Sicho<span>Sana</span></span></div>';}
function navButton(item){return '<button type="button" class="nav-link" data-action="page" data-value="'+item.id+'" '+(page===item.id?'aria-current="page"':'')+'><span class="nav-glyph">'+uiIcon(item.glyph)+'</span><span>'+item.text+'</span></button>';}
function renderShell(){
 const all=Accounts.user()?.role==='admin'?[...nav,{id:'admin',text:'Admin',glyph:'settings'}]:nav;
 $('#sidebar').innerHTML=brand()+'<nav>'+all.map(navButton).join('')+'</nav><p class="sidebar-tag">Un moment pour soi,<br>à son rythme.</p>';
 $('#bottomnav').innerHTML=nav.map(navButton).join(''); // cinq onglets fixes, admin dans Profil
 $('#topbar').innerHTML='<div class="desktop-brand">'+brand()+'</div><div class="top-actions"><span class="connection-pill">'+(navigator.onLine?'● En ligne':'○ Hors ligne')+'</span><button class="icon-btn" type="button" data-action="notifications" aria-label="Notifications">'+uiIcon('bell')+'</button><button class="profile-chip" type="button" data-action="page" data-value="profile"><span class="dot"></span>'+escapeHTML(Accounts.user()?.pseudo||'')+'</button></div>';
}
function heading(kicker,title,subtitle){return '<div class="page-heading"><div><div class="eyebrow">'+kicker+'</div><h1>'+title+'</h1>'+(subtitle?'<p class="subtitle">'+subtitle+'</p>':'')+'</div></div>';}
function isMastered(poseId){
 return profile()?.masteredPoseStatus?.[poseId]?.mastered===true;
}
function prerequisites(r){
 if(!r?.requiresMastery)return [];
 return [...new Set(practiceMode()==='complete'?r.fullPrerequisites:r.easyPrerequisites)];
}
function remainingToMaster(r){
 return prerequisites(r).filter(id=>!isMastered(id));
}
function saluteCard(r){
 const required=prerequisites(r),missing=remainingToMaster(r),mastered=required.length-missing.length;
 const complete=!missing.length;
 return '<article class="card salutation-card">'+coverMarkup(r.id)+''+
 '<div class="eyebrow">Enchaînement guidé · '+escapeHTML(r.sanskrit)+'</div><h3>'+escapeHTML(r.name)+'</h3>'+
 '<p>'+escapeHTML(r.subtitle)+'</p><div class="progress-track"><span style="width:'+Math.round(100*mastered/required.length)+'%"></span></div>'+
 '<p class="muted">'+mastered+' / '+required.length+' postures déclarées maîtrisées'+(complete?' · Prêt à pratiquer':' · Encore à apprendre')+'</p>'+
 (complete?'<button class="primary" data-action="start-yoga" data-value="'+escapeHTML(r.id)+'">Commencer l’enchaînement</button>':
 '<div class="salutation-prerequisites" aria-label="Postures à apprendre">'+missing.map(id=>{
 const pose=yoga.poses.find(p=>p.id===id);
 return '<button class="salutation-prerequisite" data-action="pose" data-value="'+escapeHTML(id)+'">'+escapeHTML(pose?.nom||id)+'</button>';
 }).join('')+'</div>')+
 '<p class="salutation-note">Accessible après auto-évaluation des postures. '+escapeHTML(r.note||(r.id==='salutation-soleil'?'La variante douce remplace le chien tête en haut par le cobra.':'La séquence se pratique lentement, des deux côtés.'))+'</p></article>';
}
function salutationSection(){
 return '<section class="salutations-section"><div class="section-heading"><h2>Enchaînements guidés</h2></div>'+
 '<p class="muted">Le soleil dynamise, la lune invite à ralentir. Découvre chaque posture individuellement puis confirme quand elle devient confortable.</p>'+
 '<div class="cards salutations-grid">'+[...salutations.routines,...(yoga.sequences||[])].map(saluteCard).join('')+'</div></section>';
}
function compatibleImage(src,alt='',classes='',attributes=''){
 const match=src.match(/^\/media\/(original|variants|experience|advanced)\/([a-z0-9_-]+)\.(?:png|webp)$/);
 const standard=match?'/media/compat/'+match[1]+'/'+match[2]+'.jpg':src;
 return '<img class="'+escapeHTML(classes)+'" src="'+escapeHTML(src)+'" alt="'+escapeHTML(alt)+'"'+(match?' data-fallback="'+escapeHTML(standard)+'"':'')+' data-compatible-image="1" '+attributes+'>';
}
function coverMarkup(id,kind='yoga'){
 if(kind==='med')id=meditations.sessions.find(m=>m.id===id)?.coverTheme||id;
 if(kind==='yoga'){
  const r=findRoutine(id);
  const cover={'salutation-soleil':'urdhva-hastasana','salutation-lune':'utkata-konasana','equilibre':'utthita-tadasana','vinyasa-fluide':'virabhadrasana2','hatha-doux':'balasana','soir-calme':'baddha-konasana','eveil-doux':'anjaneyasana','detente':'savasana'};
  return '<div class="routine-visual session-cover">'+posePicture(r?.coverPose||cover[id]||r?.poseIds?.[0]||'tadasana','large')+'</div>';
 }
 return '<div class="routine-visual session-cover">'+compatibleImage('/media/experience/'+kind+'-'+id+'.webp')+'</div>';
}
function kidsDuration(r){
 return r.steps.reduce((total,id,i)=>total+r.seconds[i]+(poseGuidance.kidsBridges?.[r.steps[i-1]+'>'+id]?30:meditations.kids.transitionSeconds),0);
}
function kidsSection(){
 const k=meditations.kids;if(!k)return '';
 return '<section class="kids-section"><div class="section-heading"><h2>Yoga des petits · dès 2 ans</h2></div><p class="muted">De petites aventures à faire avec un adulte. Aucun geste forcé : l’enfant peut bouger librement ou s’arrêter à tout moment.</p><div class="cards">'+k.series.map(r=>'<article class="card routine-card kids-card"><div class="routine-visual kids-cover">'+compatibleImage('/media/experience/kid-'+r.cover+'.webp')+'</div><div class="routine-body"><div class="eyebrow">En famille · dès 2 ans</div><h3>'+escapeHTML(r.name)+'</h3><p>'+escapeHTML(r.description)+'</p><div class="meta"><span>Environ '+Math.round((kidsDuration(r))/60)+' min</span><span>6 jeux · 30 s par posture</span></div><button class="primary" data-action="start-kids" data-value="'+escapeHTML(r.id)+'">Jouer ensemble</button></div></article>').join('')+'</div></section>';
}
function routineCard(r){
 if(r.requiresMastery)return saluteCard(r);
 const fav=profile().favorites.includes(r.id);
 return '<article class="card routine-card">'+coverMarkup(r.id)+'<div class="routine-body"><div class="eyebrow">'+escapeHTML(r.family)+'</div><h3>'+escapeHTML(r.name)+'</h3><p>'+escapeHTML(r.subtitle)+'</p><div class="meta"><span>'+ (r.durationSeconds?Math.floor(r.durationSeconds/60)+' min '+(r.durationSeconds%60?String(r.durationSeconds%60)+' s':''):r.duration+' min')+'</span><span>'+escapeHTML(r.level)+'</span><span>'+r.poseIds.length+' postures</span></div><div class="routine-footer"><button class="primary" type="button" data-action="start-yoga" data-value="'+escapeHTML(r.id)+'">Commencer</button><button class="small-btn" type="button" data-action="favorite" data-value="'+escapeHTML(r.id)+'" aria-label="'+(fav?'Retirer des favoris':'Ajouter aux favoris')+'">'+(fav?'♥':'♡')+'</button></div></div></article>';
}
function weeklyStats(){
 const now=new Date();const start=new Date(now);start.setDate(now.getDate()-((now.getDay()+6)%7));start.setHours(0,0,0,0);
 const dates=Array.from({length:7},(_,i)=>{const d=new Date(start);d.setDate(start.getDate()+i);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');});
 const done=new Set(profile().history.map(h=>h.date));
 return '<div class="week-dots" aria-label="Pratique cette semaine">'+dates.map((d,i)=>'<span class="'+(done.has(d)?'done':'')+'" title="'+d+'">'+['L','M','M','J','V','S','D'][i]+'</span>').join('')+'</div>';
}
function dailyReflection(){
 const p=profile(),list=reflections.reflections||[];
 if(!list.length)return 'La réflexion du jour est momentanément indisponible.';
 // Permutation déterministe par profil : stable sur tous ses appareils, sans répétition sur 400 jours.
 const hash=s=>Array.from(s).reduce((v,c)=>(Math.imul(v,33)+c.charCodeAt(0))>>>0,5381);
 const order=list.map((_,i)=>i);let seed=hash(p.id+':'+(Accounts.user()?.id||'')+':reflection-v3');
 for(let i=order.length-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=seed%(i+1);[order[i],order[j]]=[order[j],order[i]];}
 const [y,m,d]=todayKey().split('-').map(Number),day=Math.floor(Date.UTC(y,m-1,d)/86400000);
 return list[order[((day%order.length)+order.length)%order.length]];
}
const astroCacheKey=(sign,period)=>'astro-v231-full:'+sign+':'+period;
function astroPeriodKey(period,d=new Date()){
 const key=x=>[x.getFullYear(),String(x.getMonth()+1).padStart(2,'0'),String(x.getDate()).padStart(2,'0')].join('-');
 if(period==='monthly')return key(d).slice(0,7);
 if(period==='weekly'){const x=new Date(d);x.setDate(x.getDate()-((x.getDay()+6)%7));return key(x);}
 return key(d);
}
function localAstro(){
 const sign=profile().zodiac,period=page==='home'?'daily':astroPeriod;
 if(!sign)return {text:'Choisis ton signe pour découvrir ton horoscope.',sign:'Non configuré',available:false};
 let cached=null;try{cached=JSON.parse(localStorage.getItem(astroCacheKey(sign,period))||'null');}catch(_){}
 const item=astrologyLive?.sign===sign&&astrologyLive?.period===period?astrologyLive:null;
 const valid=x=>x?.full===true&&x?.available&&x.sign===sign&&x.period===period&&x.periodKey===astroPeriodKey(period);
 if(valid(item))return item;
 if(valid(cached))return {...cached,cached:true};
 if(cached?.full===true&&cached?.available)return {...cached,cached:true,stale:true};
 return {text:item?.text||'Horoscope momentanément indisponible. Réessaie avec une connexion.',sign,period,available:false,reason:item?.reason};
}
async function refreshAstrology(){
 const sign=profile()?.zodiac,period=page==='home'?'daily':astroPeriod;
 if(!sign||!navigator.onLine)return;
 try{
  const result=await Accounts.api('content/horoscope?sign='+encodeURIComponent(sign)+'&period='+period);
  if(result.available&&result.sign===sign&&result.period===period){try{localStorage.setItem(astroCacheKey(sign,period),JSON.stringify(result));}catch(_){}}
  if(result.sign===profile()?.zodiac&&result.period===(page==='home'?'daily':astroPeriod)){astrologyLive=result;if(!session&&(page==='astro'||page==='home'))render();}
 }catch(e){astrologyLive={sign,period,text:'Source momentanément indisponible.',available:false};if(!session&&(page==='astro'||page==='home'))render();}
}
function activeProgram(){return programs.programs.find(x=>x.id===profile().selectedProgram)||programs.programs[0];}
function progressProgram(program){
 const counts=new Map();
 for(const h of profile().history){
  if(!h.completed)continue;
  const key=h.type+':'+h.ref;counts.set(key,(counts.get(key)||0)+1);
 }
 let done=0;
 for(const s of program.steps){
  const key=s.type+':'+s.ref,count=counts.get(key)||0;
  if(!count)break;
  counts.set(key,count-1);done++;
 }
 return done;
}
function programSidebar(){
 const p=activeProgram();if(!p)return '';
 const done=progressProgram(p),next=p.steps[Math.min(done,p.steps.length-1)],end=done>=p.steps.length;
 return '<div class="card program-panel"><div class="eyebrow">Mon parcours</div><h3>'+escapeHTML(p.name)+'</h3><div class="progress-track"><span style="width:'+Math.round(done/p.steps.length*100)+'%"></span></div><p>'+done+' / '+p.steps.length+' étapes terminées</p><p class="muted">'+escapeHTML(end?'Parcours terminé. Tu peux choisir un autre programme.':next.label)+'</p>'+(end?'<button class="secondary" data-action="page" data-value="yoga">Découvrir les programmes</button>':'<button class="primary" data-action="'+(next.type==='yoga'?'start-yoga':'start-med')+'" data-value="'+escapeHTML(next.ref)+'">Continuer mon parcours</button>')+'</div>';
}
function programsSection(){
 return '<div class="section-heading"><h2>Parcours & programmes</h2></div><div class="cards program-cards">'+programs.programs.map(p=>{
  const done=progressProgram(p),selected=activeProgram()?.id===p.id;
  return '<article class="card"><span class="eyebrow">'+escapeHTML(p.level)+' · '+p.steps.length+' étapes</span><h3>'+escapeHTML(p.name)+'</h3><p class="muted">'+escapeHTML(p.subtitle)+'</p><div class="progress-track"><span style="width:'+Math.round(done/p.steps.length*100)+'%"></span></div><p>'+done+' / '+p.steps.length+' terminées</p><button class="'+(selected?'secondary':'primary')+'" data-action="select-program" data-value="'+escapeHTML(p.id)+'">'+(selected?'Parcours actuel':'Choisir ce parcours')+'</button><ol class="program-steps">'+p.steps.map((step,i)=>'<li class="'+(i<done?'done':'')+'">'+escapeHTML(step.label)+'</li>').join('')+'</ol></article>';
 }).join('')+'</div>';
}
function practiceMode(){
 return ['initiation','douce','complete'].includes(profile().practiceMode)?profile().practiceMode:'initiation';
}
function dailyRoutine(){
 const p=profile(),day=todayKey();
 // Les salutations guidées exigent des prérequis déclarés maîtrisés.
 // Ne jamais les proposer comme « séance du jour » automatique.
 const normalRoutines=yoga.routines.filter(r=>!r.requiresMastery);
 const saved=normalRoutines.find(r=>r.id===p.dailyChoice?.id);
 if(p.dailyChoice?.date===day&&saved)return saved;
 const eligible=normalRoutines.filter(r=>practiceMode()==='complete'||r.level!=='Intermédiaire');
 const options=eligible.length?eligible:normalRoutines;
 const recent=p.history.slice(-3).map(h=>h.ref);
 const hour=new Date().getHours();
 const hash=s=>s.split('').reduce((x,ch)=>(x*31+ch.charCodeAt(0))>>>0,7);
 const goal=p.dailyGoal||'varie',target=Number(p.dailyDuration)||20;
 const candidates=options.map(r=>({
   r,
   score:(hash(day+p.id+r.id)%17)/10
    +(recent.includes(r.id)?-9:0)
    +(hour<11&&r.id==='eveil-doux'?2:0)
    +(hour>=19&&r.id==='soir-calme'?2:0)
    +(p.favorites.includes(r.id)?.9:0)
    -Math.abs(r.duration-target)/5
    +(goal==='detente'&&['soir-calme','detente','hatha-doux'].includes(r.id)?2.3:0)
    +(goal==='energie'&&['eveil-doux','vinyasa-fluide'].includes(r.id)?2.3:0)
    +(goal==='equilibre'&&['equilibre','hatha-doux'].includes(r.id)?2.3:0)
 }));
 const chosen=candidates.sort((a,b)=>b.score-a.score)[0]?.r||normalRoutines[0];
 p.dailyChoice={date:day,id:chosen.id};
 save();
 return chosen;
}
function home(){
 const r=dailyRoutine(),astro=localAstro(),reflection=dailyReflection(),n=profile().history.filter(x=>x.date===todayKey()).length;
 return heading('Bienvenue','Un moment pour soi','Du mouvement, de la douceur et un peu de temps pour toi.')+
 '<div class="home-desktop-layout"><div class="home-main"><section class="hero"><div class="hero-content"><span class="pill">Séance du jour</span><h2>'+escapeHTML(r.name)+'</h2><p>'+escapeHTML(r.subtitle)+'</p><div class="meta"><span>'+ (r.durationSeconds?Math.floor(r.durationSeconds/60)+' min '+(r.durationSeconds%60?String(r.durationSeconds%60)+' s':''):r.duration+' min')+'</span><span>'+escapeHTML(r.level)+'</span></div><button class="primary" type="button" data-action="start-yoga" data-value="'+r.id+'">▷ Commencer ma séance</button></div><div class="hero-art" aria-hidden="true">'+logo+'</div></section>'+
 '<div class="wellness-row"><article class="tile"><div class="tile-icon">☼</div><h3>Méditation guidée</h3><p>Une parenthèse calme, avec un niveau de guidage qui respecte ton rythme.</p><button class="text-link" data-action="page" data-value="meditate">Découvrir les séances ›</button></article><article class="tile"><div class="tile-icon">☾</div><h3>Astro du jour</h3><p>'+escapeHTML((astro.stale?'Dernière lecture ('+astro.periodKey+') : ':'')+(astro.preview||astro.text))+'</p><button class="text-link" data-action="page" data-value="astro">Mon inspiration ›</button></article></div>'+
 '<div class="section-heading"><h2>Explorer le yoga</h2><button class="text-link" data-action="page" data-value="yoga">Toutes les séances ›</button></div><div class="cards">'+yoga.routines.slice(1,4).map(routineCard).join('')+'</div></div>'+
 '<aside class="home-aside">'+programSidebar()+'<div class="card"><div class="eyebrow">Rituel de la semaine</div><h3>7 jours de présence</h3><p class="muted">La régularité se construit sans pression.</p>'+weeklyStats()+'<p class="muted">'+n+' séance'+(n>1?'s':'')+' terminée'+(n>1?'s':'')+' aujourd’hui.</p></div>'+
 '<div class="card reflection-card"><div class="eyebrow">Réflexion du jour</div><p class="daily-reflection">'+escapeHTML(reflection)+'</p></div><div class="card"><div class="eyebrow">Ta progression</div>'+smallStats()+'<button class="text-link" data-action="page" data-value="profile">Voir mon suivi ›</button></div></aside></div>';
}
function pills(opts,active,action){return '<div class="filter-bar">'+opts.map(x=>'<button class="filter" type="button" data-action="'+action+'" data-value="'+escapeHTML(x)+'" aria-pressed="'+(x===active)+'">'+escapeHTML(x)+'</button>').join('')+'</div>';}
function yogaApiImage(id){
 const guidance=poseGuidance.poses?.[id];
 const ref=id.startsWith('yoga-api-')?id:guidance?.apiPose;
 const pose=yoga.poses.find(x=>x.id===ref);
 if(!ref||!pose?.imageSource)return null;
 return {src:'/media/yoga-api/'+ref+'.png',source:pose.imageSource};
}
function posePicture(id,kind='thumb',variant='full'){
 const v=variant==='easy'?variantArt.easy?.[id]:null;
 if(id==='svarga-dvijasana'&&variant==='easy')return posePicture('vrksasana',kind,'easy');
 if(yoga.poses.find(p=>p.id===id)?.advanced){const asset=id+(['easy','assisted'].includes(variant)?'-easy':'');if(advancedArt.files?.[asset])return compatibleImage('/media/advanced/'+asset+'.png',yoga.poses.find(p=>p.id===id)?.nom||id,'pose-photo '+kind,'data-pose-image="'+escapeHTML(id)+'"');return '<span class="pose-missing">Illustration exacte à compléter</span>';}
 if(v)return variantPicture(v,kind,yoga.poses.find(p=>p.id===id)?.nom||id);

 if(!originalArt.files?.includes(id))return '<span class="pose-missing">Illustration exacte à compléter</span>';
 const src='/media/original/'+encodeURIComponent(originalArt.aliases?.[id]||id)+'.png';
 return compatibleImage(src,'Posture '+(yoga.poses.find(p=>p.id===id)?.nom||id),'pose-photo '+kind,'data-pose-image="'+escapeHTML(id)+'"');
}
function variantPicture(id,kind,label){
 if(!variantArt.files?.[id])return '<span class="pose-missing">Illustration de variante indisponible</span>';
 return compatibleImage('/media/variants/'+id+'.png',label+' · adaptation','pose-photo '+kind,'data-variant-image="'+escapeHTML(id)+'"');
}
function workshopSection(){
 const list=poseGuidance.workshops||[];
 if(!list.length)return '';
 return '<section><div class="section-heading"><h2>Apprendre par étapes</h2></div>'+
 '<p class="muted">Ateliers adultes · Répète chaque préparation jusqu’à pouvoir respirer sans effort et revenir sans élan. Fais une pause ou arrête en cas de douleur ou de vertige. En cas de glaucome, d’hypertension non contrôlée ou de problème cervical, demande un avis médical avant une inversion. Pour monter sur la tête, travaille uniquement avec un professeur qualifié en présentiel.</p>'+
 '<div class="cards">'+list.map(w=>'<article class="card routine-card"><div class="routine-visual session-cover">'+posePicture(w.cover.replace('*',''),'large',w.cover.endsWith('*')?'easy':'full')+'</div><div class="routine-body"><div class="eyebrow">4 min · 6 étapes</div><h3>'+escapeHTML(w.name)+'</h3><p>'+escapeHTML(w.summary)+'</p><button class="primary" data-action="workshop" data-value="'+escapeHTML(w.id)+'">Commencer l’atelier</button></div></article>').join('')+'</div></section>';
}
function startWorkshop(id){
 const w=poseGuidance.workshops?.find(x=>x.id===id);
 if(!w||session)return;
 closeModal();
 session={id,type:'learning',workshop:true,name:w.name,steps:w.steps,duration:w.steps.reduce((n,x)=>n+x.weight,0),elapsed:0,running:true,last:Date.now(),spoken:-1};
 voiceStatus='';keepAwake();page='yoga';render();announceStep();clearInterval(timer);timer=setInterval(tick,300);
}
function yogaPage(){
 const routines=yoga.routines.filter(r=>!r.requiresMastery&&(routineFilter==='Tous'||r.family===routineFilter||(routineFilter==='Favoris'&&profile().favorites.includes(r.id))));
 const poses=yoga.poses.filter(p=>poseFilter==='Tous'||(poseFilter==='Essentielles'&&!p.advanced&&!p.id.startsWith('yoga-api-'))||(poseFilter==='Progression avancée'&&p.advanced)||(poseFilter==='Catalogue API'&&p.id.startsWith('yoga-api-'))||p.niveau===poseFilter);
 return heading('Pratiquer','Yoga','Une séance à ton rythme et une bibliothèque pour découvrir chaque posture.')+
 '<div class="card yoga-mode-panel"><div><div class="eyebrow">Pratique adaptée</div><h3>Comment souhaites-tu pratiquer ?</h3><p class="muted">Une seule version par posture. Le mode adaptatif tient compte des postures maîtrisées et des adaptations mémorisées.</p></div><div class="segment yoga-practice-modes sliding-segment" role="group" aria-label="Mode de pratique" style="--count:3;--index:'+['initiation','douce','complete'].indexOf(practiceMode())+'">'+[['initiation','Adaptatif'],['douce','Version douce'],['complete','Normal']].map(([id,label])=>'<button type="button" data-action="practice-mode" data-value="'+id+'" aria-pressed="'+(practiceMode()===id)+'">'+label+'</button>').join('')+'</div></div>'+
 '<div class="yoga-tabs sliding-segment" role="tablist" aria-label="Explorer le yoga" style="--count:3;--index:'+['seances','postures','enfants'].indexOf(yogaTab)+'">'+
 '<button type="button" role="tab" aria-selected="'+(yogaTab==='seances')+'" data-action="yoga-tab" data-value="seances">Mes séances</button>'+
 '<button type="button" role="tab" aria-selected="'+(yogaTab==='postures')+'" data-action="yoga-tab" data-value="postures">Postures <small>'+yoga.poses.length+'</small></button><button type="button" role="tab" aria-selected="'+(yogaTab==='enfants')+'" data-action="yoga-tab" data-value="enfants">Enfants</button></div>'+
 (yogaTab==='seances'?
 '<div class="section-heading"><h2>Les enchaînements</h2></div>'+pills(['Tous','Hatha','Vinyasa','Favoris'],routineFilter,'routine-filter')+
 '<div class="cards">'+(routines.length?routines.map(routineCard).join(''):'<p class="empty">Aucune séance pour ce filtre.</p>')+'</div>'+(routineFilter==='Tous'?workshopSection():'')+salutationSection()+programsSection():yogaTab==='enfants'?kidsSection():
 '<div class="section-heading"><h2>Découvrir les postures</h2><span class="muted">'+poses.length+' postures</span></div>'+
 '<p class="muted">La bibliothèque propose 13 fiches essentielles initiales, 12 postures supplémentaires pour les salutations, 48 fiches Yoga API et un parcours avancé. Déclare chaque posture maîtrisée depuis sa fiche avant de débloquer les salutations. Les illustrations inexactes sont exclues. Crédits dans Profil.</p>'+
 pills(['Essentielles','Progression avancée','Catalogue API','Tous','Débutant','Intermédiaire','Avancé'],poseFilter,'pose-filter')+
 '<div class="pose-list">'+poses.map(p=>'<button class="pose-item" type="button" data-action="pose" data-value="'+escapeHTML(p.id)+'">'+posePicture(p.id,'thumb')+'<span><strong>'+escapeHTML(p.nom)+'</strong><small>'+escapeHTML(p.sanskrit)+' · '+escapeHTML(p.focus)+'</small></span></button>').join('')+'</div>'+
 '<p class="library-info">La bibliothèque fonctionne sans réseau après une première ouverture. Les postures doivent rester confortables et adaptées à chacun.</p>');
}
function medCard(m){return '<article class="card routine-card meditation-card">'+coverMarkup(m.id,'med')+'<div class="routine-body"><div class="eyebrow">'+escapeHTML(m.category)+'</div><h3>'+escapeHTML(m.name)+'</h3><p>'+escapeHTML(m.description)+'</p><div class="meta"><span>'+m.minutes+' min</span><span>Voix guidée · FR</span></div><button class="primary" data-action="start-med" data-value="'+escapeHTML(m.id)+'">Méditer</button></div></article>';}
function meditationCollections(){
 const history=profile().history||[];
 return '<section class="meditation-collections"><div class="section-heading"><h2>Parcours thématiques</h2></div><div class="cards">'+(meditations.collections||[]).map(c=>{
 const done=c.sessions.filter(id=>history.some(h=>h.type==='meditate'&&h.ref===id&&h.completed)).length;
 return '<article class="card med-collection"><h3>'+escapeHTML(c.name)+'</h3><p class="muted">'+escapeHTML(c.description)+'</p><p class="muted">'+done+' / '+c.sessions.length+' séances terminées</p><div class="progress-track"><span style="width:'+Math.round(100*done/c.sessions.length)+'%"></span></div><div class="med-collection-list">'+c.sessions.map(id=>{const m=meditations.sessions.find(x=>x.id===id);return '<button class="secondary" data-action="start-med" data-value="'+escapeHTML(id)+'">'+escapeHTML(m.name)+' · '+m.minutes+' min</button>';}).join('')+'</div></article>';
 }).join('')+'</div></section>';
}
function meditationPage(){
 const opts=['Toutes',...new Set(meditations.sessions.map(m=>m.category))];
 const subset=meditations.sessions.filter(m=>meditationFilter==='Toutes'||m.category===meditationFilter);
 return heading('Ralentir','Méditation','Silence, présence et paroles à la juste mesure.')+
 '<div class="card meditation-intro"><div><div class="eyebrow">Un accompagnement à ton rythme</div><h3>Une voix apaisante, et des silences pour respirer</h3><p>Prends le temps d’écouter, de ressentir ou de savourer les pauses. L’accompagnement reste disponible sans réseau après téléchargement.</p></div><button class="secondary" data-action="cache-voice">Rendre les séances disponibles hors ligne</button><small id="voice-status">'+escapeHTML(voiceStatus)+'</small></div>'+
 '<div class="section-heading"><h2>Intensité du guidage</h2></div>'+
 '<div class="segment meditation-levels sliding-segment" role="group" aria-label="Intensité du guidage" style="--count:3;--index:'+['discrete','equilibree','enveloppante'].indexOf(profile().meditationStyle)+'">'+[['discrete','Discrète'],['equilibree','Équilibrée'],['enveloppante','Enveloppante']].map(([id,t])=>'<button data-action="med-level" data-value="'+id+'" aria-pressed="'+(profile().meditationStyle===id)+'">'+t+'</button>').join('')+'</div><p class="muted">Discrète : davantage de silence · Équilibrée : une présence régulière · Enveloppante : un guidage plus présent. Les pauses s’adaptent à chaque séance. Même voix que le yoga, plus lente.</p>'+
 meditationCollections()+'<div class="section-heading"><h2>Choisir un moment</h2></div>'+pills(opts,meditationFilter,'med-filter')+
 '<div class="cards">'+subset.map(medCard).join('')+'</div>';
}
function formatAstroDate(a){
 if(!a.periodKey)return 'Lecture indisponible';
 const date=new Date(a.periodKey+(a.period==='monthly'?'-01':'')+'T12:00:00');
 if(Number.isNaN(date.getTime()))return 'Date indisponible';
 if(a.period==='monthly')return new Intl.DateTimeFormat('fr-FR',{month:'long',year:'numeric'}).format(date);
 const fmt=new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'long',year:'numeric'});
 if(a.period==='weekly'){const end=new Date(date);end.setDate(end.getDate()+6);return 'Du '+fmt.format(date)+' au '+fmt.format(end);}
 return fmt.format(date);
}
function updateAstroCanonical(){
 let node=document.querySelector('link[data-astro-canonical]');
 const data=!session&&page==='astro'&&Accounts.loggedIn()&&!Accounts.mustChangePassword()?localAstro():null;
 if(!data?.full||!data.canonicalUrl){node?.remove();return;}
 try{const url=new URL(data.canonicalUrl);if(url.origin!=='https://sigastra.com'){node?.remove();return;}
 if(!node){node=document.createElement('link');node.rel='canonical';node.dataset.astroCanonical='1';document.head.append(node);}
 node.href=url.href;}catch(_){node?.remove();}
}
function astroPage(){
 const a=localAstro(),reflection=dailyReflection();
 const link=escapeHTML(a.sourceUrl||'https://sigastra.com/fr/horoscope-du-jour');
 return heading('Un regard sur les étoiles','Astrologie du jour','Une lecture culturelle et symbolique, sans prédiction scientifique.')+
 '<div class="astro-controls"><div class="field"><label for="astro-sign">Mon signe astrologique</label><select id="astro-sign"><option value="">Choisir un signe</option>'+signs.map(s=>'<option value="'+s+'" '+(profile().zodiac===s?'selected':'')+'>'+s+'</option>').join('')+'</select></div>'+
 '<div class="segment astro-periods sliding-segment" role="group" aria-label="Période" style="--count:3;--index:'+['daily','weekly','monthly'].indexOf(astroPeriod)+'">'+[['daily','Aujourd’hui'],['weekly','Cette semaine'],['monthly','Ce mois']].map(([id,name])=>'<button type="button" data-action="astro-period" data-value="'+id+'" aria-pressed="'+(astroPeriod===id)+'">'+name+'</button>').join('')+'</div></div>'+
 '<div class="astro-layout"><div class="card astrology-card"><div class="celestial-icon">☾</div><span class="pill">'+escapeHTML(a.sign)+' · '+escapeHTML(formatAstroDate(a))+'</span><h2>L’inspiration des astres</h2><div class="astro-quote">'+(a.stale?'<p class="muted">Dernière lecture enregistrée — non actualisée.</p>':'')+String(a.text||'').split(/\n\s*\n/).map(p=>'<p>'+escapeHTML(p)+'</p>').join('')+'</div>'+
 ''+(!a.available?'<button class="secondary" data-action="refresh-astro">Réessayer</button>':'')+'<p class="muted">À lire comme une invitation à réfléchir.</p><div class="astro-attribution"><span>Source : </span><a class="text-link astro-source-link" target="_blank" rel="noopener noreferrer" href="'+link+'">Sigastra</a><a class="text-link" href="'+(a.available?'/astro/lecture?sign='+encodeURIComponent(a.sign)+'&amp;period='+encodeURIComponent(a.period):'/astro-source.html')+'">Lecture publique</a></div></div>'+
 '<div class="stack"><div class="card reflection-card"><div class="eyebrow">Réflexion du jour</div><h3>Un instant pour toi</h3><p class="daily-reflection">'+escapeHTML(reflection)+'</p></div><div class="card"><h3>Petit rituel</h3><p>Observe ta respiration et choisis une intention simple.</p><button class="primary" data-action="start-med" data-value="respirer">Prendre 5 minutes</button></div></div></div>';
}
function smallStats(){
 const h=profile().history,total=h.reduce((n,e)=>n+(e.duration||0),0);
 return '<div class="stats"><div class="stat"><strong>'+h.length+'</strong><span>séances</span></div><div class="stat"><strong>'+total+'</strong><span>minutes</span></div><div class="stat"><strong>'+new Set(h.map(x=>x.date)).size+'</strong><span>jours actifs</span></div></div>';
}
// Les repères de prononciation restent sur cet appareil, séparés par profil.
function markKey(){return 'sichosana-voice-marks-'+profile().id;}
function voiceMarks(){
 try{
  const ids=JSON.parse(localStorage.getItem(markKey())||'[]');
  return Array.isArray(ids)?ids.filter(id=>typeof id==='string'&&/^[a-z0-9_-]+$/.test(id)):[];
 }catch{return [];}
}
function markButton(id){
 const marked=voiceMarks().includes(id);
 return '<button class="secondary voice-mark" type="button" aria-pressed="'+marked+'" data-action="mark-voice" data-value="'+escapeHTML(id)+'">'+(marked?'Marqué ✓':'Accent ?')+'</button>';
}
function reviewVoice(){
 const ids=voiceMarks();
 if(!ids.length)return '';
 return '<section class="card review-voice"><h2>Prononciations à revoir</h2><p class="muted">Sur cet appareil uniquement. Pour signaler un accent, copie la référence de la consigne.</p>'+
 ids.map(id=>'<div class="voice-item"><code>'+escapeHTML(id)+'</code><audio controls preload="none" src="/voice/vivienne-fr-v11/'+encodeURIComponent(id)+'.mp3?v=20261219-r11"></audio><button type="button" class="small-btn" data-action="mark-voice" data-value="'+escapeHTML(id)+'">Retirer</button></div>').join('')+'</section>';
}
function profilePage(){
 const p=profile();
 return heading('Mon espace','Profil & progression','Retrouve tes séances et tes habitudes automatiquement sur tes appareils.')+
 '<div class="profile-layout"><div class="stack">'+Accounts.profilePanel()+versionPanel()+reviewVoice()+
 '<section class="card"><div class="section-heading"><h2>Profils de pratique</h2><button class="small-btn" data-action="add-profile">+ Ajouter</button></div><div class="profile-options">'+state.profiles.map(x=>'<button class="profile-option '+(x.id===p.id?'active':'')+'" data-action="select-profile" data-value="'+escapeHTML(x.id)+'"><strong>'+escapeHTML(x.name)+'</strong><br><small>'+ (x.id===p.id?'Profil actuel':'Ouvrir ce profil')+'</small></button>').join('')+'</div><div class="field"><label for="profile-name">Nom du profil actuel</label><input id="profile-name" maxlength="50" value="'+escapeHTML(p.name)+'"></div><button class="secondary" data-action="save-name">Enregistrer le nom</button></section>'+
 '<section class="card"><h2>Mes préférences</h2><div class="field"><label>Univers graphique</label><div class="segment">'+[['linen','Lin & Sauge'],['horizon','Horizon & Sauge']].map(([id,name])=>'<button data-action="theme" data-value="'+id+'" aria-pressed="'+(p.theme===id)+'">'+name+'</button>').join('')+'</div></div><div class="field"><label for="daily-goal">Intention de la séance du jour</label><select id="daily-goal">'+[['varie','Variée'],['detente','Détente'],['energie','Énergie'],['equilibre','Équilibre']].map(([id,label])=>'<option value="'+id+'" '+((p.dailyGoal||'varie')===id?'selected':'')+'>'+label+'</option>').join('')+'</select></div><div class="field"><label for="daily-duration">Durée souhaitée</label><select id="daily-duration">'+[10,15,20,30].map(n=>'<option value="'+n+'" '+((Number(p.dailyDuration)||20)===n?'selected':'')+'>'+n+' minutes</option>').join('')+'</select></div><div class="field"><label for="zodiac">Signe astrologique (facultatif)</label><select id="zodiac"><option value="">Aucun</option>'+signs.map(s=>'<option value="'+s+'" '+(p.zodiac===s?'selected':'')+'>'+s+'</option>').join('')+'</select></div><p class="muted">Aucune date de naissance nécessaire.</p></section>'+
 '<section class="card"><h2>Bibliothèque de yoga</h2><p>Préparation, version douce, posture finale, respiration et précautions sont détaillées dans les fiches.</p><button type="button" class="secondary" data-action="page" data-value="yoga">Explorer les postures</button>'+(!originalBundleReady?'<details class="yoga-credits"><summary>Sources et crédits des illustrations de référence</summary><p>Yoga API : <a href="https://github.com/alexcumplido/yoga-api" target="_blank" rel="noopener noreferrer">projet d’origine</a>.</p><p><a href="https://www.flaticon.com/free-icons/easy" target="_blank" rel="noopener noreferrer">monkik — Flaticon</a> · <a href="https://www.flaticon.com/free-icons/yoga" target="_blank" rel="noopener noreferrer">Dara — Flaticon</a>. Les autres photos affichées conservent leurs mentions de licences Creative Commons.</p></details>':'')+'</section>'+
 '<section class="card"><h2>Soutenir SichoSana</h2><p>Un soutien facultatif pour faire vivre et enrichir la bibliothèque de yoga et de méditation.</p>'+
 (donationUrl?'<a class="primary donate-link" href="'+escapeHTML(donationUrl)+'" target="_blank" rel="noopener noreferrer">Faire un don sécurisé</a>':
 '<p class="muted">Le lien de don n’est pas encore configuré. Aucun paiement n’est lancé.</p>')+'</section>'+
 '<section class="card"><h2>Mes données</h2><p>La synchronisation fonctionne automatiquement dès que la connexion est disponible. Tu peux conserver une copie personnelle de tes séances.</p><div class="session-controls"><button class="secondary" data-action="export">Exporter mes données</button><button class="secondary" data-action="import">Importer mes données</button><input type="file" id="import-json" accept="application/json,.json" hidden></div></section></div>'+
 '<div class="stack"><section class="card"><h2>Mes progrès</h2>'+smallStats()+'<h3>Historique</h3>'+(p.history.length?'<div class="history-list">'+p.history.slice().reverse().slice(0,15).map(x=>'<div>'+escapeHTML(x.date)+' · '+escapeHTML(x.name)+' <small>'+x.duration+' min</small></div>').join('')+'</div>':'<p class="muted">Ta première séance apparaîtra ici.</p>')+'</section>'+
 '<section class="card"><h2>Notifications</h2><p>Choisis tes rappels, leurs horaires et active les notifications sur cet appareil.</p><button class="secondary" data-action="notifications">Mes notifications</button></section>'+(Accounts.user()?.role==='admin'?'<section class="card admin-entry"><div class="eyebrow">Espace administrateur</div><h2>Gestion des comptes</h2><p class="muted">Inscriptions, permissions et emails.</p><button class="primary" data-action="page" data-value="admin">Ouvrir l’administration</button></section>':'')+'</div></div>';
}
function poseModal(id){
 const p=yoga.poses.find(x=>x.id===id);if(!p)return;
 const guidance=poseGuidance.poses?.[id],image=yogaApiImage(id);
 modal='<div class="modal pose-modal" role="dialog" aria-modal="true" aria-label="Détail de posture">'+
 '<button class="icon-btn modal-close" data-action="close" aria-label="Fermer">×</button>'+
 '<div class="eyebrow">'+escapeHTML(p.niveau)+'</div><h2>'+escapeHTML(p.nom)+'</h2>'+
 '<p class="muted">'+escapeHTML(p.sanskrit)+'</p><div class="pose-modal-visual">'+posePicture(p.id,'large')+'</div>'+
 ((originalBundleReady&&originalArt.files?.includes(id))||advancedArt.files?.[id]?
 '<p class="image-credit">Illustration originale SichoSana.</p>':
 image?'<p class="image-credit">Image de référence : <a target="_blank" rel="noopener noreferrer" href="'+escapeHTML(image.source)+'">Yoga API</a> · conditions et crédits dans le Profil</p>':
 poseMedia.photos?.some(x=>x.id===id)?'<p class="image-credit">Illustration de référence : source et licence indiquées dans le Profil.</p>':
 '<p class="image-credit">Illustration exacte non disponible.</p>')+
 (guidance?'<div class="pose-pedagogy"><section><div class="eyebrow">1 · Préparation</div><p>'+escapeHTML(guidance.preparation)+'</p></section>'+
 '<section><div class="eyebrow">2 · Variante facile</div><div class="pose-variant-visual">'+posePicture(id,'large','easy')+'</div><p>'+escapeHTML(guidance.facile)+'</p></section>'+ (variantArt.alternatives?.[id]||[]).map(v=>'<section><h3>'+escapeHTML(v.label)+'</h3><div class="pose-variant-visual">'+variantPicture(v.image,'large',v.label)+'</div><p>'+escapeHTML(v.text)+'</p></section>').join('')+''+
 '<section><div class="eyebrow">3 · Posture complète</div><p>'+escapeHTML(p.instructions)+'</p></section>'+(guidance.learningSteps?.length?'<section><h3>Progression guidée · les deux côtés</h3><ol>'+guidance.learningSteps.map(s=>'<li><strong>'+escapeHTML(s.title)+'</strong><p>'+escapeHTML(s.text)+'</p></li>').join('')+'</ol></section>':'')+
 '<section><h3>Respiration</h3><p>'+escapeHTML(guidance.respiration)+'</p><h3>Alignement</h3><p>'+escapeHTML(guidance.alignement)+'</p></section></div>':
 '<h3>Installation</h3><p>'+escapeHTML(p.instructions)+'</p>')+
  (['yoga-api-14','yoga-api-19','yoga-api-22','yoga-api-27','yoga-api-33'].includes(id)?'<p class="attention">Pour les équilibres inversés et les postures qui sollicitent la nuque, apprends avec un professeur qualifié en présentiel. À la maison, garde les pieds au sol et la tête libre. En cas de glaucome, évite les positions tête en bas.</p><button class="secondary" data-action="workshop" data-value="avantbras">Préparer les appuis · 4 min</button>':'')+
  (['vrksasana','adho-mukha'].includes(id)?'<button class="secondary" data-action="workshop" data-value="'+(id==='vrksasana'?'arbre':'chien')+'">Préparer cette posture · 4 min</button>':'')+
  '<h3>À respecter</h3><p class="attention">'+escapeHTML(guidance?.prudence||p.prudence||'Adapte la posture à ton confort.')+'</p>'+
  (guidance?.learningSteps?.some(s=>s.phase==='prep')?'<div class="closing-actions"><button class="primary learn-pose" data-action="learn-prep" data-value="'+escapeHTML(id)+'">Préparation souplesse · '+Math.round(guidance.learningSteps.filter(s=>s.phase==='prep').reduce((n,s)=>n+s.seconds,0)/60)+' min</button><button class="secondary learn-pose" data-action="learn-access" data-value="'+escapeHTML(id)+'">Préparation et équilibre sans liaison</button><button class="secondary learn-pose" data-action="learn-pose" data-value="'+escapeHTML(id)+'">Progression complète · liaison facultative</button></div>':guidance?'<button class="primary learn-pose" data-action="learn-pose" data-value="'+escapeHTML(id)+'">Apprendre cette posture</button>':'')+
  '<div class="mastery-control"><button type="button" class="'+(isMastered(p.id)?'secondary':'primary')+'" data-action="toggle-mastery" data-value="'+escapeHTML(p.id)+'" aria-pressed="'+isMastered(p.id)+'">'+(isMastered(p.id)?'À retravailler':'Je maîtrise cette posture')+'</button><p class="muted">Auto-évaluation personnelle, pas une validation médicale.</p></div></div>';
 renderModal();
}
function renderModal(){$('#overlay').innerHTML=modal;}
function closeModal(){modal='';renderModal();}
function transitionFor(s,i){
 if(s.type==='kids'){
  const step=s.steps[i],from=s.kidFrom;
  const parts=from&&poseGuidance.kidsBridges?.[from+'>'+step.childImage];
  if(parts){
   const part=s.kidElapsed<15?0:1;
   return {text:parts[part],clip:'bridge_'+from+'_'+step.childImage+'_'+part,seconds:30,part};
  }
  const route=from&&meditations.kids.routes?.[from+'>'+step.childImage];
  const clip=route?'kid_transition_'+from+'_'+step.childImage:step.clip;
  return {text:route||step.text,clip,seconds:Math.max(meditations.kids.transitionSeconds,(manifest?.files?.[clip]?.durationSeconds||0)+1)};
 }
 if(s.timedCoaching){
  const step=s.steps[i],variant=step.variant==='easy'?'easy':'full',g=poseGuidance.poses?.[step.poseId]?.coach;
  const from=i?s.steps[i-1]:null,route=from&&transitions.routes[from.poseId+'>'+step.poseId]?.[variant];
  const adaptation=s.variantSetup?.index===i;
  const clip=route&&!adaptation?'transition_'+from.poseId+'_'+step.poseId+'_'+variant:'coach_setup_'+step.poseId+'_'+variant;
  return {text:route&&!adaptation?route:g?.setup?.[variant]||step.text,clip,seconds:yoga.coaching.transitionSeconds};
 }
 if(s.type!=='yoga'||i<=0)return null;
 const from=s.steps[i-1],to=s.steps[i],budget=s.duration*to.weight/s.steps.reduce((n,x)=>n+x.weight,0);
 if(to.salutationIndex!==undefined)return {text:to.text,clip:to.clip,seconds:Math.min(12,budget*.3)};
 const variant=to.variant==='easy'?'easy':'full',text=transitions.routes[from.poseId+'>'+to.poseId]?.[variant];
 if(!text)return null;
 const clip='transition_'+from.poseId+'_'+to.poseId+'_'+variant;
 const length=manifest?.files?.[clip]?.durationSeconds||0;
 return {text,clip,seconds:Math.min(budget*.45,Math.max(s.family==='Vinyasa'?10:15,length+1,variant==='easy'?15:0))};
}
function kidsStepEnd(s,i=stepIndex(s)){return transitionFor(s,i).seconds+meditations.kids.holdSeconds;}
function kidsPhaseRemaining(s,i=stepIndex(s)){const route=transitionFor(s,i),t=route.part===0?15:route.seconds;return Math.max(0,(s.kidElapsed<t?t:kidsStepEnd(s,i))-s.kidElapsed);}
function coachedElapsed(s,i=stepIndex(s)){return Math.max(0,s.elapsed-(i?stepBoundary(s,i-1):0));}
function coachedCue(s,i=stepIndex(s)){const step=s.steps[i],variant=step.variant==='easy'?'easy':'full',index=Math.min(3,Math.max(0,Math.floor((coachedElapsed(s,i)-yoga.coaching.transitionSeconds)/yoga.coaching.cueIntervalSeconds)));return {text:poseGuidance.poses?.[step.poseId]?.coach?.prompts?.[variant]?.[index]||step.holdText||step.text,clip:'coach_'+step.poseId+'_'+variant+'_'+index};}
function coachedRemaining(s,i=stepIndex(s)){const elapsed=coachedElapsed(s,i);return Math.max(0,(elapsed<yoga.coaching.transitionSeconds?yoga.coaching.transitionSeconds:yoga.coaching.transitionSeconds+yoga.coaching.holdSeconds)-elapsed);}
function stepPhase(s,i=stepIndex(s)){
 if(s.timedCoaching){const elapsed=coachedElapsed(s,i);if(elapsed<yoga.coaching.transitionSeconds)return s.variantSetup?.index===i?'adaptation':'transition';return 'hold-'+Math.min(3,Math.floor((elapsed-yoga.coaching.transitionSeconds)/yoga.coaching.cueIntervalSeconds));}
 if(s.type==='kids')return s.kidElapsed<transitionFor(s,i).seconds?'transition':'hold';
 if(s.variantSetup?.index===i)return s.elapsed<s.variantSetup.until?'adaptation':'hold';
 const t=transitionFor(s,i),begin=i?stepBoundary(s,i-1):0;
 return t&&s.elapsed-begin<t.seconds?'transition':'hold';
}
function activeClip(s,i=stepIndex(s)){const t=transitionFor(s,i),step=s.steps[i],phase=stepPhase(s,i);if(s.timedCoaching)return phase==='transition'||phase==='adaptation'?t.clip:coachedCue(s,i).clip;if(phase==='adaptation')return step.clip;if(s.variantSetup?.index===i)return step.holdClip||step.clip;if(!t)return step.clip;return phase==='transition'?t.clip:(step.holdClip||step.clip);}
function previewMarkup(s,i){
 const next=s.steps[i+1];if(s.type!=='yoga'||!next)return '';
 const remaining=stepBoundary(s,i)-s.elapsed;
 return '<div id="next-pose-preview" class="next-pose-preview" '+(remaining>8?'hidden':'')+'><span>À suivre dans <span id="next-pose-seconds">'+Math.max(0,Math.ceil(remaining))+'</span> s</span><strong>'+escapeHTML(next.title)+'</strong>'+(next.imageId?'<div class="next-pose-thumb">'+posePicture(next.imageId,'preview-photo',next.imageVariant||'full')+'</div>':'')+'</div>';
}
function closingPage(s){
 const c=s.closing,sleep=c.key==='sleep';
 if(sleep&&c.automatic&&c.done&&c.success&&!c.revealed)return '<button class="sleep-blackout" data-action="reveal-sleep-end" aria-label="Afficher la fin de séance"></button>';
 return '<div class="session immersive closing-session"><header class="practice-heading"><div class="eyebrow">'+(c.automatic?'Séance terminée':'Fin de la pratique')+'</div><h1>'+escapeHTML(s.name)+'</h1><span class="pill">'+(c.done?'Merci pour ce moment':'Retour en douceur')+'</span></header><div class="closing-content"><div class="closing-symbol" aria-hidden="true">'+logo+'</div><h2>'+ (sleep?'Repose-toi bien':'Un instant pour toi')+'</h2><p>'+escapeHTML(c.text)+'</p><p id="audio-label" class="muted" role="status">'+escapeHTML(voiceStatus||'Consigne de fin')+'</p><div class="progress-track" aria-label="Séance terminée"><span style="width:100%"></span></div><div class="closing-actions"><button class="secondary" data-action="replay-voice">Réécouter la fin</button>'+markButton(c.clip)+'<button class="primary" data-action="close-completed">'+(sleep?'Fermer':'Revenir au menu')+'</button></div><p class="muted">'+(sleep?'Tu peux laisser ton écran s’éteindre et rester au repos.':'Tu peux prendre tout le temps dont tu as besoin avant de te relever.')+'</p></div></div>';
}
function sessionPage(){
 if(!session)return home();
 if(session.closing)return closingPage(session);
 const i=stepIndex(session),step=session.steps[i],remaining=session.duration-session.elapsed,progress=session.type==='kids'?100*i/session.steps.length:Math.min(100,100*session.elapsed/session.duration);
 const target=step.phase==='preparation';
 const phase=stepPhase(session,i),transition=phase==='transition'?transitionFor(session,i):null,phaseText=session.timedCoaching?(phase==='transition'||phase==='adaptation'?transitionFor(session,i).text:coachedCue(session,i).text):transition?transition.text:((i>0||session.variantSetup?.index===i)&&phase==='hold'&&session.type==='yoga'&&step.holdText?step.holdText:session.type==='kids'&&phase==='hold'?step.holdText:step.text);
 return '<div class="session immersive'+(session.type==='kids'?' kids-session':'')+'"><header class="practice-heading"><div class="eyebrow">'+(session.type==='yoga'?'Yoga guidé':session.type==='learning'?'Apprentissage guidé':session.type==='kids'?'Yoga des petits':'Méditation guidée')+'</div><h1>'+escapeHTML(session.name)+'</h1><span class="pill">Étape '+(i+1)+' sur '+session.steps.length+'</span></header>'+
 (session.type==='kids'?'<p class="muted kids-session-hint">On se prépare, puis 30 secondes pour jouer. Avance quand tu veux.</p><div class="practice-clocks"><div><span>'+(phase==='transition'?'On se prépare':'Temps du jeu')+'</span><div class="session-clock" id="step-countdown">'+formatTime(kidsPhaseRemaining(session,i))+'</div></div><div><span>Temps ensemble</span><div class="session-clock" id="countdown">'+formatTime(session.elapsed)+'</div></div></div>':'<div class="practice-clocks"><div><span>'+(session.timedCoaching?(phase==='transition'||phase==='adaptation'?'Transition':'Posture'):'Posture / étape')+'</span><div class="session-clock" id="step-countdown">'+formatTime(session.timedCoaching?coachedRemaining(session,i):stepBoundary(session,i)-session.elapsed)+'</div></div><div><span>Séance</span><div class="session-clock" id="countdown">'+formatTime(remaining)+'</div></div></div>')+
 '<div class="session-stage '+(step.imageId?'has-pose':'no-pose')+'">'+(step.imageId?'<div class="practice-visual"><div class="session-pose-image">'+(step.childImage?compatibleImage('/media/experience/kid-'+step.childImage+'.webp',step.title,'pose-photo session-photo'):posePicture(step.imageId,'session-photo',step.imageVariant||'full'))+'</div>'+(transition?.part===0?'<span class="target-caption">À venir · '+escapeHTML(step.title)+'</span>':step.imageNote?'<span class="target-caption">'+escapeHTML(step.imageNote)+'</span>':target?'<span class="target-caption">Posture cible · préparation</span>':'')+'</div>':'')+
 '<div class="practice-instructions">'+(transition||phase==='adaptation'?'<div class="transition-label" role="status">'+(phase==='adaptation'?'Adaptation · installe-toi doucement':session.type==='kids'?(transition?.part===undefined?'On se prépare ensemble':'Ensemble · '+(transition.part+1)+' sur 2'):'Transition · installe-toi doucement')+'</div>':'')+'<h2>'+escapeHTML(transition?.part===0?'On change de position':step.title)+'</h2>'+(step.sanskrit?'<div class="pose-sanskrit" lang="sa-Latn">'+escapeHTML(step.sanskrit)+'</div>':'')+(step.breath?'<div class="breath-indicator">'+(step.breath==='inspiration'?'Inspire':'Expire')+'</div>':'')+'<p>'+escapeHTML(phaseText)+'</p>'+(step.canAdapt&&(step.variant!=='easy'||step.canReturnFull)?'<button class="secondary variant-toggle" data-action="switch-variant">'+(step.variant==='easy'?'Passer en version normale':'Adapter en version douce')+'</button>':'')+'</div><div class="audio-panel"><p class="muted" id="audio-label" role="status">'+escapeHTML(voiceStatus||'Voix guidée disponible')+'</p><div class="voice-actions"><button class="secondary audio-replay" data-action="replay-voice" type="button">Réécouter la consigne</button>'+markButton(activeClip(session,i))+'</div></div></div>'+
 (session.type==='kids'?'':previewMarkup(session,i))+'<div class="progress-track" aria-label="Progression"><span id="session-progress" style="width:'+progress+'%"></span></div><div class="session-controls"><button class="secondary" data-action="previous-step" '+(i===0?'disabled':'')+'>Précédente</button><button class="primary" data-action="pause">'+(session.running?'Pause':'Reprendre')+'</button><button class="secondary" data-action="next-step">'+(session.type==='kids'?(i===session.steps.length-1?'Finir le jeu':'Je suis prêt, on continue'):'Suivante')+'</button><button class="secondary" data-action="finish">Terminer</button><button class="secondary" data-action="cancel-session">Quitter sans enregistrer</button></div><p class="practice-safety muted">'+(session.type==='kids'?'Avec un adulte. Aucun mouvement forcé. Arrête si tu n’as plus envie.':session.type==='meditate'?'Tu peux garder les yeux ouverts et arrêter à tout moment.':'Interromps toute posture douloureuse. Écoute ton corps.')+'</p></div>';
}
function stepIndex(s){
 if(s.type==='kids')return s.kidIndex||0;
 let elapsed=0;const total=s.steps.reduce((x,p)=>x+p.weight,0)||1;
 for(let i=0;i<s.steps.length;i++){elapsed+=s.duration*s.steps[i].weight/total;if(s.elapsed<elapsed)return i;}
 return s.steps.length-1;
}
function render(){
 updateAstroCanonical();
 if(!Accounts.loggedIn() || Accounts.mustChangePassword()){
  document.body.classList.remove('immersive-session');
   document.documentElement.dataset.theme='linen';
  $('#sidebar').innerHTML='';$('#bottomnav').innerHTML='';$('#topbar').innerHTML='';
  $('#main').innerHTML=Accounts.loggedIn()?Accounts.passwordScreen():Accounts.screen();
  renderModal();return;
 }
 document.documentElement.dataset.theme=profile().theme==='horizon'?'horizon':'linen';
 document.body.classList.toggle('immersive-session',Boolean(session));
 renderShell();
 const html=session?sessionPage():page==='home'?home():page==='yoga'?yogaPage():page==='meditate'?meditationPage():page==='astro'?astroPage():page==='admin'&&Accounts.user()?.role==='admin'?versionPanel()+Accounts.adminScreen():profilePage();
 $('#main').innerHTML=html;renderModal();
}
function findRoutine(id){return yoga.routines.find(x=>x.id===id);}
function preferredVariant(poseId,mode,p){
 const saved=p.poseVariantStatus?.[poseId]?.variant;
 if(mode==='douce')return 'easy';
 if(saved==='easy')return 'easy';
 if(mode==='complete'||saved==='full'||p.masteredPoseStatus?.[poseId]?.mastered===true)return 'full';
 return 'easy';
}
function routinePoseStep(poseId,variant){
 const p=yoga.poses.find(x=>x.id===poseId),g=poseGuidance.poses?.[poseId];
 const easy=variant==='easy'&&Boolean(g?.facile);
 return {poseId,title:(p?.nom||poseId)+(easy?' · version douce':''),sanskrit:p?.sanskrit||'',text:easy?g.facile:(p?.instructions||''),holdText:g?.hold?.[easy?'easy':'full'],holdClip:g?.hold?'hold_'+poseId+'_'+(easy?'easy':'full'):null,weight:1,
  clip:(easy?'easy_':'pose_')+poseId,imageId:poseId,imageVariant:easy?'easy':'full',phase:easy?'facile':'finale',
  variant:easy?'easy':'full',canAdapt:Boolean(g?.facile),canReturnFull:true};
}
function makeRoutineSteps(r,mode,p){
 return r.poseIds.map(id=>routinePoseStep(id,preferredVariant(id,mode,p)));
}
function saluteStep(r,item,i,variant){
 const easyId=item.easyPoseId||item.poseId;
 const id=variant==='easy'?easyId:item.poseId;
 const pose=yoga.poses.find(p=>p.id===id);
 const canReturnFull=r.fullPrerequisites.every(isMastered);
 const sameVariant=Boolean(item.adaptWithVariant&&poseGuidance.poses?.[id]?.facile&&easyId===item.poseId);
 return {poseId:item.poseId,sanskrit:pose?.sanskrit||'',title:(pose?.nom||id)+(item.side?' · '+item.side:'')+(variant==='easy'&&(easyId!==item.poseId||sameVariant)?' · version douce':''),
  text:(variant==='easy'?item.easyCue:item.fullCue)||item.cue,weight:item.weight||1,imageId:id,imageVariant:variant==='easy'?(item.easyImageVariant||(sameVariant?'easy':'full')):'full',breath:item.breath||'',variant,
  canAdapt:easyId!==item.poseId||sameVariant,canReturnFull,
  clip:'salutation_'+r.id+'_'+String(i).padStart(2,'0')+'_'+variant,salutationIndex:i};
}
function switchStepVariant(){
 if(!session||session.type!=='yoga')return;
 const i=stepIndex(session),old=session.steps[i];
 if(!old.canAdapt)return;
 const variant=old.variant==='easy'?'full':'easy';
 if(variant==='full'&&!old.canReturnFull)return notice('Cette posture complète doit d’abord être maîtrisée.');
 const p=profile();p.poseVariantStatus||={};
 p.poseVariantStatus[old.poseId]={variant,at:Date.now()};
 const r=findRoutine(session.id);
 // Remplacer l'étape actuelle et les occurrences ultérieures de la même posture sans changer la durée.
 for(let j=i;j<session.steps.length;j++){
  const s=session.steps[j];if(s.poseId!==old.poseId||!s.canAdapt)continue;
  if(variant==='full'&&!s.canReturnFull)continue;
  session.steps[j]=r.requiresMastery&&!r.timedCoaching?saluteStep(r,r.steps[s.salutationIndex],s.salutationIndex,variant):routinePoseStep(s.poseId,variant);
 }
 const clip=session.steps[i].clip;
 if(session.timedCoaching){session.elapsed=i?stepBoundary(session,i-1)+0.001:0;session.variantSetup={index:i,until:session.elapsed+yoga.coaching.transitionSeconds};}else session.variantSetup={index:i,until:Math.min(stepBoundary(session,i),session.elapsed+Math.max(15,(manifest?.files?.[clip]?.durationSeconds||0)+1))};
 session.spoken=-1;session.last=Date.now();stopAudio();touch();
 if(session.running)announceStep();else $('#main').innerHTML=sessionPage();
 notice(variant==='easy'?'Version douce mémorisée pour cette posture.':'Version normale mémorisée pour cette posture.');
}
function startLearning(id,mode='full'){
 if(session)return;
 const p=yoga.poses.find(x=>x.id===id),g=poseGuidance.poses?.[id];if(!p||!g)return;
 closeModal();
 profile().learningPoseStatus||={};profile().learningPoseStatus[id]={at:Date.now()};touch();
 const custom=g.learningSteps?.map((s,i)=>({...s,originalIndex:i})).filter(s=>mode==='full'||s.phase==='prep'||(mode==='access'&&s.phase==='access'));
 const steps=custom?.length?custom.map(s=>({title:s.title,text:s.text,clip:'learn_stage_'+id+'_'+String(s.originalIndex).padStart(2,'0'),imageId:s.poseId,imageVariant:s.variant||'full',imageNote:s.imageNote||'',weight:s.seconds})): [
  {title:'Préparation',sanskrit:p.sanskrit,text:g.preparation,clip:'prepare_'+id,phase:'preparation',imageId:id,weight:1},
  {title:'Version douce',sanskrit:p.sanskrit,text:g.facile,clip:'easy_'+id,phase:'facile',imageId:id,imageVariant:'easy',weight:1},
  {title:'Posture complète',sanskrit:p.sanskrit,text:p.instructions+' '+g.respiration+' '+g.alignement+' '+g.prudence,clip:'learn_full_'+id,imageId:id,weight:2}
 ];
 session={id,type:'learning',name:(mode==='prep'?'Préparer · ':mode==='access'?'Équilibre sans liaison · ':'Apprendre · ')+p.nom,duration:custom?.length?custom.reduce((sum,s)=>sum+s.seconds,0):180,elapsed:0,running:true,last:Date.now(),steps,spoken:-1};
 voiceStatus='';keepAwake();page='yoga';render();announceStep();clearInterval(timer);timer=setInterval(tick,300);
}
function startSession(type,id){
 if(session)return notice('Termine ou quitte la séance actuelle.');
 let steps=[],duration=0,name='';
 if(type==='yoga'){
   const r=findRoutine(id);if(!r)return;name=r.name;duration=r.durationSeconds||r.duration*60;
   const mode=practiceMode();
   if(r.requiresMastery){
     const missing=remainingToMaster(r);
     if(missing.length){return notice('Il reste '+missing.length+' postures à apprendre avant de commencer cet enchaînement.');}
     const canFull=r.fullPrerequisites.every(isMastered);
     steps=r.timedCoaching?makeRoutineSteps(r,mode,profile()):r.steps.map((item,i)=>{
       const variant=canFull?preferredVariant(item.poseId,mode,profile()):'easy';
       return saluteStep(r,item,i,variant);
     });
   }else steps=makeRoutineSteps(r,mode,profile());
 }else if(type==='kids'){
  const r=meditations.kids?.series.find(x=>x.id===id);if(!r)return;
  name=r.name;duration=kidsDuration(r);
  steps=r.steps.map((id,i)=>{const p=meditations.kids.poses.find(x=>x.id===id);return {title:p.name,text:p.text,childImage:id,imageId:id,weight:r.seconds[i],clip:'kid_'+id,holdText:p.hold,holdClip:'kid_hold_'+id};});
 }else{
  const med=meditations.sessions.find(x=>x.id===id);if(!med)return;name=med.name;duration=med.minutes*60;
  const script=med.scripts[profile().meditationStyle]||med.scripts.equilibree;
  steps=script.map((x,i)=>({title:i===0?'S’installer':i===script.length-1?(med.closing==='sleep'?'Se reposer':'Revenir'):'Prendre le temps',text:x.text,weight:x.seconds,clip:x.clip}));
 }
 if(!steps.length)return notice('Cette séance n’a pas de contenu.');
 session={id,type,name,duration,elapsed:0,running:true,last:Date.now(),...(type==='kids'?{kidIndex:0,kidElapsed:0}:{}),steps,spoken:-1,spokenClip:null,phase:null,timedCoaching:type==='yoga'&&Boolean(findRoutine(id)?.durationSeconds),family:type==='yoga'?findRoutine(id)?.family:''};
  voiceStatus='';keepAwake();
 page=type==='yoga'||type==='kids'?'yoga':'meditate';render();
 announceStep();clearInterval(timer);timer=setInterval(tick,300);
}
let voicePlayId=0, wakeLock=null;
async function keepAwake(){if(!session?.running||document.hidden||!navigator.wakeLock||wakeLock)return;const current=session;try{const lock=await navigator.wakeLock.request('screen');if(session!==current||!session?.running||wakeLock){await lock.release();return;}wakeLock=lock;lock.addEventListener('release',()=>{if(wakeLock===lock)wakeLock=null;});}catch(_){}}
function releaseAwake(){const lock=wakeLock;wakeLock=null;if(lock)lock.release().catch(()=>{});}
function stopAudio(){
 ++voicePlayId;
 if(audio){audio.pause();audio.removeAttribute('src');audio.load();}
}
async function voiceManifest(){
 if(manifest)return manifest;
 for(const path of ['/voice/vivienne-fr-v11/manifest.json?v=20261219-r12']){
  const res=await fetch(path,{cache:'no-store'});
  if(!res.ok)continue;
  const obj=await res.json();
  if(obj.format==='sichosana-voice-pack'&&obj.voiceId==='fr-FR-VivienneMultilingualNeural'){manifest=obj;return obj;}
 }
 throw Error('Le pack vocal ne semble pas installé.');
}
function playReadyClip(clip,pack){
 const record=pack.files?.[clip];
 if(!record)throw Error('Cette consigne est absente du pack audio.');
 const playId=++voicePlayId;
 // Identique au lecteur qui fonctionne dans ResurGo Running :
 // Un seul élément audio pour conserver l'autorisation de lecture Safari.
 if(audio)audio.pause();
 const url='/voice/'+encodeURIComponent(pack.packId)+'/'+encodeURIComponent(record.src)+'?v=20261219-r11';
 if(!audio)audio=new Audio();
 audio.onended=()=>{if(playId===voicePlayId&&session?.closing&&session.closing.clip===clip)completeClosing(true);};
 audio.onerror=()=>{if(playId===voicePlayId&&session?.closing&&session.closing.clip===clip)completeClosing(false);};
 audio.src=url;
 audio.preload='auto';
 audio.volume=.94;
 audio.playbackRate=1;
 audio.preservesPitch=true;
 if('webkitPreservesPitch' in audio)audio.webkitPreservesPitch=true;
 voiceStatus='Lecture de la consigne…';
 if($('#audio-label'))$('#audio-label').textContent=voiceStatus;
 const promise=audio.play();
 if(promise?.then)promise.then(()=>{
  if(playId!==voicePlayId||session?.closing?.done)return;
  voiceStatus='Voix guidée active';
  if($('#audio-label'))$('#audio-label').textContent=voiceStatus;
 }).catch(err=>{
  if(playId!==voicePlayId||session?.closing?.done)return;
  voiceStatus=err?.name==='NotAllowedError'
   ?'Appuie sur « Écouter la consigne » pour autoriser la lecture.'
   :err?.name==='NotSupportedError'
   ?'La lecture du MP3 a échoué (ressource ou cache). Réessaie « Écouter la consigne ».'
   :'Audio inaccessible : vérifie le réseau, puis relance la consigne.';
  if($('#audio-label'))$('#audio-label').textContent=voiceStatus;
  if(session?.closing&&session.closing.clip===clip)completeClosing(false);
 });
}
function playVoice(clip){
 if(!session)return;
 // Safari iOS exige que play() soit appelé directement dans le geste de l'utilisateur.
 // La V2 produit un MP3 nommé exactement comme l'identifiant de la consigne.
 const pack=manifest?.files?.[clip]?manifest:{packId:'vivienne-fr-v11',files:{[clip]:{src:clip+'.mp3'}}};
 try{playReadyClip(clip,pack);}
 catch(err){
  voiceStatus='Impossible de lancer la voix. Appuie sur « Écouter la consigne ».';
  if($('#audio-label'))$('#audio-label').textContent=voiceStatus;
  if(session?.closing&&session.closing.clip===clip)completeClosing(false);
 }
 // Le contrôle du manifeste se fait en parallèle, et ne retarde jamais play().
 if(!manifest)voiceManifest().catch(()=>{});
}
function announceStep(){
 if(!session||session.closing)return;
 const index=stepIndex(session),phase=stepPhase(session,index),clip=activeClip(session,index);
 if(index===session.spoken&&phase===session.phase&&clip===session.spokenClip)return;
 const replay=index!==session.spoken||session.spokenClip!==clip;
 session.spoken=index;session.phase=phase;session.spokenClip=clip;
 if(replay)playVoice(clip);
 const main=$('#main');if(main)main.innerHTML=sessionPage();
}
function advanceKids(next){
 if(!session||session.type!=='kids')return;
 if(next>=session.steps.length)return finishSession(true);
 const idx=stepIndex(session);
 session.kidFrom=session.steps[idx].childImage;
 session.kidIndex=next;session.kidElapsed=0;session.last=Date.now();
 session.spoken=-1;session.phase=null;
 if(session.running)announceStep();else{stopAudio();$('#main').innerHTML=sessionPage();}
}
function tick(){
 if(!session||session.closing)return;
 const now=Date.now();if(session.running){const delta=Math.max(0,(now-session.last)/1000);session.elapsed+=delta;if(session.type==='kids')session.kidElapsed+=delta;}
 session.last=now;
 if(session.type==='kids'){
  if(session.running&&session.kidElapsed>=kidsStepEnd(session)){advanceKids(stepIndex(session)+1);return;}
  if(session.running&&(stepPhase(session)!==session.phase||activeClip(session)!==session.spokenClip)){announceStep();return;}
  const clock=$('#countdown'),stepClock=$('#step-countdown');
  if(clock)clock.textContent=formatTime(session.elapsed);
  if(stepClock)stepClock.textContent=formatTime(kidsPhaseRemaining(session));
  return;
 }
 if(session.elapsed>=session.duration){finishSession(true);return;}
 const i=stepIndex(session);
 if(session.running&&(i!==session.spoken||stepPhase(session,i)!==session.phase)){announceStep();return;}
 const clock=$('#countdown'),stepClock=$('#step-countdown'),bar=$('#session-progress'),remaining=stepBoundary(session,i)-session.elapsed;
 if(stepClock)stepClock.textContent=formatTime(session.timedCoaching?coachedRemaining(session,i):remaining);
 if(clock)clock.textContent=formatTime(session.duration-session.elapsed);
 if(bar)bar.style.width=Math.min(100,100*session.elapsed/session.duration)+'%';
 const preview=$('#next-pose-preview'),seconds=$('#next-pose-seconds');
 if(preview)preview.hidden=remaining>8;
 if(seconds)seconds.textContent=Math.max(0,Math.ceil(remaining));
}
function stepBoundary(s,idx){
 const total=s.steps.reduce((n,x)=>n+x.weight,0)||1;
 return s.duration*s.steps.slice(0,idx+1).reduce((n,x)=>n+x.weight,0)/total;
}
function completeClosing(success){
 if(!session?.closing||session.closing.done)return;
 session.closing.done=true;session.closing.success=success;session.running=false;releaseAwake();
 voiceStatus=success?'Guidage terminé.': 'La voix de fin est indisponible. Tu peux lire ou réécouter la consigne.';
 render();
}
function replayClosing(){
 if(!session?.closing)return;
 session.closing.done=false;session.closing.revealed=true;session.running=true;keepAwake();playVoice(session.closing.clip);
}
function closeCompleted(){
 if(!session?.closing)return;
 const s=session;session=null;clearInterval(timer);timer=null;stopAudio();releaseAwake();
 render();
 if(s.workshop)return openPushRoute();
 if(s.type==='learning'){poseModal(s.id);notice('Apprentissage terminé. Déclare ta maîtrise uniquement si tu te sens prêt.');}
 else notice('Séance enregistrée. Merci pour ce moment.');
 openPushRoute();
}
async function finishSession(automatic=false){
 if(!session||session.closing)return;
 const s=session;
 clearInterval(timer);timer=null;stopAudio();
 const key=s.type==='meditate'?(meditations.sessions.find(m=>m.id===s.id)?.closing||'awake'):s.type;
 const c=meditations.closings?.[key];
 if(!c){abortSession();return;}
 if(s.type==='learning'&&!s.workshop){profile().learningPoseStatus||={};profile().learningPoseStatus[s.id]={at:Date.now()};}
 else if(!s.workshop){
  const p=profile(),elapsed=s.type==='kids'?s.elapsed:automatic?s.duration:s.elapsed;
  p.history.push({id:uid(),type:s.type,ref:s.id,name:s.name,date:todayKey(),duration:Math.max(1,Math.round(elapsed/60)),completed:s.type==='kids'?automatic:automatic||elapsed>=s.duration*.85,...(s.type==='yoga'?{poseVariants:s.steps.filter((step,i)=>i<=stepIndex(s)).map(step=>({poseId:step.poseId,variant:step.variant}))}:{}),at:Date.now()});
 }
 s.closing={key,text:c.text,clip:'closing_'+key,automatic,done:false};
 s.running=true;voiceStatus='Lecture de la consigne de fin…';
 touch();render();keepAwake();playVoice(s.closing.clip);
 // Si le navigateur suspend le démarrage sans signaler d'erreur, conserver la fin lisible.
 // Ne jamais interrompre un audio qui est réellement en train de jouer.
 const current=s;
 setTimeout(()=>{if(session===current&&session.closing&&!session.closing.done&&(!audio||audio.paused)&&!audio?.ended)completeClosing(false);},15000);
}
function abortSession(){session=null;clearInterval(timer);timer=null;stopAudio();releaseAwake();render();openPushRoute();}
function mergedProfiles(local,remote){
 const map=new Map();
 for(const p of [...remote,...local]){
  const old=map.get(p.id);if(!old){map.set(p.id,p);continue;}
  const newer=(p.modifiedAt||0)>=(old.modifiedAt||0)?p:old;
  const history=new Map([...(old.history||[]),...(p.history||[])].map(x=>[x.id,x]));
  const masteredPoseStatus={},poseVariantStatus={},learningPoseStatus={};
   for(const obj of [old.learningPoseStatus||{},p.learningPoseStatus||{}])for(const [id,v] of Object.entries(obj))if(Number.isFinite(v?.at)&&v.at>(learningPoseStatus[id]?.at||0))learningPoseStatus[id]={at:v.at};
   for(const obj of [old.poseVariantStatus||{},p.poseVariantStatus||{}])for(const [id,status] of Object.entries(obj))if(!poseVariantStatus[id]||(status?.at||0)>(poseVariantStatus[id]?.at||0))poseVariantStatus[id]=status;
   for(const obj of [old.masteredPoseStatus||{},p.masteredPoseStatus||{}]){
     for(const [id,status] of Object.entries(obj)){
       if(!masteredPoseStatus[id]||(status?.at||0)>(masteredPoseStatus[id]?.at||0))masteredPoseStatus[id]=status;
     }
   }
   map.set(p.id,{...newer,history:[...history.values()].sort((a,b)=>(a.at||0)-(b.at||0)),favorites:[...new Set([...(old.favorites||[]),...(p.favorites||[])])],masteredPoseStatus,poseVariantStatus,learningPoseStatus});
 }
 return [...map.values()];
}
function snapshot(){return {schemaVersion:1,profiles:state.profiles,activeProfileId:state.activeProfileId,exportedAt:new Date().toISOString()};}
function ingest(data,remote=false){
 if(!data||data.schemaVersion!==1||!Array.isArray(data.profiles)||data.profiles.length>100)throw Error('Fichier de sauvegarde non reconnu.');
 const fresh=data.profiles.filter(x=>x&&typeof x.id==='string'&&typeof x.name==='string'&&Array.isArray(x.history)).map(x=>({...x,name:x.name.slice(0,50),theme:x.theme==='horizon'?'horizon':'linen',favorites:Array.isArray(x.favorites)?x.favorites.slice(0,200):[],masteredPoseStatus:Object.fromEntries(Object.entries(x.masteredPoseStatus||{}).filter(([k,v])=>typeof k==='string'&&k.length<=70&&v&&typeof v.mastered==='boolean'&&Number.isFinite(v.at)).slice(0,200).map(([k,v])=>[k,{mastered:v.mastered,at:v.at}])),poseVariantStatus:Object.fromEntries(Object.entries(x.poseVariantStatus||{}).filter(([k,v])=>typeof k==='string'&&k.length<=70&&v&&['easy','full'].includes(v.variant)&&Number.isFinite(v.at)).slice(0,200).map(([k,v])=>[k,{variant:v.variant,at:v.at}])),learningPoseStatus:Object.fromEntries(Object.entries(x.learningPoseStatus||{}).filter(([k,v])=>k.length<=70&&Number.isFinite(v?.at)&&v.at>0).slice(0,200).map(([k,v])=>[k,{at:v.at}])),meditationStyle:['discrete','equilibree','enveloppante'].includes(x.meditationStyle)?x.meditationStyle:'equilibree',history:x.history.slice(-2000)}));
 if(!fresh.length)throw Error('Aucun profil valide.');
 if(remote&&state.profiles.length===1&&state.profiles[0].name==='Mon espace'&&!state.profiles[0].history.length&&!Object.keys(state.profiles[0].poseVariantStatus||{}).length&&!Object.keys(state.profiles[0].masteredPoseStatus||{}).length&&!Object.keys(state.profiles[0].learningPoseStatus||{}).length&&!state.profiles[0].favorites?.length&&!fresh.some(p=>p.id===state.profiles[0].id)){state.profiles=fresh;state.activeProfileId=fresh[0].id;}
 else{state.profiles=mergedProfiles(state.profiles,fresh);if(!state.profiles.some(p=>p.id===state.activeProfileId))state.activeProfileId=state.profiles[0].id;}
 save(!remote);render();
}
/* Synchronisation native : aucun jumelage, code NAS ou bouton manuel. */
function scheduleAutoSync(){
 if(!Accounts.loggedIn()||Accounts.mustChangePassword())return;
 clearTimeout(syncTimer);
 syncTimer=setTimeout(()=>{if(syncBusy)scheduleAutoSync();else autoSync(false);},1200);
}
async function pullSync(){
 const remote=await Accounts.api('account/snapshot');
 if(remote.data)ingest(remote.data,true);
 state.revision=remote.revision;
 await save(false);
}
async function pushSync(){
 if(!Accounts.loggedIn()||Accounts.mustChangePassword())return;
 try{
  const out=await Accounts.api('account/snapshot',{method:'PUT',headers:{'If-Match':String(state.revision||0)},body:JSON.stringify({data:snapshot()})});
  state.revision=out.revision;await save(false);
 }catch(error){
  if(error.status!==409)throw error;
  if(error.data?.data)ingest(error.data.data,true);
  state.revision=error.data.revision;await save(false);
  const retry=await Accounts.api('account/snapshot',{method:'PUT',headers:{'If-Match':String(state.revision)},body:JSON.stringify({data:snapshot()})});
  state.revision=retry.revision;await save(false);
 }
}
async function autoSync(pullFirst=true){
 if(syncBusy||!navigator.onLine||!Accounts.loggedIn()||Accounts.mustChangePassword()||!state)return;
 syncBusy=true;
 try{
  if(pullFirst)await pullSync();
  await pushSync();
  syncStatus='';
 }catch(error){syncStatus=error.message;}
 finally{syncBusy=false;}
}
async function cacheVoicePack(){
 try{
  if(!('caches' in window))throw Error('Cache non disponible.');
  const m=await voiceManifest(),cache=await caches.open('sichosana-vivienne-'+m.packId+'-r11'),items=Object.values(m.files);
  if(!originalBundleReady)throw Error('Illustrations originales indisponibles.');
  const artIds=[...new Set(originalArt.files.map(id=>originalArt.aliases?.[id]||id))];
  let done=0;voiceStatus='Téléchargement : 0 / '+items.length;render();
  for(const x of items){
   const url='/voice/'+encodeURIComponent(m.packId)+'/'+encodeURIComponent(x.src)+'?v=20261219-r11';
   if(!await cache.match(url)){const r=await fetch(url);if(!r.ok)throw Error('Fichier absent : '+x.src);await cache.put(url,r.clone());}
   done++;voiceStatus='Téléchargement : '+done+' / '+items.length;
   const e=$('#voice-status');if(e)e.textContent=voiceStatus;
  }
  const mr=await fetch('/voice/'+encodeURIComponent(m.packId)+'/manifest.json?v=20261219-r12');if(!mr.ok)throw Error('Manifeste indisponible');await cache.put('/voice/'+encodeURIComponent(m.packId)+'/manifest.json?v=20261219-r12',mr);
  for(const id of artIds){const url='/media/original/'+encodeURIComponent(id)+'.png';if(!await cache.match(url)){const r=await fetch(url);if(!r.ok)throw Error('Illustration absente : '+id);await cache.put(url,r.clone());}}
  if(artIds.length!==58)throw Error('Bibliothèque incomplète');
  const variants=Object.keys(variantArt.files||{});if(variants.length!==14)throw Error('Variantes incomplètes');
  for(const id of variants){const url='/media/variants/'+encodeURIComponent(id)+'.png';if(!await cache.match(url)){const r=await fetch(url);if(!r.ok)throw Error('Variante absente : '+id);await cache.put(url,r.clone());}}
  const experience=[...new Set(meditations.sessions.map(r=>'med-'+(r.coverTheme||r.id))),...(meditations.kids?.poses||[]).map(p=>'kid-'+p.id)];
  for(const id of experience){const url='/media/experience/'+encodeURIComponent(id)+'.webp';if(!await cache.match(url)){const r=await fetch(url);if(!r.ok)throw Error('Illustration absente : '+id);await cache.put(url,r.clone());}}
  const advancedIds=Object.keys(advancedArt.files||{});if(advancedIds.length!==6)throw Error('Illustrations avancées incomplètes');
  for(const id of advancedIds){const url='/media/advanced/'+id+'.png';if(!await cache.match(url)){const r=await fetch(url);if(!r.ok)throw Error('Illustration avancée absente : '+id);await cache.put(url,r.clone());}}
  const compatible=[...advancedIds.map(id=>'advanced/'+id),...artIds.map(id=>'original/'+id),...variants.map(id=>'variants/'+id),...experience.map(id=>'experience/'+id)];
  for(const id of compatible){const url='/media/compat/'+id+'.jpg';if(!await cache.match(url)){const r=await fetch(url);if(!r.ok)throw Error('Illustration compatible absente : '+id);await cache.put(url,r.clone());}}
  voiceStatus=done+' fichiers audio et '+(artIds.length+variants.length+experience.length+advancedIds.length)+' illustrations disponibles hors ligne.';render();notice('Pack vocal installé.');
 }catch(err){voiceStatus='Téléchargement hors ligne bloqué par Safari. Les consignes restent accessibles en ligne ; réessaie depuis l’écran d’accueil ou un autre navigateur.';render();notice('Téléchargement audio non autorisé sur cet appareil.');}
}
async function exportData(){
 const blob=new Blob([JSON.stringify(snapshot(),null,2)],{type:'application/json'});
 const link=document.createElement('a'),url=URL.createObjectURL(blob);
 link.href=url;link.download='SichoSana-sauvegarde-'+todayKey()+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
}
const pushDefaults={horoscope:{enabled:true,time:'07:30'},reflection:{enabled:true,time:'08:30'},learning:{enabled:true,time:'18:30'},sequence:{enabled:true,time:'10:00',weekday:6}};
const pushLabels={horoscope:['Horoscope du jour','Chaque jour, si ton signe est renseigné.'],reflection:['Phrase du jour','Une pensée chaque jour.'],learning:['Reprendre une posture','Après deux jours sans reprendre une posture en apprentissage.'],sequence:['Enchaînement de la semaine','Seulement si une salutation est débloquée.']};
let pushConfig=null;
function pushDevice(){
 let id=localStorage.getItem('sichosana-push-device');
 if(!id){id=Array.from(crypto.getRandomValues(new Uint8Array(20)),b=>b.toString(16).padStart(2,'0')).join('');localStorage.setItem('sichosana-push-device',id);}
 return id;
}
function pushSupported(){return window.isSecureContext&&'Notification' in window&&'serviceWorker' in navigator&&'PushManager' in window;}
function pushModal(body){modal='<div class="modal notifications-modal" role="dialog" aria-modal="true" aria-label="Notifications"><button class="icon-btn modal-close" data-action="close" aria-label="Fermer">×</button><h2>Notifications</h2>'+body+'</div>';renderModal();}
async function notifications(){
 if(!pushSupported()){
  const mobile=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  return pushModal('<p>'+ (mobile?'Sur iPhone ou iPad, installe SichoSana : touche Partager, puis « Sur l’écran d’accueil ». Ouvre ensuite l’icône SichoSana et active tes rappels ici.':'Ce navigateur ne prend pas en charge les notifications Web Push.')+'</p><button class="secondary" data-action="close">Compris</button>');
 }
 pushModal('<p>Chargement de tes réglages…</p>');
 try{
  pushConfig=await Accounts.api('push/config?device='+encodeURIComponent(pushDevice()));
  const p=pushConfig.preferences||pushDefaults,blocked=Notification.permission==='denied';
  const reg=await navigator.serviceWorker.getRegistration();
  const sub=reg&&await reg.pushManager.getSubscription();
  const active=pushConfig.enabled&&!!sub&&Notification.permission==='granted';
  const rows=Object.entries(pushLabels).map(([key,[label,description]])=>'<div class="push-setting"><label><input type="checkbox" name="'+key+'-enabled" '+(p[key].enabled?'checked':'')+'> <strong>'+label+'</strong></label><p class="muted">'+description+'</p><label>Heure <input type="time" name="'+key+'-time" value="'+escapeHTML(p[key].time)+'" required></label>'+(key==='sequence'?'<label>Jour <select name="sequence-weekday">'+['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'].map((day,i)=>'<option value="'+i+'" '+(p.sequence.weekday===i?'selected':'')+'>'+day+'</option>').join('')+'</select></label>':'')+'</div>').join('');
  if(!$('#overlay .notifications-modal'))return;
  pushModal('<p class="muted">Réglages pour cet appareil · profil '+escapeHTML(profile().name)+'. Horaires locaux. Aucun rappel sans ton accord.</p>'+
    (blocked?'<p class="attention">Autorisation refusée. Réactive les notifications dans les réglages de ton appareil.</p>':'')+
    (active?'<p>Notifications activées'+(pushConfig.profileId!==profile().id?' pour un autre profil. Enregistre pour utiliser ce profil.':'.')+'</p>':'<p>Notifications non activées sur cet appareil.</p>')+
    '<form id="push-form">'+rows+'<button type="submit" class="primary" '+(blocked?'disabled':'')+'>'+(active?'Enregistrer les réglages':'Activer les notifications')+'</button></form>'+
    (pushConfig.enabled?'<div class="push-actions"><button class="secondary" data-action="push-test" '+(!active?'disabled':'')+'>Envoyer un test</button><button class="secondary" data-action="push-off">Désactiver</button></div>':''));
 }catch(e){if($('#overlay .notifications-modal'))pushModal('<p class="attention">'+escapeHTML(e.message)+'</p><button class="secondary" data-action="notifications">Réessayer</button>');}
}
async function enablePush(form){
 if(!pushConfig?.publicKey||!pushSupported())return;
 // Appelé directement par le geste utilisateur, avant toute attente réseau.
 const permission=Notification.permission==='granted'?'granted':await Notification.requestPermission();
 if(permission!=='granted')return notifications();
 const fd=new FormData(form),prefs={};
 for(const key of Object.keys(pushDefaults)){prefs[key]={enabled:fd.has(key+'-enabled'),time:fd.get(key+'-time')};if(key==='sequence')prefs[key].weekday=Number(fd.get('sequence-weekday'));}
 const reg=await navigator.serviceWorker.ready;
 let sub=await reg.pushManager.getSubscription();
 if(!sub){
  const key=pushConfig.publicKey.replace(/-/g,'+').replace(/_/g,'/');
  const raw=Uint8Array.from(atob(key+'='.repeat((4-key.length%4)%4)),c=>c.charCodeAt(0));
  sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:raw});
 }
 await autoSync(true);
 await Accounts.api('push/subscribe',{method:'POST',body:JSON.stringify({deviceId:pushDevice(),profileId:profile().id,timezone:Intl.DateTimeFormat().resolvedOptions().timeZone||'Europe/Paris',subscription:sub.toJSON(),preferences:prefs})});
 notice('Notifications enregistrées sur cet appareil.');return notifications();
}
async function disablePush(){
 await Accounts.api('push/unsubscribe',{method:'POST',body:JSON.stringify({deviceId:pushDevice()})});
 const reg=await navigator.serviceWorker.getRegistration(),sub=reg&&await reg.pushManager.getSubscription();
 if(sub)await sub.unsubscribe();
 notice('Notifications désactivées.');return notifications();
}
function openPushRoute(){
 if(!Accounts.loggedIn()||!state||session)return;
 const hash=location.hash;
 if(!hash.startsWith('#push='))return;
 let target;try{target=JSON.parse(decodeURIComponent(hash.slice(6)));}catch(_){return;}
 history.replaceState(null,'',location.pathname+location.search);
 const p=state.profiles.find(x=>x.id===target.profileId);
 if(p&&state.activeProfileId!==p.id){state.activeProfileId=p.id;save(false);}
 if(target.route==='astro'){page='astro';astroPeriod='daily';render();refreshAstrology();}
 else if(target.route==='reflection'||target.route==='home'){page='home';render();if(target.route==='reflection')$('.reflection-card')?.scrollIntoView({block:'center'});}
 else if(typeof target.route==='string'&&target.route.startsWith('pose:')){page='yoga';yogaTab='postures';render();poseModal(target.route.slice(5));}
 else if(typeof target.route==='string'&&target.route.startsWith('sequence:')){page='yoga';yogaTab='seances';routineFilter='Tous';render();$('.salutations-section')?.scrollIntoView({block:'start'});}
}
window.addEventListener('hashchange',openPushRoute);
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',e=>{
 if(e.data?.type!=='sichosana-push-route')return;
 history.replaceState(null,'',location.pathname+location.search+'#push='+encodeURIComponent(JSON.stringify(e.data.target||{route:'home'})));
 if(session){notice('Un rappel est disponible après ta séance.');return;}
 openPushRoute();
});
async function handle(action,value){
 if(action==='mark-voice'){
  if(!/^[a-z0-9_-]+$/.test(value))return;
  const ids=voiceMarks(),remove=ids.includes(value);
  try{localStorage.setItem(markKey(),JSON.stringify(remove?ids.filter(id=>id!==value):[value,...ids]));}
  catch{return notice('Impossible de conserver ce repère sur cet appareil.');}
  if(session){
   const btn=$('.voice-mark');
   if(btn?.dataset.value===value)btn.outerHTML=markButton(value);
  }else render();
  return notice(remove?'Repère retiré.':'Consigne marquée dans Profil · Prononciations à revoir.');
 }
 if(action==='check-version')return checkVersion();
 if(action==='page'){if(session)abortSession();page=value;render();if(page==='profile'||page==='admin')checkVersion();if(page==='admin')await Accounts.refreshAdmin();if(page==='astro'||page==='home'){astroPeriod=page==='home'?'daily':astroPeriod;refreshAstrology();}window.scrollTo(0,0);return;}
 if(action==='yoga-tab'){yogaTab=value;render();return;}
  if(action==='routine-filter'){routineFilter=value;render();return;}
 if(action==='pose-filter'){poseFilter=value;render();return;}
 if(action==='med-filter'){meditationFilter=value;render();return;}
 if(action==='med-level'){profile().meditationStyle=value;touch();render();return;}
 if(action==='practice-mode'){profile().practiceMode=value;delete profile().dailyChoice;touch();render();return;}
 if(action==='theme'){profile().theme=value;touch();render();return;}
 if(action==='select-program'){profile().selectedProgram=value;touch();render();return;}
 if(action==='favorite'){const list=profile().favorites;profile().favorites=list.includes(value)?list.filter(x=>x!==value):[...list,value];touch();render();return;}
 if(action==='learn-prep')return startLearning(value,'prep');
 if(action==='learn-access')return startLearning(value,'access');
 if(action==='learn-pose')return startLearning(value);
 if(action==='switch-variant')return switchStepVariant();
 if(action==='workshop')return startWorkshop(value);
 if(action==='start-yoga')return startSession('yoga',value);
 if(action==='start-med')return startSession('meditate',value);
 if(action==='start-kids'){yogaTab='enfants';return startSession('kids',value);}
 if(action==='pose')return poseModal(value);
  if(action==='toggle-mastery'){const p=profile();p.masteredPoseStatus||={};p.masteredPoseStatus[value]={mastered:!isMastered(value),at:Date.now()};if(p.masteredPoseStatus[value].mastered){p.poseVariantStatus||={};p.poseVariantStatus[value]={variant:'full',at:Date.now()};}else{p.poseVariantStatus||={};p.poseVariantStatus[value]={variant:'easy',at:Date.now()};}touch();render();return poseModal(value);}
 if(action==='close')return closeModal();
 if(action==='pause'){if(session){session.running=!session.running;session.last=Date.now();if(!session.running){stopAudio();releaseAwake();}else{session.spoken=-1;keepAwake();}render();if(session.running)announceStep();}return;}
 if(action==='previous-step'||action==='next-step'){if(session){const idx=stepIndex(session),next=action==='previous-step'?Math.max(0,idx-1):idx+1;if(session.type==='kids')return advanceKids(next);if(next>=session.steps.length)return finishSession(false);session.variantSetup=null;session.elapsed=next===0?0:stepBoundary(session,next-1)+0.001;session.last=Date.now();session.spoken=-1;if(session.running)announceStep();else{stopAudio();$('#main').innerHTML=sessionPage();}}return;}
 if(action==='finish')return finishSession(false);
 if(action==='reveal-sleep-end'){if(session?.closing){session.closing.revealed=true;render();}return;}
 if(action==='close-completed')return closeCompleted();
 if(action==='cancel-session')return abortSession();
 if(action==='add-profile'){const name=prompt('Nom du nouveau profil :');if(name&&name.trim()){const p=defaultProfile();p.name=name.trim().slice(0,50);state.profiles.push(p);state.activeProfileId=p.id;save();render();}return;}
 if(action==='select-profile'){state.activeProfileId=value;save(false);render();return;}
 if(action==='save-name'){profile().name=($('#profile-name')?.value||'Mon espace').trim().slice(0,50)||'Mon espace';touch();render();return;}
 if(action==='export')return exportData();
 if(action==='import')return $('#import-json')?.click();
 if(action==='cache-voice')return cacheVoicePack();
 if(action==='refresh-astro')return refreshAstrology();
 if(action==='astro-period'){astroPeriod=value;astrologyLive=null;render();refreshAstrology();return;}
 if(action==='replay-voice'){if(session?.closing)return replayClosing();if(session)return playVoice(activeClip(session));return;}
 if(action==='notifications')return notifications();
 if(action==='push-off')return disablePush();
 if(action==='push-test'){const r=await Accounts.api('push/test',{method:'POST',body:JSON.stringify({deviceId:pushDevice()})});return notice(r.sent?'Notification de test envoyée au service push.':'Envoi de test échoué. Vérifie les autorisations.');}
}
/* iOS : les sélecteurs se pilotent au toucher ou à la souris par glissement,
   en plus du clic, sans bloquer le défilement vertical ni le clavier. */
let activeSlider=null, suppressSegmentClickUntil=0;
document.addEventListener('pointerdown',e=>{
 const group=e.target.closest('.sliding-segment');
 if(!group||!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0))return;
 const box=group.getBoundingClientRect();
 activeSlider={group,id:e.pointerId,startX:e.clientX,lastX:e.clientX,
   width:box.width,left:box.left,dragged:false,previous:group.style.getPropertyValue('--index')};
 // Ne pas capturer un simple tap : Safari / Chromium doivent continuer
 // à adresser le clic à leur bouton, pas au conteneur du segment.
});
document.addEventListener('pointermove',e=>{
 const current=activeSlider;
 if(!current||e.pointerId!==current.id)return;
 current.lastX=e.clientX;
 if(Math.abs(e.clientX-current.startX)<8&&!current.dragged)return;
 if(!current.dragged){
   current.dragged=true;
   current.group.setPointerCapture?.(e.pointerId);
 }
 const count=current.group.querySelectorAll('button').length;
 const index=Math.min(count-1,Math.max(0,Math.floor((e.clientX-current.left)/current.width*count)));
 current.group.style.setProperty('--index',index);
});
document.addEventListener('pointerup',e=>{
 const current=activeSlider;
 if(!current||e.pointerId!==current.id)return;
 activeSlider=null;
 if(!current.dragged)return;
 const buttons=[...current.group.querySelectorAll('button')];
 const index=Math.min(buttons.length-1,Math.max(0,Math.floor((e.clientX-current.left)/current.width*buttons.length)));
 const button=buttons[index];
 if(!button||button.disabled)return;
 suppressSegmentClickUntil=Date.now()+300;
 e.preventDefault();
 Promise.resolve(handle(button.dataset.action,button.dataset.value||'')).catch(err=>notice(err.message));
});
document.addEventListener('pointercancel',e=>{
 if(activeSlider?.id!==e.pointerId)return;
 activeSlider.group.style.setProperty('--index',activeSlider.previous);
 activeSlider=null;
});
document.addEventListener('click',e=>{
 if(Date.now()<suppressSegmentClickUntil&&e.target.closest('.sliding-segment')){
  e.preventDefault();e.stopImmediatePropagation();
 }
},true);
document.addEventListener('click',(e)=>{
 const accountButton=e.target.closest('[data-account]');
 if(accountButton){e.preventDefault();Promise.resolve(Accounts.onAction(accountButton.dataset.account,accountButton)).catch(err=>notice(err.message));return;}
 const target=e.target.closest('[data-action]');if(!target)return;e.preventDefault();
 Promise.resolve(handle(target.dataset.action,target.dataset.value||'')).catch(err=>notice(err.message));
});
document.addEventListener('submit',(e)=>{
 if(e.target.id==='push-form'){e.preventDefault();enablePush(e.target).catch(err=>notice(err.message));return;}
 const form=e.target.closest('form[data-account-form]');if(!form)return;
 e.preventDefault();Accounts.onSubmit(form).catch(err=>notice(err.message));
});
document.addEventListener('change',async(e)=>{
 if(e.target.id==='daily-goal'||e.target.id==='daily-duration'){
   if(e.target.id==='daily-goal')profile().dailyGoal=e.target.value;
   else profile().dailyDuration=Number(e.target.value);
   delete profile().dailyChoice;touch();render();
 }
 if(e.target.id==='zodiac'||e.target.id==='astro-sign'){profile().zodiac=e.target.value;astrologyLive=null;touch();render();refreshAstrology();}
 if(e.target.id==='import-json'){
  const file=e.target.files?.[0];if(!file)return;
  try{if(file.size>2_000_000)throw Error('Fichier trop volumineux.');ingest(JSON.parse(await file.text()));notice('Sauvegarde importée et fusionnée.');}catch(err){notice('Import impossible : '+err.message);}
 }
});
document.addEventListener('error',e=>{
 const target=e.target;
 if(target instanceof HTMLImageElement && (target.hasAttribute('data-compatible-image')||target.hasAttribute('data-pose-image'))){
  if(target.dataset.fallback&&!target.dataset.fallbackUsed){
   target.dataset.fallbackUsed='1';target.src=target.dataset.fallback;return;
  }
  const span=document.createElement('span');
  span.className='pose-missing';span.textContent='Illustration indisponible';
  if(target.parentNode)target.parentNode.replaceChild(span,target);
 }
},true);
window.addEventListener('online',()=>{render();autoSync(true);refreshAstrology();});
window.addEventListener('offline',render);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){autoSync(true);keepAwake();}});
async function init(){
 try{
  db=await openDB();
  Accounts.configure({
   read:dbRead,write:dbWrite,render,notice,
   enter:async user=>{
    state=await dbRead('account:'+user.id)||initialState();
    if(!state.profiles?.length)state=initialState();
    page='home';render();
    if(!user.mustChangePassword){await autoSync(true);refreshAstrology();openPushRoute();}
   },
   welcome:async user=>{
    const key='welcome:'+user.id;
    if(await dbRead(key))return;
    await dbWrite(key,true);
    modal='<div class="modal welcome-modal" role="dialog" aria-modal="true" aria-label="Bienvenue dans SichoSana">'+
     '<button class="icon-btn modal-close" data-action="close" aria-label="Fermer">×</button>'+
     '<div class="eyebrow">Bienvenue dans ton espace</div>'+
     '<h2>Un instant rien qu’à toi</h2><p>Bienvenue, '+escapeHTML(user.pseudo)+'.</p>'+
     '<p>Ici, chaque respiration ouvre un espace pour ralentir, te retrouver et t’offrir un instant rien qu’à toi.</p>'+
     '<p>Prends le temps d’explorer, d’écouter ton corps et de cultiver ton propre rythme.</p>'+
     '<p class="welcome-signature">Avec douceur,<br>L’équipe de SichoSana</p>'+
     '<button class="primary" data-action="close">Découvrir mon espace</button></div>';
    renderModal();
   },
   exit:async()=>{clearTimeout(syncTimer);if(session)abortSession();state=null;page='home';}
  });
  const data=await Promise.all([fetch('/data/yoga.json').then(r=>{if(!r.ok)throw Error('Yoga indisponible');return r.json();}),fetch('/data/meditations.json').then(r=>{if(!r.ok)throw Error('Méditations indisponibles');return r.json();}),fetch('/data/programs.json').then(r=>{if(!r.ok)throw Error('Programmes indisponibles');return r.json();})]);
  yoga=data[0];yoga.poses.push(...(yoga.advancedPoses||[]));meditations=data[1];programs=data[2];
   try{const q=await fetch('/data/pose-guidance.json');if(q.ok){const j=await q.json();if(j?.schemaVersion===1&&j?.poses)poseGuidance=j;}}catch(e){}
  try{
   const r=await fetch('/api/v1/public-config',{cache:'no-store'});
   if(r.ok){const d=await r.json();donationUrl=typeof d.donationUrl==='string'&&d.donationUrl.startsWith('https://')?d.donationUrl:null;}
  }catch(e){donationUrl=null;}
  try{
    const q=await fetch('/data/original-art.json');
    if(q.ok){const d=await q.json();if(Array.isArray(d.files))originalArt=d;}
    // Le manifeste vérifié à la livraison est la référence. Une API indisponible
    // ne doit pas masquer les images déjà présentes dans le cache ou sur le NAS.
    originalBundleReady=originalArt.status==='published-58-canonical-assets-73-references'&&originalArt.files?.length===73&&originalArt.expectedPhysicalFiles===58;
  }catch(e){
    // Le manifeste livré est versionné et mis en cache avec la PWA.
    // Hors ligne, conserver les originaux déjà mis en cache, sans réintroduire les anciens dessins.
    originalBundleReady=originalArt.status==='published-58-canonical-assets-73-references'&&originalArt.files?.length===73&&originalArt.expectedPhysicalFiles===58;
  }
   try{const q=await fetch('/data/advanced-art.json');if(q.ok){const d=await q.json();if(d.schemaVersion===1&&d.files)advancedArt=d;}}catch(_){}
   try{const q=await fetch('/data/variant-art.json');if(q.ok)variantArt=await q.json();}catch(_){}
   try{const q=await fetch('/data/pose-media.json');if(q.ok){const d=await q.json();if(Array.isArray(d.photos))poseMedia=d;}}catch(e){}
  try{const q=await fetch('/data/transitions.json');if(q.ok)transitions=await q.json();}catch(_){}
   try{const q=await fetch('/data/reflections.json');if(q.ok){const v=await q.json();if(Array.isArray(v.reflections)&&v.reflections.length>=400)reflections=v;}}catch(e){}
  try{
      const q=await fetch('/data/salutations.json');
      if(!q.ok)throw Error('Catalogue des salutations indisponible');
      const d=await q.json();
      if(d.schemaVersion!==1||!Array.isArray(d.routines)||d.routines.length!==2)throw Error('Catalogue des salutations invalide');
      salutations=d;
      const ids=new Set(yoga.poses.map(p=>p.id));
      yoga.poses.push(...d.extraPoses.filter(p=>!ids.has(p.id)));
      yoga.routines.push(...d.routines.filter(r=>!yoga.routines.some(p=>p.id===r.id)));
      yoga.routines.push(...(yoga.sequences||[]).filter(r=>!yoga.routines.some(p=>p.id===r.id)));
    }catch(e){console.warn('Salutations :',e.message);}
   try{const frozen=await fetch('/data/yoga-api-library.json');if(frozen.ok){const items=(await frozen.json()).poses||[];const ids=new Set(yoga.poses.map(p=>p.id));yoga.poses.push(...items.filter(p=>!ids.has(p.id)));}}catch(err){} // catalogue local, accessible même sans serveur
  try{const r=await fetch('/api/v1/poses');if(r.ok){const extra=(await r.json()).poses||[];const ids=new Set(yoga.poses.map(p=>p.id));yoga.poses.push(...extra.filter(p=>!ids.has(p.id)));}}catch(err){} // bibliothèque préchargée disponible hors réseau
  voiceManifest().catch(()=>{});
   await Accounts.resume();
  render();
  if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).catch(()=>{});
 }catch(err){$('#main').innerHTML='<div class="attention"><h2>Initialisation impossible</h2><p>'+escapeHTML(err.message)+'</p><p>Vérifie la connexion initiale et le stockage de ton appareil.</p></div>';}
}
init();
