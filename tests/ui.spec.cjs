const {test,expect}=require('@playwright/test');
const url='http://127.0.0.1:8080/';
const ADMIN={pseudo:'Sicho',password:'TestAdminPassword2026!'};

async function signIn(page,pseudo=ADMIN.pseudo,password=ADMIN.password){
 await page.goto(url);
 await expect(page.getByRole('heading',{name:'Prendre un moment pour moi'})).toBeVisible();
 await page.locator('input[name="pseudo"]').fill(pseudo);
 await page.locator('input[name="password"]').fill(password);
 await page.getByRole('button',{name:'Me connecter'}).click();
 await expect(page.getByRole('heading',{name:'Un moment pour soi'})).toBeVisible({timeout:15000});
 await page.locator('.welcome-modal').waitFor({state:'visible',timeout:2500}).catch(()=>{});
 if(await page.locator('.welcome-modal').isVisible())await page.locator('.welcome-modal [data-action="close"]').first().click();
}

test('iPhone: inscription non affichée après connexion, yoga et progression',async({page,context})=>{
 await page.setViewportSize({width:390,height:844});
 await signIn(page);
 await expect(page.locator('.bottom-nav')).toBeVisible();
 await expect(page.locator('.bottom-nav .nav-link')).toHaveCount(5);
 await expect(page.locator('.bottom-nav [data-value="admin"]')).toHaveCount(0);
 const navHeight=await page.locator('.bottom-nav').evaluate(n=>n.getBoundingClientRect().height);
 expect(navHeight).toBeLessThan(110);
 await expect(page.locator('.sidebar')).toBeHidden();
 const expectedRoutine=await page.locator('.hero h2').innerText();
 await expect(page.locator('.hero [data-action="start-yoga"]')).not.toHaveAttribute('data-value',/salutation-/);
 await page.locator('.hero [data-action="start-yoga"]').click();
 await expect(page.locator('#countdown')).toBeVisible();
 await expect(page.locator('.audio-replay')).toBeVisible();
 await page.locator('.audio-replay').click();
 await expect(page.locator('#audio-label')).toContainText('Voix guidée active',{timeout:15000});
 await page.locator('[data-action="pause"]').click();
 await expect(page.locator('[data-action="pause"]')).toContainText('Reprendre');
 await page.locator('[data-action="pause"]').click();
 await page.locator('[data-action="finish"]').click();
 await page.locator('[data-action="close-completed"]').click();
 await page.locator('.bottom-nav [data-value="profile"]').click();
 await expect(page.locator('.history-list')).toContainText(expectedRoutine);
 await expect(page.getByRole('heading',{name:'Synchronisation NAS'})).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Ouvrir l’administration'})).toBeVisible();
 await page.getByRole('button',{name:'Ouvrir l’administration'}).click();
 await expect(page.getByRole('heading',{name:'Administration'})).toBeVisible();
 await expect(page.locator('.admin-user')).toHaveCount(1);
 await page.screenshot({path:'screenshots/iphone.png',fullPage:true});
 await page.evaluate(()=>navigator.serviceWorker.ready);
 await context.setOffline(true);
 await page.reload();
 await expect(page.locator('.bottom-nav')).toBeVisible({timeout:15000});
});

test('iPad: composition adaptée et 3 niveaux de méditation',async({page})=>{
 await page.setViewportSize({width:834,height:1112});
 await signIn(page);
 await expect(page.locator('.bottom-nav')).toBeVisible();
 await expect(page.locator('.sidebar')).toBeHidden();
 await expect(page.locator('.home-desktop-layout')).toBeVisible();
 await page.locator('.bottom-nav [data-value="meditate"]').click();
 await expect(page.getByRole('heading',{name:'Méditation'})).toBeVisible();
 await expect(page.locator('.meditation-levels button')).toHaveCount(3);
 await page.screenshot({path:'screenshots/ipad.png',fullPage:true});
});

test('ordinateur: admin, multi-profils et thème',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 await signIn(page);
 await expect(page.locator('.sidebar')).toBeVisible();
 await expect(page.locator('.bottom-nav')).toBeHidden();
 await page.locator('.sidebar [data-value="profile"]').click();
 page.on('dialog',d=>d.accept('Compte de test'));
 await page.locator('[data-action="add-profile"]').click();
 await expect(page.locator('.profile-option.active')).toContainText('Compte de test');
 await page.locator('[data-action="theme"][data-value="horizon"]').click();
 await expect(page.locator('html')).toHaveAttribute('data-theme','horizon');
 await page.locator('.sidebar [data-value="admin"]').click();
 await expect(page.getByRole('heading',{name:'Administration'})).toBeVisible();
 await expect(page.locator('.admin-user')).toHaveCount(1);
 await page.screenshot({path:'screenshots/desktop.png',fullPage:true});
});

test('inscription puis approbation admin et connexion insensible à la casse',async({browser})=>{
 const c1=await browser.newContext(),c2=await browser.newContext();
 try{
  const applicant=await c1.newPage(),admin=await c2.newPage();
  await applicant.goto(url);
  await applicant.getByRole('button',{name:'M’inscrire'}).click();
  await applicant.locator('input[name="pseudo"]').fill('ZénitudeTest');
  await applicant.locator('input[name="email"]').fill('zenitude@example.test');
  await applicant.locator('input[name="password"]').fill('UnMotDePasseLong2026!');
  await applicant.getByRole('button',{name:'Demander mon inscription'}).click();
  await expect(applicant.getByText('Ta demande a bien été reçue')).toBeVisible();
  await signIn(admin);
  await admin.locator('.sidebar [data-value="admin"]').click();
  await expect(admin.locator('.admin-user')).toHaveCount(2);
  await admin.locator('.admin-user').filter({hasText:'ZénitudeTest'}).getByRole('button',{name:'Valider'}).click();
  await expect(admin.locator('.admin-user').filter({hasText:'ZénitudeTest'})).toContainText('active');
  await applicant.getByRole('button',{name:'Revenir à la connexion'}).click();
  await applicant.locator('input[name="pseudo"]').fill('zÉNITUDEtest');
  await applicant.locator('input[name="password"]').fill('UnMotDePasseLong2026!');
  await applicant.getByRole('button',{name:'Me connecter'}).click();
  await expect(applicant.getByRole('heading',{name:'Un moment pour soi'})).toBeVisible();
  await expect(applicant.locator('.welcome-modal')).toBeVisible();
 }finally{await Promise.allSettled([c1.close(),c2.close()]);}
});

test('synchronisation de tous les profils sans réglage NAS',async({browser})=>{
 const c1=await browser.newContext({viewport:{width:1280,height:900}}),
       c2=await browser.newContext({viewport:{width:1280,height:900}});
 try{
  const a=await c1.newPage(),b=await c2.newPage();
  await signIn(a);await signIn(b);
  await a.locator('.sidebar [data-value="profile"]').click();
  a.on('dialog',d=>d.accept('Profil synchronisé'));
  await a.locator('[data-action="add-profile"]').click();
  await expect(a.locator('.profile-options')).toContainText('Profil synchronisé');
  await expect.poll(async()=>{
   const r=await a.evaluate(async()=>{
    const m=await import('/auth.js');
    const z=await m.api('account/snapshot');return z.data?.profiles?.length||0;
   });return r;
  },{timeout:16000}).toBeGreaterThanOrEqual(2);
  await b.reload();
  await b.locator('.sidebar [data-value="profile"]').click();
  await expect(b.locator('.profile-options')).toContainText('Profil synchronisé',{timeout:16000});
  await expect(b.locator('#sync-code')).toHaveCount(0);
 }finally{await Promise.allSettled([c1.close(),c2.close()]);}
});


test('audio Safari: réponses partielles 206 conservées avec le service worker et offline',async({page})=>{
 await page.goto(url);
 await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
 await page.reload();
 await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller),{timeout:12000}).toBe(true);
 const file='/voice/vivienne-fr-v2/pose_balasana.mp3';
 const result=await page.evaluate(async file=>{
  const full=await fetch(file,{cache:'no-store'});
  if(!full.ok)throw new Error('MP3 manquant : '+full.status);
  const bytes=await full.arrayBuffer();
  // Installation du fichier entier dans le cache hors ligne par l'utilisateur.
  const cache=await caches.open('sichosana-vivienne-test');
  await cache.put(file,new Response(bytes,{status:200,headers:{'Content-Type':'audio/mpeg'}}));
  const part=await fetch(file,{headers:{Range:'bytes=0-63'}});
  const data=await part.arrayBuffer();
  const suffix=await fetch(file,{headers:{Range:'bytes=-32'}});
  const data2=await suffix.arrayBuffer();
  return {code:part.status,length:data.byteLength,
    contentRange:part.headers.get('Content-Range'),
    accepts:part.headers.get('Accept-Ranges'),
    suffixCode:suffix.status,suffixLength:data2.byteLength,
    supported:document.createElement('audio').canPlayType('audio/mpeg')};
 },file);
 expect(result.code).toBe(206);
 expect(result.length).toBe(64);
 expect(result.contentRange).toMatch(/^bytes 0-63\/\d+$/);
 expect(result.accepts).toBe('bytes');
 expect(result.suffixCode).toBe(206);
 expect(result.suffixLength).toBe(32);
 expect(result.supported).not.toBe('');
});


test('iPhone: onglets yoga et sélecteur glassy au doigt',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await signIn(page);
 await page.locator('.bottom-nav [data-value="yoga"]').click();
 const tabs=page.locator('.yoga-tabs.sliding-segment');
 await expect(tabs).toBeVisible();
 await expect(tabs.locator('button[role="tab"]')).toHaveCount(3);
 await tabs.locator('[data-value="postures"]').click();
 await expect(page.locator('.pose-list .pose-item')).toHaveCount(25);
 await tabs.locator('[data-value="seances"]').click();
 await expect(page.locator('.routine-card')).not.toHaveCount(0);
 const slider=page.locator('.yoga-practice-modes.sliding-segment');
 await expect(slider).toBeVisible();
 const box=await slider.boundingBox();
 await page.mouse.move(box.x+box.width/6,box.y+box.height/2);
 await page.mouse.down();
 await page.mouse.move(box.x+box.width*5/6,box.y+box.height/2,{steps:7});
 await page.mouse.up();
 await expect(page.locator('.yoga-practice-modes [data-value="complete"]')).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('.yoga-practice-modes')).toHaveAttribute('style',/--index:2/);
 await page.screenshot({path:'screenshots/yoga-iphone-glassy.png',fullPage:true});
});


test('salutations: noms corrects, déverrouillage après maîtrise déclarée, variante cobra',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await signIn(page);
 await page.locator('.bottom-nav [data-value="yoga"]').click();
 await expect(page.locator('.salutation-card')).toHaveCount(5);
 const sun=page.locator('.salutation-card').filter({hasText:'Salutation au soleil A'});
 const moon=page.locator('.salutation-card').filter({hasText:'Salutation à la lune'});
 await expect(sun).toContainText('0 / 7 postures');
 await expect(moon).toContainText('0 / 8 postures');
 const prereqs=['tadasana','urdhva-hastasana','uttanasana','ardha-uttanasana','phalakasana','bhujangasana','adho-mukha'];
 for(const poseId of prereqs){
  await page.locator('.salutation-card').filter({hasText:'Salutation au soleil A'}).locator('[data-action="pose"][data-value="'+poseId+'"]').click();
  await page.locator('.pose-modal [data-action="toggle-mastery"]').click();
  await page.locator('.pose-modal [data-action="close"]').click();
 }
 await expect(sun).toContainText('7 / 7 postures');
 await sun.getByRole('button',{name:'Commencer l’enchaînement'}).click();
 await expect(page.locator('.session')).toBeVisible();
 await expect(page.locator('.session')).toContainText('Salutation au soleil A');
 await expect(page.locator('.session')).toContainText('Étape 1 sur 12');
 await page.locator('[data-action="finish"]').click();
 await page.locator('[data-action="close-completed"]').click();
 await expect(moon).toContainText('1 / 8 postures'); // Montagne maîtrisée vaut aussi pour la Lune.
});


test('salutations: maîtrise par profil synchronisée et révocable entre deux appareils',async({browser})=>{
 test.setTimeout(90000);
 const c1=await browser.newContext({viewport:{width:1280,height:900}});
 const c2=await browser.newContext({viewport:{width:1280,height:900}});
 const name='Recette salutations '+Date.now();
 try{
  const a=await c1.newPage(),b=await c2.newPage();
  await signIn(a);await signIn(b);
  await a.locator('.sidebar [data-value="profile"]').click();
  a.once('dialog',d=>d.accept(name));
  await a.locator('[data-action="add-profile"]').click();
  await expect(a.locator('.profile-options')).toContainText(name);
  await a.locator('.sidebar [data-value="yoga"]').click();
  await a.locator('.salutation-card').filter({hasText:'Salutation au soleil A'})
    .locator('[data-action="pose"][data-value="tadasana"]').click();
  await a.locator('.pose-modal [data-action="toggle-mastery"]').click();
  await a.locator('.pose-modal [data-action="close"]').click();
  await expect.poll(async()=>{
   return a.evaluate(async name=>{
    const {api}=await import('/auth.js');
    const s=await api('account/snapshot');
    return s.data?.profiles?.find(p=>p.name===name)?.masteredPoseStatus?.tadasana?.mastered;
   },name);
  },{timeout:16000}).toBe(true);
  await b.reload();
  await b.locator('.sidebar [data-value="profile"]').click();
  await expect(b.locator('.profile-options')).toContainText(name);
  await b.locator('.profile-option').filter({hasText:name}).click();
  await b.locator('.sidebar [data-value="yoga"]').click();
  await expect(b.locator('.salutation-card').filter({hasText:'Salutation au soleil A'})).toContainText('1 / 7 postures');
  await expect(b.locator('.salutation-card').filter({hasText:'Salutation à la lune'})).toContainText('1 / 8 postures');
  await b.locator('.salutation-card').filter({hasText:'Salutation au soleil A'})
    .locator('[data-action="pose"][data-value="urdhva-hastasana"]').click();
  await expect(b.locator('.pose-modal [data-action="toggle-mastery"]')).toContainText('Je maîtrise');
  await b.locator('.pose-modal [data-action="close"]').click();
  // Une posture non maîtrisée ne débloque jamais une salutation.
  await expect(b.locator('.salutation-card').filter({hasText:'Salutation au soleil A'})
    .getByRole('button',{name:'Commencer l’enchaînement'})).toHaveCount(0);
  // Une posture maîtrisée ne figure plus parmi les prérequis manquants.
  // Révoquer sa maîtrise depuis la bibliothèque, comme un véritable utilisateur.
  await b.locator('[data-action="yoga-tab"][data-value="postures"]').click();
  await b.locator('.pose-list [data-action="pose"][data-value="tadasana"]').click({timeout:10000});
  await expect(b.locator('.pose-modal [data-action="toggle-mastery"]')).toHaveText('À retravailler');
  await b.locator('.pose-modal [data-action="toggle-mastery"]').click();
  await b.locator('.pose-modal [data-action="close"]').click();
  await expect.poll(async()=>{
   return b.evaluate(async name=>{
    const {api}=await import('/auth.js');
    const s=await api('account/snapshot');
    return s.data?.profiles?.find(p=>p.name===name)?.masteredPoseStatus?.tadasana?.mastered;
   },name);
  },{timeout:16000}).toBe(false);
  await a.reload();
  await a.locator('.sidebar [data-value="profile"]').click();
  await expect(a.locator('.profile-options')).toContainText(name);
  await a.locator('.profile-option').filter({hasText:name}).click();
  await a.locator('.sidebar [data-value="yoga"]').click();
  await expect(a.locator('.salutation-card').filter({hasText:'Salutation au soleil A'})).toContainText('0 / 7 postures');
  await expect(a.locator('.salutation-card').filter({hasText:'Salutation à la lune'})).toContainText('0 / 8 postures');
 }finally{await c1.close();await c2.close();}
});

test('v231: séance compacte et lecteur unique, transition automatique',async({page})=>{
 await page.setViewportSize({width:390,height:664});
 await page.addInitScript(()=>{
  const original=HTMLMediaElement.prototype.play;
  window.__players=[];window.__plays=[];
  HTMLMediaElement.prototype.play=function(){if(!window.__players.includes(this))window.__players.push(this);window.__plays.push(this.src);return original.call(this);};
 });
 await signIn(page);
 await page.locator('#bottomnav [data-value="yoga"]').click();
 await page.locator('.yoga-practice-modes [data-value="douce"]').click();
 await page.clock.install();
 await page.locator('[data-action="start-yoga"][data-value="detente"]').first().click();
 await expect(page.locator('#step-countdown')).toBeVisible();
 await expect(page.locator('#bottomnav')).toBeHidden();
 const picture=page.locator('.session-pose-image img');
 await expect(picture).toBeVisible();
 await expect.poll(()=>picture.evaluate(n=>n.complete&&n.naturalWidth>0)).toBe(true);
 const sizing=await picture.evaluate(n=>{const r=n.getBoundingClientRect(),p=n.parentElement.getBoundingClientRect();return {contained:r.bottom<=p.bottom+1&&r.top>=p.top-1&&r.width<=p.width+1,fit:getComputedStyle(n).objectFit};});
 expect(sizing).toEqual({contained:true,fit:'contain'});
 const controls=await page.locator('.session-controls').boundingBox();
 expect(controls.y+controls.height).toBeLessThanOrEqual(665);
 const before=await page.evaluate(()=>window.__plays.length);
 const stepText=await page.locator('#step-countdown').textContent();
 const [min,sec]=stepText.split(':').map(Number);
 // Simule le temps écoulé sans générer de geste utilisateur.
 await page.clock.fastForward((min*60+sec+2)*1000);
 await expect.poll(()=>page.evaluate(()=>window.__plays.length)).toBeGreaterThan(before);
 expect(await page.evaluate(()=>window.__players.length)).toBe(1);
 // Le premier compteur indique la préparation (20 s), pas la posture entière.
 await expect(page.locator('.practice-heading .pill')).toContainText('Étape 1 sur');
 await expect(page.locator('[data-action="previous-step"]')).toBeDisabled();
 const holdText=await page.locator('#step-countdown').textContent();
 const [holdMin,holdSec]=holdText.split(':').map(Number);
 const beforeNext=await page.evaluate(()=>window.__plays.length);
 await page.clock.fastForward((holdMin*60+holdSec+2)*1000);
 await expect(page.locator('.practice-heading .pill')).toContainText('Étape 2 sur');
 await expect.poll(()=>page.evaluate(()=>window.__plays.length)).toBeGreaterThan(beforeNext);
 expect(await page.evaluate(()=>window.__players.length)).toBe(1);
 await expect(page.locator('[data-action="previous-step"]')).toBeEnabled();
 await page.locator('[data-action="previous-step"]').click();
 await expect(page.locator('.practice-heading .pill')).toContainText('Étape 1 sur');
 await page.locator('[data-action="cancel-session"]').click();
 await expect(page.locator('#bottomnav')).toBeVisible();
});

test('v231: image entière, commandes visibles, chronos et version',async({page})=>{
 test.setTimeout(60000);
 for(const size of [{width:768,height:1024},{width:1440,height:900}]){
  await page.setViewportSize(size);
  if(!await page.locator('.hero [data-action="start-yoga"]').isVisible())await signIn(page);
  await page.locator('.hero [data-action="start-yoga"]').click();
  await expect(page.locator('#step-countdown')).toBeVisible();
  await expect(page.locator('#countdown')).toBeVisible();
  const controls=await page.locator('.session-controls').boundingBox();
  expect(controls.y+controls.height).toBeLessThanOrEqual(size.height+1);
  await expect(page.locator('.session-pose-image img')).toHaveCSS('object-fit','contain');
  await page.screenshot({path:'screenshots/v231-session-'+size.width+'.png'});
  await page.locator('[data-action="cancel-session"]').click();
  await page.locator(size.width>=1200?'#sidebar [data-value="home"]':'#bottomnav [data-value="home"]').click().catch(async()=>{await page.locator('#sidebar [data-value="home"]').click();});
 }
 await test.step('Version interface et serveur, zoom accidentel bloqué',async()=>{
 await page.setViewportSize({width:390,height:664});
 await page.locator('#bottomnav [data-value="profile"]').click();
 await expect(page.locator('#ui-version')).toContainText('2.3.2');
 await expect(page.locator('#server-version')).toContainText('2.3.2');
 await expect(page.locator('meta[name="viewport"]')).toHaveAttribute('content',/user-scalable=no/);
 expect(await page.locator('body').evaluate(n=>getComputedStyle(n).touchAction)).toMatch(/pan-x.*pan-y|pan-y.*pan-x/);
 });
});

test('v231: une posture par étape, adaptation immédiate et mémorisée',async({page})=>{
 await page.setViewportSize({width:390,height:664});
 await signIn(page);
 await page.locator('#bottomnav [data-value="yoga"]').click();
 await page.locator('.yoga-practice-modes [data-value="complete"]').click();
 const button=page.locator('[data-action="start-yoga"][data-value="eveil-doux"]').first();
 await button.click();
 const catalog=await page.evaluate(async()=>await (await fetch('/data/yoga.json')).json());
 const count=catalog.routines.find(x=>x.id==='eveil-doux').poseIds.length;
 await expect(page.locator('.practice-heading .pill')).toContainText('Étape 1 sur '+count);
 const initial=await page.locator('.practice-instructions h2').textContent();
 await page.locator('[data-action="switch-variant"]').click();
 await expect(page.locator('.practice-instructions h2')).toHaveText(initial+' · version douce');
 await expect(page.locator('.practice-heading .pill')).toContainText('Étape 1 sur '+count);
 await page.locator('[data-action="next-step"]').click();
 await expect(page.locator('.practice-heading .pill')).toContainText('Étape 2 sur '+count);
 await page.locator('[data-action="cancel-session"]').click();
 await button.click();
 await expect(page.locator('.practice-instructions h2')).toHaveText(initial+' · version douce');
 await page.locator('[data-action="switch-variant"]').click();
 await expect(page.locator('.practice-instructions h2')).toHaveText(initial);
 await page.locator('[data-action="cancel-session"]').click();
 await page.locator('.yoga-practice-modes [data-value="douce"]').click();
 await button.click();
 await expect(page.locator('.practice-instructions h2')).toContainText('version douce');
 await expect(page.locator('.practice-heading .pill')).toContainText('Étape 1 sur '+count);
});

test('v231: transitions contextualisées et apprentissage distinct',async({page})=>{
 await page.setViewportSize({width:390,height:664});
 await signIn(page);await page.locator('#bottomnav [data-value="yoga"]').click();
 await page.locator('.yoga-practice-modes [data-value="douce"]').click();
 await page.clock.install();
 await page.locator('[data-action="start-yoga"][data-value="eveil-doux"]').first().click();
 await expect(page.locator('.practice-heading .pill')).toContainText('Étape 1 sur 5');
 const [m,s]=(await page.locator('#step-countdown').textContent()).split(':').map(Number);
 expect(m*60+s).toBeLessThanOrEqual(20);
 await page.clock.fastForward(135000);
 await expect(page.locator('#next-pose-preview')).toBeVisible();
 await page.clock.fastForward(6500);
 await expect(page.locator('.practice-heading .pill')).toContainText('Étape 2 sur 5');
 await expect(page.locator('.transition-label')).toBeVisible();
 await expect(page.locator('.practice-instructions p')).toContainText('quatre pattes');
 await page.clock.fastForward(35000);
 await expect(page.locator('.transition-label')).toHaveCount(0);
 await expect(page.locator('.practice-heading .pill')).toContainText('Étape 2 sur 5');
 await page.locator('[data-action="cancel-session"]').click();
 await page.locator('[data-action="yoga-tab"][data-value="postures"]').click();
 await page.locator('.pose-list [data-action="pose"][data-value="tadasana"]').click();
 await page.locator('[data-action="learn-pose"]').click();
 await expect(page.locator('.practice-heading')).toContainText('Apprentissage guidé');
 await expect(page.locator('.practice-heading .pill')).toContainText('Étape 1 sur 3');
 await page.locator('[data-action="next-step"]').click();
 await expect(page.locator('.practice-instructions h2')).toHaveText('Version douce');
 await page.locator('[data-action="finish"]').click();
 await page.locator('[data-action="close-completed"]').click();
 await expect(page.locator('.pose-modal [data-action="toggle-mastery"]')).toBeVisible();
});

test('v231: nom sanskrit et consigne de maintien différente après transition',async({page})=>{
 await page.setViewportSize({width:390,height:664});await signIn(page);
 await page.locator('#bottomnav [data-value="yoga"]').click();
 await page.locator('.yoga-practice-modes [data-value="douce"]').click();
 await page.clock.install();
 await page.locator('[data-action="start-yoga"][data-value="vinyasa-fluide"]').first().click();
 await expect(page.locator('.pose-sanskrit')).toContainText('Tāḍāsana');
 await page.locator('[data-action="next-step"]').click();
 await expect(page.locator('.pose-sanskrit')).toContainText('Adho Mukha Śvānāsana');
 await expect(page.locator('.session-pose-image img')).toHaveAttribute('src','/media/variants/adho-mukha-easy.png');
 await expect.poll(()=>page.locator('.session-pose-image img').evaluate(n=>n.complete&&n.naturalWidth>0)).toBe(true);
 await expect(page.locator('.transition-label')).toBeVisible();
 const entry=await page.locator('.practice-instructions p').textContent();
 await page.clock.fastForward(45000);
 await expect(page.locator('.transition-label')).toHaveCount(0);
 const hold=await page.locator('.practice-instructions p').textContent();
 expect(hold).not.toBe(entry);expect(hold).toContain('nuque');
 await page.locator('[data-action="switch-variant"]').click();
 await expect(page.locator('.session-pose-image img')).toHaveAttribute('src','/media/original/adho-mukha.png');
 await expect(page.locator('.transition-label')).toContainText('Adaptation');
 await expect(page.locator('.practice-instructions p')).toContainText('paumes au sol');
});

test('v231: horoscope entier, texte courant et date française',async({page})=>{
 await page.setViewportSize({width:390,height:664});
 // Simulate only the external reading, at the browser fetch boundary, so an
 // active service worker cannot bypass the fixture on WebKit. Real provider
 // and server behaviour are verified separately in Python and live diagnostics.
 await page.addInitScript(()=>{
  const originalFetch=window.fetch.bind(window);
  window.__astroMonthlyRequests=0;
  window.fetch=async(input,init)=>{
   const req=new URL(typeof input==='string'?input:input instanceof URL?input.href:input.url,location.href);
   if(req.pathname!=='/api/v1/content/horoscope')return originalFetch(input,init);
   const period=req.searchParams.get('period');
   if(period==='monthly')window.__astroMonthlyRequests++;
   const now=new Date(),date=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
   const key=period==='monthly'?date.slice(0,7):date;
   return new Response(JSON.stringify({available:true,full:true,text:"Première phrase. Deuxième phrase. Troisième phrase complète.\n\nDernier paragraphe sans coupure.",preview:"Première phrase.",sign:req.searchParams.get('sign'),period,periodKey:key,canonicalUrl:"https://sigastra.com/fr/horoscope-du-jour",sourceUrl:"https://sigastra.com/fr/horoscope-du-jour"}),{status:200,headers:{'Content-Type':'application/json'}});
  };
 });
 await signIn(page);
 await page.locator('#bottomnav [data-value="astro"]').click();
 await page.locator('#astro-sign').selectOption('Verseau');
 await page.locator('[data-action="astro-period"][data-value="monthly"]').click();
 await expect.poll(()=>page.evaluate(()=>window.__astroMonthlyRequests)).toBeGreaterThan(0);
 await expect(page.locator('.astro-quote')).toContainText('Dernier paragraphe sans coupure.');
 await expect(page.locator('.astrology-card .pill')).not.toContainText(/\d{4}-\d{2}/);
 expect(parseFloat(await page.locator('.astro-quote').evaluate(n=>getComputedStyle(n).fontSize))).toBeLessThanOrEqual(18);
 await expect(page.locator('head link[data-astro-canonical]')).toHaveAttribute('href','https://sigastra.com/fr/horoscope-du-jour');
 await page.locator('#bottomnav [data-value="home"]').click();
 await expect(page.locator('head link[data-astro-canonical]')).toHaveCount(0);
});

test('v231: couvertures uniques sans diamant et deux séries enfants illustrées',async({page})=>{
 await page.setViewportSize({width:390,height:844});await signIn(page);
 await page.locator('#bottomnav [data-value="yoga"]').click();
 const covers=await page.locator('.session-cover img').evaluateAll(ns=>ns.map(n=>n.getAttribute('src')));
 expect(covers.length).toBe(14);expect(new Set(covers).size).toBe(14);
 expect(covers.every(src=>/^\/media\/(original|advanced|variants)\//.test(src))).toBe(true);
 expect(covers).toContain('/media/advanced/svarga-dvijasana.png');
 await expect(page.locator('.routine-visual span')).toHaveCount(0);
 for(const path of covers){const response=await page.request.get(new URL(path,url).href);expect(response.ok()).toBe(true);}
 await page.locator('[data-action="yoga-tab"][data-value="enfants"]').click();
 await expect(page.locator('.kids-card')).toHaveCount(2);
 const kidCover=page.locator('.kids-cover img').first();
 await expect(kidCover).toHaveCSS('object-fit','contain');
 await expect.poll(()=>kidCover.evaluate(n=>n.complete&&n.naturalWidth>0)).toBe(true);
 await page.clock.install();
 await page.locator('[data-action="start-kids"][data-value="petit-explorateur"]').click();
 await expect(page.locator('.practice-heading')).toContainText('Yoga des petits');
 await expect(page.locator('.session-pose-image img')).toHaveAttribute('src','/media/experience/kid-montagne.webp');
 await expect(page.locator('.practice-instructions h2')).toHaveText('Je grandis');
 await page.clock.fastForward(21000);
 await expect(page.locator('.practice-instructions p')).toContainText('C’est très bien');
 await expect(page.locator('.practice-instructions h2')).toHaveText('Je grandis');
 await page.clock.fastForward(27000);
 await expect(page.locator('.practice-heading .pill')).toHaveText('Étape 1 sur 6');
 await page.locator('[data-action="next-step"]').click();
 await expect(page.locator('.session-pose-image img')).toHaveAttribute('src','/media/experience/kid-soleil.webp');
 await expect(page.locator('.practice-instructions h2')).toHaveText('Bonjour soleil');
 await expect(page.locator('.practice-instructions p')).toContainText('On reste debout');
 await page.clock.fastForward(25000);
 await expect(page.locator('.practice-instructions p')).toContainText('Tu as très bien levé les bras');
 await expect(page.locator('.practice-heading .pill')).toHaveText('Étape 2 sur 6');
 await page.locator('[data-action="pause"]').click();
 await page.clock.fastForward(180000);
 await expect(page.locator('.practice-heading .pill')).toHaveText('Étape 2 sur 6');
 await page.locator('[data-action="pause"]').click();
 await page.clock.fastForward(23000);
 await expect(page.locator('.practice-heading .pill')).toHaveText('Étape 2 sur 6');
 await page.clock.fastForward(3000);
 await expect(page.locator('.practice-heading .pill')).toHaveText('Étape 3 sur 6');
 await expect(page.locator('.practice-instructions h2')).toHaveText('La grande étoile');
 await expect(page.locator('.practice-instructions p')).toContainText('Redescends les bras');
 await page.locator('[data-action="cancel-session"]').click();
 await expect(page.locator('.kids-card')).toHaveCount(2);
});
test('v231: méditations cadencées et même vitesse de lecture',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(()=>{
  const play=HTMLMediaElement.prototype.play;
  window.__medClips=[];
  HTMLMediaElement.prototype.play=function(){window.__medClips.push({src:this.src,rate:this.playbackRate});return play.call(this);};
 });
 await signIn(page);
 await page.locator('#bottomnav [data-value="meditate"]').click();
 await expect(page.locator('.meditation-card')).toHaveCount(41);
 await expect(page.locator('.med-collection')).toHaveCount(10);
 const paths=await page.locator('.meditation-card .session-cover img').evaluateAll(ns=>ns.map(n=>n.getAttribute('src')));
 expect(paths.length).toBe(41);expect(new Set(paths).size).toBe(12);
 for(const path of paths){const response=await page.request.get(new URL(path,url).href);expect(response.ok()).toBe(true);}
 await page.clock.install();
 for(const [level,max] of [['discrete',50],['equilibree',30],['enveloppante',20]]){
  await page.locator('.meditation-levels [data-value="'+level+'"]').click();
  await page.locator('.meditation-card [data-action="start-med"][data-value="sommeil"]').click();
  const first=await page.locator('.practice-heading .pill').textContent();
  const [m,s]=(await page.locator('#step-countdown').textContent()).split(':').map(Number);
  expect(m*60+s).toBeLessThanOrEqual(max);
  await page.clock.fastForward((m*60+s+1)*1000);
  await expect(page.locator('.practice-heading .pill')).not.toHaveText(first);
  await page.locator('[data-action="cancel-session"]').click();
 }
 const clips=await page.evaluate(()=>window.__medClips.filter(x=>x.src.includes('/med_sommeil_')));
 expect(clips.length).toBeGreaterThanOrEqual(6);
 expect(clips.every(x=>x.rate===1&&x.src.includes('/vivienne-fr-v11/'))).toBe(true);
});

test('v231: originaux prioritaires et JPEG seulement en secours',async({page})=>{
 await page.setViewportSize({width:390,height:844});await signIn(page);
 await page.locator('#bottomnav [data-value="yoga"]').click();
 const cover=page.locator('.session-cover img').first();
 await expect(cover).toHaveAttribute('src',/\/media\/original\/.*\.png$/);
 await expect.poll(()=>cover.evaluate(n=>n.complete&&n.naturalWidth>0)).toBe(true);
 await cover.evaluate(n=>n.dispatchEvent(new Event('error')));
 await expect(cover).toHaveAttribute('src',/\/media\/compat\/original\/.*\.jpg$/);
 const imageUrl=await cover.getAttribute('src');
 const response=await page.request.get(new URL(imageUrl,url).href);
 expect(response.headers()['content-type']).toContain('image/jpeg');
 await expect.poll(()=>cover.evaluate(n=>n.complete&&n.naturalWidth>0)).toBe(true);
 await page.locator('[data-action="yoga-tab"][data-value="enfants"]').click();
 await page.locator('[data-action="start-kids"][data-value="petit-explorateur"]').click();
 const pic=page.locator('.session-pose-image img');
 await expect(pic).toHaveAttribute('src','/media/experience/kid-montagne.webp');
 await expect.poll(()=>pic.evaluate(n=>n.complete&&n.naturalWidth>0)).toBe(true);
 await expect(page.locator('.session-pose-image')).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
 await expect(pic).toHaveCSS('object-fit','contain');
 await pic.evaluate(n=>n.dispatchEvent(new Event('error')));
 await expect(pic).toHaveAttribute('src','/media/compat/experience/kid-montagne.jpg');
 await expect.poll(()=>pic.evaluate(n=>n.complete&&n.naturalWidth>0)).toBe(true);
});

test('v231: notifications indisponibles expliquées sans autorisation automatique',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(()=>{Object.defineProperty(window,'isSecureContext',{configurable:true,value:false});});
 await signIn(page);
 await page.getByRole('button',{name:'Notifications',exact:true}).click();
 await expect(page.getByRole('dialog',{name:'Notifications'})).toBeVisible();
 await expect(page.getByRole('dialog',{name:'Notifications'})).toContainText(/Web Push|écran d’accueil/);
 await page.getByRole('button',{name:'Compris'}).click();
 await expect(page.getByRole('dialog',{name:'Notifications'})).toHaveCount(0);
});

test('v231: deux minutes de pratique après vingt secondes et quatre consignes espacées',async({page})=>{
 await page.setViewportSize({width:390,height:844});await signIn(page);
 await page.locator('#bottomnav [data-value="yoga"]').click();
 await page.locator('.yoga-practice-modes [data-value="douce"]').click();
 await page.clock.install();
 await page.locator('[data-action="start-yoga"][data-value="detente"]').first().click();
 await expect(page.locator('#step-countdown')).toHaveText('00:20');
 await page.clock.fastForward(21000);
 await expect(page.locator('.transition-label')).toHaveCount(0);
 await expect(page.locator('#step-countdown')).toHaveText(/01:5[89]|02:00/);
 const first=await page.locator('.practice-instructions p').textContent();
 await page.clock.fastForward(30000);
 const second=await page.locator('.practice-instructions p').textContent();expect(second).not.toBe(first);
 await page.clock.fastForward(30000);
 const third=await page.locator('.practice-instructions p').textContent();expect(third).not.toBe(second);
 await page.clock.fastForward(30000);
 const fourth=await page.locator('.practice-instructions p').textContent();expect(fourth).not.toBe(third);
 await expect(page.locator('.practice-heading .pill')).toHaveText('Étape 1 sur 4');
 await page.clock.fastForward(30000);
 await expect(page.locator('.practice-heading .pill')).toHaveText('Étape 2 sur 4');
 await expect(page.locator('.transition-label')).toBeVisible();
 await page.locator('[data-action="cancel-session"]').click();
 await expect(page.locator('.salutation-card').filter({hasText:'Demi-salutation au soleil'})).toBeVisible();
 await expect(page.locator('.salutation-card').filter({hasText:'Hatha classique'})).toBeVisible();
});

test('v231: clôtures yoga, enfants et sommeil, relecture et écran noir',async({page})=>{
 test.setTimeout(60000);
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(()=>{const original=HTMLMediaElement.prototype.play;window.__closingPlays=[];HTMLMediaElement.prototype.play=function(){window.__closingAudio=this;window.__closingPlays.push(this.src);return original.call(this);};});
 await signIn(page);
 await page.locator('.hero [data-action="start-yoga"]').click();
 await page.locator('[data-action="finish"]').click();
 await expect(page.locator('.closing-session')).toBeVisible();
 await expect(page.locator('.closing-content')).toContainText('Ta séance est maintenant terminée');
 await expect.poll(()=>page.evaluate(()=>window.__closingPlays.at(-1))).toContain('/closing_yoga.mp3');
 await page.evaluate(()=>window.__closingAudio.dispatchEvent(new Event('ended')));
 await expect(page.locator('.closing-session')).toBeVisible();
 await expect(page.locator('#audio-label')).toContainText('Guidage terminé');
 await page.locator('[data-action="replay-voice"]').click();
 await expect.poll(()=>page.evaluate(()=>window.__closingPlays.filter(x=>new URL(x).pathname.endsWith('/closing_yoga.mp3')).length)).toBe(2);
 await page.locator('[data-action="close-completed"]').click();
 await page.locator('.bottom-nav [data-value="profile"]').click();
 await expect(page.locator('.history-list > div')).toHaveCount(1);
 await test.step('Fin manuelle de méditation sans réveil et clôture enfants',async()=>{
 await page.locator('#bottomnav [data-value="meditate"]').click();
 await page.locator('.meditation-card [data-action="start-med"][data-value="sommeil"]').click();
 await page.locator('[data-action="finish"]').click();
 await expect(page.locator('.closing-content')).toContainText('Repose-toi bien');
 await expect(page.locator('.closing-content')).not.toContainText('ouvrir les yeux');
 await page.locator('[data-action="close-completed"]').click();
 await page.locator('#bottomnav [data-value="yoga"]').click();
 await page.locator('[data-action="yoga-tab"][data-value="enfants"]').click();
 await page.locator('[data-action="start-kids"][data-value="petit-explorateur"]').click();
 await page.locator('[data-action="finish"]').click();
 await expect(page.locator('.closing-content')).toContainText('notre petite séance de yoga est terminée');
 await page.locator('[data-action="close-completed"]').click();
 });
 await test.step('r7: fin automatique sommeil, écran noir et retour volontaire',async()=>{
 await page.evaluate(()=>{window.__sleepAudio=null;window.__released=0;Object.defineProperty(navigator,'wakeLock',{configurable:true,value:{request:async()=>({release:async()=>{window.__released++;},addEventListener:()=>{}})}});HTMLMediaElement.prototype.play=function(){window.__sleepAudio=this;return Promise.resolve();};});
 await page.locator('#bottomnav [data-value="meditate"]').click();
 await page.clock.install();
 await page.locator('.meditation-card [data-action="start-med"][data-value="sommeil"]').click();
 await expect(page.locator('#countdown')).toBeVisible();
 const [minutes,seconds]=(await page.locator('#countdown').textContent()).split(':').map(Number);
 await page.clock.fastForward((minutes*60+seconds+2)*1000);
 await expect(page.locator('.closing-content')).toContainText('Repose-toi bien');
 await page.evaluate(()=>window.__sleepAudio.dispatchEvent(new Event('ended')));
 await expect(page.locator('.sleep-blackout')).toBeVisible();
 await expect.poll(()=>page.evaluate(()=>window.__released)).toBeGreaterThan(0);
 await page.clock.fastForward(2500);
 await page.locator('.sleep-blackout').click();
 await expect(page.locator('.closing-content')).toContainText('Repose-toi bien');
 await page.locator('[data-action="close-completed"]').click();
 });
});

test('v231: résolution tardive de play ne réactive pas une clôture terminée',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(()=>{
  HTMLMediaElement.prototype.play=function(){
   if(new URL(this.src).pathname.endsWith('/closing_yoga.mp3')){
    window.__lateClosingAudio=this;
    return new Promise(resolve=>{window.__resolveLateClosing=resolve;});
   }
   return Promise.resolve();
  };
 });
 await signIn(page);
 await page.locator('.hero [data-action="start-yoga"]').click();
 await page.locator('[data-action="finish"]').click();
 await expect.poll(()=>page.evaluate(()=>Boolean(window.__resolveLateClosing))).toBe(true);
 await page.evaluate(()=>window.__lateClosingAudio.dispatchEvent(new Event('ended')));
 await expect(page.locator('#audio-label')).toContainText('Guidage terminé');
 await page.evaluate(async()=>{window.__resolveLateClosing();await Promise.resolve();});
 await expect(page.locator('#audio-label')).toContainText('Guidage terminé');
 await page.locator('[data-action="close-completed"]').click();
});

test('v231: oiseau de paradis, préparation indépendante et équilibre sans liaison',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await signIn(page);
 await page.locator('#bottomnav [data-value="yoga"]').click();
 await page.locator('[data-action="yoga-tab"][data-value="postures"]').click();
 await page.locator('[data-action="pose-filter"][data-value="Progression avancée"]').click();
 await page.locator('[data-action="pose"][data-value="svarga-dvijasana"]').first().click();
 await expect(page.locator('.pose-modal [data-action="learn-prep"]')).toBeVisible();
 await expect(page.locator('.pose-modal [data-action="learn-access"]')).toBeVisible();
 await expect(page.locator('.pose-variant-visual img').first()).toHaveAttribute('src','/media/variants/vrksasana-easy.png');
 await page.locator('.pose-modal [data-action="learn-prep"]').click();
 await expect(page.locator('.session')).toContainText('Étape 1 sur 11');
 await expect(page.locator('.session')).toContainText('Préparer · Oiseau de paradis');
 await page.locator('[data-action="cancel-session"]').click();
 await page.locator('[data-action="pose"][data-value="svarga-dvijasana"]').first().click();
 await page.locator('.pose-modal [data-action="learn-access"]').click();
 await expect(page.locator('.session')).toContainText('Étape 1 sur 18');
 await expect(page.locator('.session')).toContainText('Équilibre sans liaison');
 await page.locator('[data-action="cancel-session"]').click();
 await page.locator('[data-action="yoga-tab"][data-value="seances"]').click();
 await test.step('Ateliers et passage de l’étoile au chat',()=>checkWorkshopsAndBridges(page));
});

async function checkWorkshopsAndBridges(page){
 for(const id of ['chien','arbre','avantbras']){
  await page.locator('[data-action="workshop"][data-value="'+id+'"]').click();
  await expect(page.locator('.practice-heading .pill')).toHaveText('Étape 1 sur 6');
  await page.locator('[data-action="next-step"]').click();
  await expect(page.locator('.practice-heading .pill')).toHaveText('Étape 2 sur 6');
  await page.locator('[data-action="cancel-session"]').click();
 }
 await page.locator('[data-action="yoga-tab"][data-value="enfants"]').click();
 await page.clock.install();
 await page.locator('[data-action="start-kids"][data-value="petit-explorateur"]').click();
 for(let i=0;i<3;i++)await page.locator('[data-action="next-step"]').click();
 await expect(page.locator('.transition-label')).toContainText('1 sur 2');
 await page.clock.fastForward(16000);
 await expect(page.locator('.transition-label')).toContainText('2 sur 2');
 await page.clock.fastForward(15000);
 await expect(page.locator('.transition-label')).toHaveCount(0);
 await expect(page.locator('.practice-heading .pill')).toHaveText('Étape 4 sur 6');
 await page.locator('[data-action="previous-step"]').click();
 const mark=page.locator('.voice-mark');
 await expect(mark).toHaveAttribute('data-value','bridge_chat_etoile_0');
 await mark.click();
 await expect(mark).toHaveAttribute('aria-pressed','true');
 await page.clock.fastForward(16000);
 await expect(mark).toHaveAttribute('data-value','bridge_chat_etoile_1');
 await expect(mark).toHaveAttribute('aria-pressed','false');
 await page.locator('[data-action="cancel-session"]').click();
 await page.locator('#bottomnav [data-value="profile"]').click();
 await expect(page.locator('.review-voice code')).toHaveText('bridge_chat_etoile_0');
 await page.locator('.review-voice button').click();
 await expect(page.locator('.review-voice')).toHaveCount(0);
}
