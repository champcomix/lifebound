/* LIFEBOUND: Rise of the Kin — free browser game / multiplayer-ready edition */
'use strict';
const SPEC=[
{id:'nyxara',name:'Nyxara',title:'Shadow Sovereign',type:'Shadow',color:'#56d8d1',dark:'#10182d',accent:'#42e4cb',move:'Eclipse Dive',emoji:'🐉'},
{id:'longwei',name:'Longwei',title:'Celestial Serpent',type:'Astral',color:'#cdb0ff',dark:'#503273',accent:'#ffdc79',move:'Heaven Coil',emoji:'🐲'},
{id:'anukhet',name:'Anukhet',title:'Soul Guardian',type:'Spirit',color:'#d2a65c',dark:'#191b2b',accent:'#ffdf7e',move:'Soul Bastion',emoji:'🐺'},
{id:'veyra',name:'Veyra',title:'Phantom Claw',type:'Phantom',color:'#a45aff',dark:'#1b1229',accent:'#d06aff',move:'Mirage Pounce',emoji:'🐈‍⬛'},
{id:'zyphren',name:'Zyphren',title:'Mindbreaker',type:'Mind',color:'#d6c4ff',dark:'#51467d',accent:'#bb7bff',move:'Psi Nova',emoji:'🔮'}];
const TASKS=[
{id:'dishes',name:'Wash the dishes',cat:'Home',xp:35,mode:'photo',icon:'🫧',description:'Photograph the sink before and after.'},
{id:'room',name:'Tidy your space',cat:'Home',xp:45,mode:'photo',icon:'🧹',description:'Same room, before and after.'},
{id:'shower',name:'Take a shower',cat:'Self-care',xp:20,mode:'check',icon:'🚿',description:'Private check-in. No body photos.'},
{id:'teeth',name:'Brush your teeth',cat:'Self-care',xp:15,mode:'timer',icon:'🪥',description:'2-minute timer; no body photos.'},
{id:'move',name:'Move your body',cat:'Fitness',xp:35,mode:'timer',icon:'🏃',description:'Walk, stretch, dance, or exercise at your pace.'},
{id:'read',name:'Read or study',cat:'Learning',xp:35,mode:'timer',icon:'📚',description:'A focused 5-minute session.'},
{id:'save',name:'Contribute to savings',cat:'Finance',xp:40,mode:'check',icon:'💰',description:'Private check-in. Never share bank details.'},
{id:'meal',name:'Eat together',cat:'Nutrition',xp:25,mode:'meal',icon:'🥗',description:'Photograph your food; Kin eats with you.'},
{id:'sleep',name:'Rest and recharge',cat:'Wellness',xp:25,mode:'check',icon:'🌙',description:'Rest is productive too.'}];
const DUOS={hike:['Go for a hike together','🥾'],game:['Play a game together','🎲'],clean:['Clean a shared space','🧼'],create:['Create something together','🎨'],walk:['Take a walk together','🚶']};
const STORE='lifebound-v06'; // Keep existing local saves across art upgrades
const $=id=>document.getElementById(id);
const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>{const d=new Date(),y=d.getFullYear(),m=String(d.getMonth()+1).padStart(2,'0'),day=String(d.getDate()).padStart(2,'0');return `${y}-${m}-${day}`};
const spec=id=>SPEC.find(k=>k.id===id)||SPEC[0];
const fresh=()=>({name:'Kin Keeper',kin:'nyxara',level:1,xp:0,coins:100,food:3,bond:0,hunger:75,energy:95,happiness:82,qualifyingDays:[],mealHistory:[],wins:0,losses:0,quests:{},custom:[],duos:[],categories:[],log:[],stepsHistory:{},stepGoal:6000,created:Date.now(),mute:false});
let previous={};try{previous=JSON.parse(localStorage.getItem(STORE)||localStorage.getItem('lifebound-v05')||localStorage.getItem('lifebound-v04')||'{}')}catch{}
let s={...fresh(),...previous};for(let prop of ['qualifyingDays','mealHistory','custom','categories','log'])if(!Array.isArray(s[prop]))s[prop]=[];if(!s.quests||typeof s.quests!=='object')s.quests={};if(!s.stepsHistory||typeof s.stepsHistory!=='object')s.stepsHistory={};
let evoViewKin='nyxara',evoViewForm=1,battleBusy=false,battleToken=0,previewAction=false;
let ambientTimer=null,kinMomentTimer=null;
const FORM_NAMES=['Seedling','Awakened','Ascendant','Eternal'];
const FORM_LEVELS=[1,22,44,66];
// XP costs: levels 1-10 / 11-20 / 21-30 / 31-40 / 41+.
function xpCost(l){return l<=10?250:l<=20?500:l<=30?1000:l<=40?1500:2000}
function xpToLevel(l){let n=0;for(let i=1;i<l;i++)n+=xpCost(i);return n}
function levelFromXP(total){let l=1;while(l<66&&total>=xpToLevel(l+1))l++;return l}
function xpProgress(){let l=level(),total=totalXP();return l>=66?100:Math.max(0,(total-xpToLevel(l))/xpCost(l)*100)}
const MOVES=[{id:'strike',level:1,name:'Strike',power:12},{id:'surge',level:15,name:'Pulse',power:17},{id:'burst',level:30,name:'Breaker',power:23},{id:'rend',level:45,name:'Rift',power:28},{id:'special',level:50,name:'Signature',power:35}];
const BEATS={Shadow:'Mind',Mind:'Spirit',Spirit:'Phantom',Phantom:'Astral',Astral:'Shadow'};
function typeMultiplier(attacker,defender){let a=spec(attacker).type,d=spec(defender).type;return BEATS[a]===d?1.35:BEATS[d]===a?0.75:1}
function moveButtons(attr='data-move',disabled=false){return MOVES.map(m=>{let unlocked=level()>=m.level;let label=m.id==='special'?spec(kin()).move:m.name;return `<button class="${m.id==='strike'?'primary':''}" ${attr}="${m.id}" ${(!unlocked||disabled)?'disabled':''}>${unlocked?'⚔':'🔒'} ${label}${unlocked?'':' · Lv '+m.level}</button>`}).join('')+`<button ${attr}="guard" ${disabled?'disabled':''}>🛡 Guard</button><button ${attr}="heal" ${disabled?'disabled':''}>💚 Recover</button>`}

const FORM_TRAITS={nyxara:['Ridgewisp','Nightglider','Duskreaver','Eclipse Regent'],longwei:['Cloudling','Pearlweaver','Starcoiler','Celestial Mandate'],anukhet:['Duskpup','Runewarden','Soul Sentinel','Eternal Judge'],veyra:['Veilcub','Shadehunter','Phantom Strider','Void Apex'],zyphren:['Mindling','Shardseer','Astral Savant','Psionic Zenith']};
const FORM_NOTES={nyxara:['Wing buds and faint eclipse veins','Full gliding wings and cobalt breath','Armored flight, twin shadow channels','A crowned eclipse dragon with dark-star wings'],longwei:['Coiled sky-drake, budding whiskers','Cloud fins, pearl halo, airy levitation','Storm mane and orbiting celestial jewels','Long imperial sky-serpent bending the heavens'],anukhet:['Lithe jackal guardian with small gold markings','Collar awakens and spirit tail forms','Ancestral shield and gilded armor','Spectral guardian, ringed with protective sigils'],veyra:['Long-pawed cub with dormant phantom stripes','Longer stride, flickering claw trails','Silent phase-jumps and shadow doubling','A colossal black-panther guardian of the veil'],zyphren:['Floating sparklet with crystal ears','Focused mind, levitating gemlets','Orbiting shards and crystalline mantle','An astral tactician carrying a gravity crown']};
let page='home',myBattle=null,localDuo=null,activeQuest=null,cam=null,photoStart=null,mealCaptured=false,currentTimer=null,modalCloseHook=null,actionAnim='',lastSpriteFrame=0,toastTimer=null,stepMotionActive=false,lastStepPulse=0,motionHigh=false,sensorTotal=0;
const online=window.Cloud;
const hasCloud=()=>!!(online.user&&online.player);
const prog=()=>hasCloud()?online.player:null;
const totalXP=()=>hasCloud()?Math.max(0,Number(prog().xp)||0):Math.max(0,Number(s.totalXp)||0);
const level=()=>levelFromXP(totalXP());
const money=()=>hasCloud()?prog().coins:s.coins;
const food=()=>hasCloud()?prog().food:s.food;
const bond=()=>hasCloud()?prog().bond:s.bond;
const kin=()=>hasCloud()?prog().kin:s.kin;
const days=()=>hasCloud()?prog().qualifying_days:(s.qualifyingDays||[]).length;
const hunger=()=>hasCloud()?prog().hunger:s.hunger;
const energy=()=>hasCloud()?prog().energy:s.energy;
const stepGoal=()=>hasCloud()?prog().step_goal:(s.stepGoal||6000);
const stage=()=>FORM_LEVELS.filter(req=>level()>=req).length;
// Old local saves stored remainder XP and an old level. Convert once into total XP
// using the former XP curve without discarding the player's accomplishments.
if(!Number.isFinite(s.totalXp)){
 let former=Math.max(1,Math.min(200,Number(s.level)||1));let carry=Math.max(0,Number(s.xp)||0);
 let earned=carry;for(let i=1;i<former;i++)earned+=70+i*35;
 s.totalXp=earned;
 s.migratedToTotalXp=true;
}
if(!Number.isFinite(s.bondPresses))s.bondPresses=0;
if(!s.bondRewards||typeof s.bondRewards!=='object')s.bondRewards={};
const dayCount=id=>(s.quests[id]||[]).filter(e=>e.day===today()).length;
function save(){try{localStorage.setItem(STORE,JSON.stringify(s))}catch{toast('Device storage full: export a backup')}}
function toast(msg){const el=$('toast');if(!el)return;el.textContent=msg;el.classList.remove('hide');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.add('hide'),3300)}
function log(msg){s.log.unshift(new Date().toLocaleString()+': '+msg);s.log=s.log.slice(0,50)}
function sound(t='ding'){if(s.mute)return;try{const a=new (window.AudioContext||window.webkitAudioContext)(),o=a.createOscillator(),g=a.createGain();o.type=t==='hit'?'sawtooth':'sine';o.frequency.setValueAtTime(t==='hit'?150:t==='feed'?440:700,a.currentTime);o.frequency.exponentialRampToValueAtTime(t==='hit'?70:t==='feed'?880:1050,a.currentTime+.18);g.gain.setValueAtTime(.09,a.currentTime);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+.24);o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+.25);setTimeout(()=>a.close(),400)}catch{}}
function localXP(n,cat){let before=level();s.totalXp=Math.max(0,s.totalXp+Math.max(0,n));s.level=level();s.xp=s.totalXp;s.coins+=Math.max(1,Math.floor(n/5));if(!s.categories.includes(cat))s.categories.push(cat);s.food+=Math.max(0,level()-before);save();}
function emerge(previewId=kin(),previewStage=stage(),demo=false){
 const newStage=Math.max(1,Math.min(4,Number(previewStage)||1)),oldStage=Math.max(1,newStage-1), k=spec(previewId);
 const el=$('celebration');if(el){el.textContent='EVOLUTION! ✧';el.classList.remove('hide');setTimeout(()=>el.classList.add('hide'),1850)}
 const oldScene=document.getElementById('evolutionCinema');if(oldScene)oldScene.remove();
 const cinematic=document.createElement('div');cinematic.id='evolutionCinema';cinematic.className='evolution-cinema';
 cinematic.innerHTML=`<div class="evo-cinema-background"><div class="evo-cinema-ring"></div><div class="evo-cinema-kin">${kinVisual(previewId,'cinema-kin',newStage,'victory')}</div><div class="evo-cinema-title"><small>${demo?"ANIMATION PREVIEW • PROGRESS UNCHANGED":"LEVEL "+FORM_LEVELS[newStage-1]+" • EVOLUTION UNLOCKED"}</small><strong>${safe(k.name)}</strong><span>${FORM_TRAITS[previewId][oldStage-1]} → ${FORM_TRAITS[previewId][newStage-1]}</span></div><button type="button" class="cinema-skip" data-action="skipCinema">Skip ✕</button></div>`;
 document.body.appendChild(cinematic);
 sound('evolve');setTimeout(()=>{if(cinematic.isConnected)cinematic.remove()},3600);
}
function setKinMotion(target,kind='idle',duration=1400){
 const host=typeof target==='string'?$(target):target;
 const sprite=host?.querySelector('img.kin-live');if(!sprite)return false;
 const id=host.querySelector('.kin-stage-wrap')?.className.match(/kin-(nyxara|longwei|anukhet|veyra|zyphren)/)?.[1]||kin();
 const resume=host.id==='focusKin'||host.id==='duoKin'?'walk':'idle';
 host.dataset.motionTicket=String((Number(host.dataset.motionTicket)||0)+1);
 const ticket=host.dataset.motionTicket;
 sprite.src=motionSrc(id,kind)+(kind==='attack'?`?play=${Date.now()}`:'');sprite.dataset.motion=kind;
 host.classList.toggle('scene-walk',kind==='walk');
 if(duration>0)setTimeout(()=>{if(host.isConnected&&host.dataset.motionTicket===ticket){sprite.src=motionSrc(id,resume);sprite.dataset.motion=resume;host.classList.toggle('scene-walk',resume==='walk')}},duration);
 return true;
}
function showKinMoment(kind,label){
 const old=$('kinMoment');if(old)old.remove();clearTimeout(kinMomentTimer);
 const moment=document.createElement('div');moment.id='kinMoment';moment.className='kin-moment';moment.setAttribute('role','status');
 moment.innerHTML=`<div class="kin-moment-art">${kinVisual(kin(),'moment-kin',stage(),kind)}</div><div class="kin-moment-copy"><span>✦ ${safe(spec(kin()).name)}</span><strong>${safe(label)}</strong></div>`;
 document.body.appendChild(moment);kinMomentTimer=setTimeout(()=>moment.remove(),2400);
}
function doAnim(kind){
 actionAnim=kind;
 const targets=['heroKin','focusKin','questKin','duoKin'];let found=false;
 for(const id of targets){if($(id)){found=setKinMotion(id,kind,kind==='rest'?2300:1700)||found;const el=$(id);el.classList.remove('feed-anim','attack-anim');void el.offsetWidth;el.classList.add(kind==='feed'?'feed-anim':'attack-anim');setTimeout(()=>el?.classList.remove('feed-anim','attack-anim'),1750)}}
 if(!found)showKinMoment(kind,kind==='feed'?'Mealtime together!':kind==='victory'?'Quest accomplished!':'Your bond grows!');
}
function scheduleAmbient(){
 if(ambientTimer){clearTimeout(ambientTimer);ambientTimer=null}
 if(page!=='home'||!$('heroKin'))return;
 const cycle=()=>{
  if(page!=='home'||!$('heroKin')||document.hidden)return;
  const host=$('heroKin');
  if(host.querySelector('.kin-live')?.dataset.motion!=='idle')return;
  const option=Math.random()<.62?'bond':'walk';
  setKinMotion(host,option,option==='walk'?2600:1800);
 };
 // Kin naturally looks around and moves, without any motion-studio controls.
 ambientTimer=setInterval(cycle,6300);
}

function progressBar(percent,extra=''){return `<div class="progress ${extra}"><span style="width:${Math.max(0,Math.min(100,percent))}%"></span></div>`}
function motionSrc(id,motion='idle'){
 if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return `assets/${id}-idle.webp`;
 return motion==='attack'?`assets/${id}-action.gif`:`assets/motion/${id}-${['idle','walk','feed','rest','guard','hurt','victory','bond'].includes(motion)?motion:'idle'}.webp`;
}
function kinVisual(id,cls='',form=stage(),motion='idle'){
 const k=spec(id), n=Math.max(1,Math.min(4,Number(form)||1));
 return `<span class="kin-stage-wrap stage-${n} kin-${id} motion-${motion}"><img class="kin-live ${cls}" src="${motionSrc(id,motion)}" data-motion="${motion}" alt="${safe(k.name)} form ${n}, ${motion} animation" loading="eager" decoding="async"><span class="stage-energy" aria-hidden="true">✦</span></span>`;
}

function makeEvoCodex(){
 const k=spec(evoViewKin);
 const tiles=SPEC.map(sp=>`<button class="evo-roster-tile ${sp.id===evoViewKin?'on':''}" data-evo-kin="${sp.id}"><img src="assets/${sp.id}-idle.webp" alt=""><span>${sp.name}</span></button>`).join('');
 const forms=[1,2,3,4].map(n=>`<button class="evo-form-card ${n===evoViewForm?'active':''}" data-evo-form="${n}" style="--form-accent:${k.accent}">
  <span class="stage-portrait">${kinVisual(evoViewKin,'codex-art',n)}</span>
  <span class="stage-label">LEVEL ${FORM_LEVELS[n-1]}</span>
  <b>${FORM_TRAITS[evoViewKin][n-1]}</b><small>${FORM_NAMES[n-1]} · ${n===1?'Starting form':n===4?'Ultimate form':'Evolution '+(n-1)}</small>
  <span class="stage-unlock">${level()>=FORM_LEVELS[n-1]?'✦ Unlocked':'◇ Preview only'}</span>
 </button>`).join('');
 return `<section class="panel glow"><div class="eyebrow">Growing stronger together · 66-level journey</div><h1>YOUR KIN'S EVOLUTION</h1><p>Earn XP to evolve. New forms unlock at levels 22, 44, and 66 — no daily attendance required.</p>
 <div class="evo-roster">${tiles}</div>
 <div class="evo-codex-top"><div><div class="eyebrow">${safe(k.type)} lineage</div><h2>${safe(k.name)} — ${FORM_TRAITS[evoViewKin][evoViewForm-1]}</h2><p>${FORM_NOTES[evoViewKin][evoViewForm-1]}</p><span class="tinybadge">${totalXP().toLocaleString()} total XP · Level ${level()} · Form ${stage()}/4</span></div></div>
 <div class="evo-grid">${forms}</div>
 <p class="notice">Your Kin moves automatically during care, exploration, and battle. Evolution portraits currently use the species artwork with stage effects while distinct illustrations for every form are developed.</p>
 </section>`;
}

function playBattleAttack(side,move,amount){
 const attacker=$(side==='own'?'battleOwn':'battleEnemy');const victim=$(side==='own'?'battleEnemy':'battleOwn'); const battlefield=document.querySelector('.battle-stage');
 if(!attacker||!victim||!battlefield)return;
 const sprite=attacker.querySelector('.kin-live');const id=side==='own'?kin():(myBattle?.enemy||'veyra');
 const type=move==='special'?'special':MOVES.some(m=>m.id===move)?'strike':move;
 if(sprite){
  const motion=(type==='strike'||type==='special')?'attack':type==='guard'?'guard':type==='heal'?'bond':'idle';
  sprite.src=`${motionSrc(id,motion)}?start=${Date.now()}`;sprite.dataset.motion=motion;
  setTimeout(()=>{if(sprite.isConnected){sprite.src=motionSrc(id,'idle');sprite.dataset.motion='idle'}},motion==='attack'?1450:1100);
 }
 attacker.classList.remove('battle-cast','battle-guard','battle-heal');victim.classList.remove('battle-hurt');void attacker.offsetWidth;
 attacker.classList.add(type==='guard'?'battle-guard':type==='heal'?'battle-heal':'battle-cast');
 if(['strike','special'].includes(type)){
  let fx=document.createElement('span');fx.className=`battle-projectile ${side==='enemy'?'reverse':''} ${type==='special'?'mega':''} fx-${id}`;fx.textContent=move==='special'?'✦':'◆';battlefield.appendChild(fx);
  setTimeout(()=>fx.remove(),900);
  setTimeout(()=>{if(!victim.isConnected)return;victim.classList.add('battle-hurt');
    const hurtImg=victim.querySelector('img.kin-live');if(hurtImg){const hurtId=side==='own'?(myBattle?.enemy||'veyra'):kin();hurtImg.src=motionSrc(hurtId,'hurt');hurtImg.dataset.motion='hurt';setTimeout(()=>{if(hurtImg.isConnected){hurtImg.src=motionSrc(hurtId,'idle');hurtImg.dataset.motion='idle'}},720)}
    let float=document.createElement('span');float.className='damage-float';float.textContent=amount>0?`−${amount}`:'✦';victim.appendChild(float);setTimeout(()=>float.remove(),1000);setTimeout(()=>victim.classList.remove('battle-hurt'),750)},460)
 }else{
  let aura=document.createElement('span');aura.className='action-aura';aura.textContent=type==='heal'?'✚':'⬡';attacker.appendChild(aura);setTimeout(()=>aura.remove(),1000);
 }
 setTimeout(()=>attacker.classList.remove('battle-cast','battle-guard','battle-heal'),1100);
}
const battleDelay=ms=>new Promise(resolve=>setTimeout(resolve,ms));

function creature(id=kin(),css=''){return `<div class="sprite-box ${css}">${kinVisual(id)}</div>`}
function renderNav(){let tabs=[['home','⌂','Home'],['codex','✧','Evolve'],['quests','✦','Quests'],['steps','♧','Steps'],['arena','⚔','Battle'],['duo','♧','Duo'],['profile','☷','Profile']];$('tabs').innerHTML=tabs.map(([id,ic,title])=>`<button class="tab ${page===id?'active':''}" data-tab="${id}" aria-label="${title}"><b>${ic}</b>${title}</button>`).join('')}
function render(){
 const k=spec(kin());$('wallet').innerHTML=`✦ Lv ${level()} <span>·</span> 🪙 ${money()}`;
 $('netStatus').innerHTML=hasCloud()?'● Online account':'● Solo mode';$('netStatus').style.color=hasCloud()?'#84f7cc':'#d7b7f9';renderNav();
 let html='';
 if(page==='home'){
  html=`<section class="hero"><div class="hero-content"><div class="hero-copy"><div class="overline">✦ The world grows with you</div><h1>LIVE YOUR LIFE.<br><em>RAISE YOUR KIN.</em></h1><p>Every real-life win makes your companion stronger. The bond is yours to build.</p><div class="badge-line"><span>${k.emoji} ${k.name}</span><span>${FORM_TRAITS[kin()][stage()-1]} · FORM ${stage()} / 4</span></div><div class="actions"><button class="primary small" data-action="feed">🍲 Feed Kin</button><button class="ghost small" data-tab="codex">Explore Evolutions</button></div></div><div class="hero-kin" id="heroKin">${kinVisual(kin())}</div></div></section>
  <div class="layout"><section class="panel glow"><div class="panel-title"><div><div class="eyebrow">Your companion</div><h2>${k.name} <span class="level">LV. ${level()}</span></h2><div class="section-sub">${k.title} · ${k.type} Kin</div></div><span class="tinybadge">✦ BOND ${bond()}</span></div>
    <div class="row" style="justify-content:space-between;font-size:12px"><span>Experience</span><b class="goldtext">${totalXP().toLocaleString()} total XP</b></div>${progressBar(xpProgress())}<small>${level()>=66?'Ultimate level reached':(xpCost(level())-(totalXP()-xpToLevel(level()))).toLocaleString()+' XP to next level'}</small>
    <p class="section-sub">Bond taps earn +1 XP every 25 presses (up to 10 XP per day).</p><div class="stats"><div class="stat"><div class="stat-icon">🍎</div><b>${hunger()}%</b><small>Fullness</small></div><div class="stat"><div class="stat-icon">💜</div><b>${bond()}</b><small>Kin Bond</small></div><div class="stat"><div class="stat-icon">⚡</div><b>${energy()}%</b><small>Energy</small></div></div>
    <div class="actions"><button class="primary" data-action="feed">🍎 Feed (${food()})</button><button data-action="pet">♡ Bond (${(hasCloud()?prog().bond_press_count:s.bondPresses)%25}/25 · +1 XP)</button><button data-action="rest">☾ Rest</button></div>
   </section>
   <section class="panel"><div class="panel-title"><div><div class="eyebrow">Power through real-life progress</div><h2>Evolution Journey</h2></div><span class="tinybadge">✦ Level ${level()} / 66</span></div>
    <div class="evo-day"><strong>${level()}</strong> / 66 <small>CURRENT LEVEL</small></div>${progressBar(level()/66*100)}
    <div class="evo-steps">${[[22,'AWAKEN'],[44,'ASCEND'],[66,'ULTIMATE']].map(([n,x])=>`<div class="evo-step ${level()>=n?'done':''}"><div class="tinykin">${level()>=n?'✦':'◇'}</div><b>LV ${n}</b><small>${x}</small></div>`).join('')}</div>
    <p class="section-sub">Evolution is earned through XP only, not streaks or qualifying days. Levels 41+ cost 2,000 XP each.</p><button class="ghost small" data-tab="codex">Preview evolution forms →</button></section></div>
   <div class="layout"><section class="panel"><div class="panel-title"><div><div class="eyebrow">Today's focus</div><h2>Little Wins. Big Power.</h2></div><button class="small ghost" data-tab="quests">All quests →</button></div>
   ${[TASKS[7],TASKS[0],TASKS[4]].map(t=>`<div class="quest-row"><div class="quest-icon">${t.icon}</div><div class="quest-desc"><b>${t.name}</b><small>${t.description}</small></div><div class="xp">+${t.xp} XP</div><button class="small ${dayCount(t.id)?'ghost':'primary'}" data-quest="${t.id}">Go</button></div>`).join('')}</section>
   <section class="panel"><div class="panel-title"><div><div class="eyebrow">Steps to greatness</div><h2>Walk With Your Kin</h2></div><span class="tinybadge">👟 Bonus XP</span></div><div class="row" style="justify-content:space-between"><div><div class="step-number">${steps().toLocaleString()}</div><small>STEPS TODAY</small></div><div class="step-points">+${walkXP()} / 80 XP</div></div>${progressBar(steps()/stepGoal()*100,'mint')}<div class="actions"><button data-tab="steps" class="aqua">Explore Steps →</button><button data-tab="arena">⚔ Arena</button></div></section></div>`;
 }
 if(page==='codex'){html=makeEvoCodex();}
 if(page==='quests'){
  html=`<section class="companion-scene" aria-label="Your Kin accompanies you on quests"><div class="companion-scene-kin" id="questKin">${kinVisual(kin(),'quest-companion',stage(),'idle')}</div><div class="companion-caption"><small>✦ COMPANION AT YOUR SIDE</small><b>${spec(kin()).name}</b><span>Every little win helps us grow.</span></div></section><div class="panel"><div class="panel-title"><div><div class="eyebrow">Action becomes power</div><h1>DAILY QUESTS</h1></div><span class="tinybadge">✦ Level ${level()}</span></div><p>Finish real-life tasks to raise your Kin. Photos are used for chores and meals. Hygiene and private tasks never require body or financial photos.</p><div class="three"><div class="slot"><b>${Object.values(s.quests).flat().filter(x=>x.day===today()).length}</b><small>Quests today</small></div><div class="slot"><b>${(s.categories||[]).length}</b><small>Life categories</small></div><div class="slot"><b>${food()}</b><small>Food inventory</small></div></div></div>
  <section class="panel" style="margin-top:14px"><div class="panel-title"><h2>Real-Life Missions</h2><span class="tinybadge">8/day online cap</span></div>${[...TASKS,...s.custom,...(hasCloud()?online.communityQuests.map(q=>({id:'shared:'+q.id,name:q.name,cat:q.category,xp:25,icon:'🌍',mode:q.mode,description:'Shared by the LIFEBOUND community'})):[])].map(t=>`<div class="quest-row"><div class="quest-icon">${t.icon||'⭐'}</div><div class="quest-desc"><b>${safe(t.name)}</b><small>${safe(t.description||'Your custom life goal')} · ${safe(t.cat)}</small><span class="tinybadge">${t.mode==='photo'?'📷 Before / After':t.mode==='meal'?'📷 Meal':t.mode==='timer'?'⏱ Timer':'✓ Check-in'}</span></div><div class="quest-actions"><div class="xp">+${t.xp}</div><button class="small primary" data-quest="${safe(t.id)}" ${dayCount(t.id)>=((t.id.startsWith('custom:')||t.id.startsWith('shared:'))?1:2)?'disabled':''}>${dayCount(t.id)>=((t.id.startsWith('custom:')||t.id.startsWith('shared:'))?1:2)?'Done':'Start'}</button>${t.id.startsWith('shared:')?`<button class="small ghost" data-report-quest="${safe(t.id.slice(7))}" title="Report inappropriate public quest">⚑</button>`:''}</div></div>`).join('')}</section>
  ${hasCloud()?`<section class="panel" style="margin-top:14px"><div class="panel-title"><h2>🌍 Community Quest Board</h2><button data-action="refreshCommunity" class="small aqua">↻ Refresh</button></div><p>Every shared quest is visible to signed-in players. Photos and personal information are never public.</p><div class="actions"><button data-action="newQuest" class="primary">➕ Share a quest</button></div></section>`:''}
  <section class="panel" style="margin-top:14px"><div class="eyebrow">Forge your own path</div><h2>Custom Quest Forge</h2><p>Add a healthy goal that's missing from the list. Bonus XP is capped to keep progression fair.</p><button class="primary" data-action="newQuest">✦ Create a quest</button></section>`;
 }
 if(page==='steps'){
  html=`<section class="panel glow"><div class="eyebrow">Every step counts</div><h1>WALK WITH YOUR KIN</h1><p>Walking is optional, but it earns extra XP and strengthens your daily routine. Your Kin moves while you explore.</p><div class="walk-world"><div class="walk-kin" id="focusKin">${kinVisual(kin(),'walk-animation',stage(),'walk')}</div></div><div class="row" style="justify-content:space-between;align-items:end;margin:17px 0"><div><div class="step-number">${steps().toLocaleString()}</div><small>OF ${(s.stepGoal||6000).toLocaleString()} DAILY STEP GOAL</small></div><div class="step-points">+${walkXP()} / 80 XP</div></div>${progressBar(steps()/stepGoal()*100,'mint')}
    <div class="actions"><button class="primary" data-action="setSteps">📱 Update Step Total</button><button class="aqua" data-action="motion">${stepMotionActive?'■ Stop Motion Beta':'👟 Motion Beta'}</button></div><p class="notice">iPhone Safari cannot read Apple Health steps in the background. Motion Beta estimates steps only while this page is open; you can enter your daily Apple Health total instead.</p></section>
    <div class="layout"><section class="panel"><h2>Step Milestones</h2><p>Receive cumulative bonuses up to 80 XP per day.</p>${[1000,2000,3000,4000,5000,6000,7000,8000].map(n=>`<div class="quest-row"><div class="quest-icon">${steps()>=n?'✓':'♧'}</div><div class="quest-desc"><b>${n.toLocaleString()} steps</b><small>${steps()>=n?'Reached!':'Still to explore'}</small></div><span class="xp">${n/1000*10} XP total</span></div>`).join('')}</section>
    <section class="panel"><h2>Daily Walking Goal</h2><p>Set the goal that works for your body and schedule.</p><label class="label" for="goalNum">Daily steps target</label><input id="goalNum" type="number" min="500" max="30000" step="500" value="${stepGoal()}"><div class="actions"><button data-action="saveStepGoal" class="primary">Save Goal</button></div><div class="sep"></div><h3>Walk Together</h3><p>Complete a social walking challenge with a friend through Kin Bonds.</p><button data-tab="duo">🤝 Duo Walk →</button></section></div>`;
 }
 if(page==='arena'){
  let k=spec(kin()), opp=spec(myBattle?.enemy||'veyra');
  html=`<div class="panel"><div class="eyebrow">Master the powers within</div><h1>THE KIN ARENA</h1><p class="section-sub">Train your Kin, unlock new moves, master elemental matchups.</p><p>Use unlocked moves and elemental advantages in AI duels. Share an eight-character lobby code to challenge friends when the cloud server is connected.</p><div class="battle-stage"><div><div class="fighter-info"><span>${k.name} · ${FORM_TRAITS[kin()][stage()-1]}</span><span>${myBattle?.hp??100} HP</span></div>${progressBar(myBattle?.hp??100,'mint')}<div id="battleOwn" class="sprite-box">${kinVisual(kin(),'battle-kin')}</div></div><div class="vs">VS</div><div><div class="fighter-info"><span>${opp.name}</span><span>${myBattle?.enemyHp??100} HP</span></div>${progressBar(myBattle?.enemyHp??100,'mint')}<div id="battleEnemy" class="sprite-box">${kinVisual(opp.id,'battle-kin rival-kin')}</div></div></div>
  <div class="combat-log">${myBattle?.log?.slice(-4).map(t=>safe(t)).join('<br>')||'Your challenger is waiting. Start an AI duel!'}</div>
  <div class="battle-moves">${moveButtons('data-move',!myBattle||myBattle.over)}</div><p class="notice">${safe(k.type)} is powerful against ${BEATS[k.type]} · weak to ${Object.keys(BEATS).find(t=>BEATS[t]===k.type)}. Moves unlock at levels 1, 15, 30, 45 and 50; Guard and Recover always work.</p><div class="actions"><button class="gold" data-action="startAI">⚔ New AI Duel</button></div></div>
  <section class="panel" style="margin-top:14px"><div class="panel-title"><div><div class="eyebrow">Battle your friends by code</div><h2>Online Battle Lobbies</h2></div><span class="tinybadge">${hasCloud()?'● ONLINE':'○ SETUP REQUIRED'}</span></div>${renderOnlineBattle()}</section><section class="panel" style="margin-top:14px"><h2>🏆 Kin Leaderboard</h2><p>Online rankings show player names, Kin, XP, level and victories only.</p>${renderLeaderboard()}</section>`;
 }
 if(page==='duo'){
  html=`<section class="companion-scene duo-scene" aria-label="Your Kin accompanies you on duo adventures"><div class="companion-scene-kin" id="duoKin">${kinVisual(kin(),'quest-companion',stage(),'walk')}</div><div class="companion-caption"><small>✦ ADVENTURE TOGETHER</small><b>${spec(kin()).name}</b><span>Every friendship makes our bond stronger.</span></div></section><div class="panel"><div class="eyebrow">Two friends, one shared adventure</div><h1>KIN BONDS</h1><p>Create a real-world adventure and share an invitation code. When both players check in on their own phones, both earn 2× XP and appear together with their Kin.</p><div class="two">${Object.entries(DUOS).map(([id,[title,icon]])=>`<div class="slot"><div style="font-size:36px">${icon}</div><h3>${title}</h3><small>Shared adventure · 2× XP (+140)</small><div class="actions" style="justify-content:center"><button class="small primary" data-duo="${id}">Start</button></div></div>`).join('')}</div></div>
  <section class="panel" style="margin-top:14px"><div class="eyebrow">Adventure status</div><h2>${hasCloud()?'Your online duo':'Local playtest duo'}</h2>${renderDuoStatus()}
  ${hasCloud()?`<div class="sep"></div><label class="label" for="joinDuoCode">Friend's adventure code</label><div class="setting-row"><input id="joinDuoCode" maxlength="8" placeholder="8-character code"><button data-action="joinDuo" class="aqua">Join</button></div>`:`<p class="notice">For separate phones, connect both players to the same Supabase backend in Profile. Local mode is a shared-device demonstration.</p>`}</section>`;
 }
 if(page==='profile'){
  let cfg=online.config();
  html=`<div class="panel"><div class="eyebrow">Keeper's sanctuary</div><h1>MY LIFEBOUND PROFILE</h1><div class="three" style="margin:17px 0"><div class="slot"><b>${level()}</b><small>Player level</small></div><div class="slot"><b>${totalXP().toLocaleString()}</b><small>Total XP</small></div><div class="slot"><b>${hasCloud()?prog().wins:s.wins}</b><small>Arena victories</small></div></div>
  <label class="label">Trainer name</label><div class="setting-row"><input id="playerName" maxlength="24" value="${safe(hasCloud()?prog().handle:s.name)}"><button data-action="saveName">Save</button></div><div class="actions"><button data-action="pick">🐉 Change Kin</button><button data-action="toggleSound">${s.mute?'🔇 Enable sound':'🔊 Mute sound'}</button></div></div>
  <div class="layout"><section class="panel"><div class="panel-title"><div><div class="eyebrow">Real multiplayer and permanent saves</div><h2>Cloud Connection</h2></div><span class="cloud-flag ${hasCloud()?'':'off'}">${hasCloud()?'● SIGNED IN':'○ NOT CONNECTED'}</span></div>
  ${hasCloud()?`<p>Signed in as <b>${safe(online.user.email||'player')}</b>. your online quest records, Kin stats, and battle wins are stored in your cloud account.</p><div class="actions"><button data-action="sync" class="aqua">↻ Refresh save</button><button data-action="signOut">Sign out</button></div>`:
  `<p>${online.isConfigured()?'Backend configured. Sign in with an email magic link to create your cloud Kin.':'To unlock two-phone battles and cloud saves, connect a free Supabase project first.'}</p><label class="label">Email for secure magic-link sign-in</label><input type="email" id="email" placeholder="you@example.com" autocomplete="email"><div class="actions"><button class="primary" data-action="signIn" ${online.isConfigured()?'':'disabled'}>✉ Send sign-in link</button></div>`}
  <div class="sep"></div><h3>Backend configuration</h3><p class="notice">Creator setup: Enter your Supabase project URL and public publishable key. Publish both in config.js for every player. Never use a service-role or secret key.</p>
  <label class="label" for="projectUrl">Project URL</label><input id="projectUrl" value="${safe(cfg.url||'')}" placeholder="https://your-project.supabase.co"><label class="label" for="projectKey">Public publishable / anon key</label><input id="projectKey" value="${safe(cfg.publishableKey||'')}" placeholder="sb_publishable_… or anon public key"><div class="actions"><button data-action="saveConfig">Connect Project</button></div>
  </section>
  <section class="panel"><h2>Backups & Privacy</h2><p>Your offline game lives in this browser. Export a save before clearing Safari data. Cloud progression is earned on the server and does not automatically import unverified local XP.</p><div class="actions"><button data-action="export">↓ Export local save</button><button data-action="import">↑ Restore backup</button><input class="hide" id="backupInput" type="file" accept="application/json"></div><div class="sep"></div><h3>Quest privacy</h3><p class="notice">Photos remain in your camera session: they are not uploaded or saved by LIFEBOUND. Meals are self-described; appearance does not diagnose health. Don't photograph bodies, bank records, or other people without permission.</p><div class="sep"></div><h3>Activity log</h3><div class="combat-log">${(s.log||[]).slice(0,8).map(safe).join('<br>')||'Your adventure begins here.'}</div></section></div>`;
 }
 $('view').innerHTML=html;
 scheduleAmbient();
}
function renderOnlineBattle(){
 if(!hasCloud())return `<div class="online-card"><b>ONLINE BATTLES ARE READY FOR A BACKEND</b><p>Connect Supabase in Profile to battle a friend on a different device. AI battles already work offline.</p><button class="aqua" data-tab="profile">Set up online play →</button></div>`;
 let b=online.activeBattle;
 if(!b)return `<div class="two"><button data-action="hostBattle" class="primary">➕ Host a battle</button><button data-action="showJoinBattle">🔑 Join with code</button></div><p class="sub">Matches are real multiplayer. Each turn is validated by the server.</p>`;
 let mine=online.user.id===b.host, myhp=mine?b.host_hp:b.guest_hp,otherhp=mine?b.guest_hp:b.host_hp,isTurn=b.next_actor===online.user.id;
 return `<div class="online-card"><div class="panel-title"><h3>${b.status==='waiting'?'Waiting for your friend':b.status==='finished'?'Battle finished':'Battle in progress'}</h3><span class="tinybadge">CODE: ${safe(b.code)}</span></div>${b.status==='waiting'?`<p>Share your lobby code. Your friend enters it on their own phone to join the same real-time battle.</p><button class="gold" data-action="copyBattle">Copy invite code</button>`:
 `<div class="two"><div><b>Your Kin · ${safe(spec(mine?b.host_kin:b.guest_kin).name)}</b>${kinVisual(mine?b.host_kin:b.guest_kin,'lobby-kin')}<h3>${myhp} HP</h3>${progressBar(myhp,'mint')}</div><div><b>Friend's Kin · ${safe(spec(mine?b.guest_kin:b.host_kin).name)}</b>${kinVisual(mine?b.guest_kin:b.host_kin,'lobby-kin')}<h3>${otherhp} HP</h3>${progressBar(otherhp,'mint')}</div></div><p>${b.status==='finished'?(b.winner===online.user.id?'🏆 Victory! You won.':'Your Kin fought valiantly!'):isTurn?'⚡ YOUR TURN — choose an action':'Waiting for opponent to move…'}</p><div class="battle-moves">${moveButtons('data-online-move',!isTurn||b.status!=='active')}</div>`}
  <div class="actions"><button data-action="sync" class="small">↻ Refresh</button><button data-action="leaveBattle" class="small ghost">Close match view</button></div><div class="combat-log">${(b.events||[]).slice(-5).map(e=>safe(e.text+(e.damage?' −'+e.damage+' HP':''))).join('<br>')||'Invite code ready'}</div></div>`;
}
function renderLeaderboard(){
 if(!hasCloud())return '<div class="notice">Connect an online account to see the shared leaderboard. Your offline progress stays private.</div>';
 const board=online.leaderboard||[];
 return `<div class="actions"><button data-action="refreshLeaderboard" class="small aqua">↻ Refresh leaderboard</button></div>${board.length?board.map((p,i)=>`<div class="quest-row"><div class="quest-icon">${i<3?['🥇','🥈','🥉'][i]:i+1}</div><div class="quest-desc"><b>${safe(p.handle)}</b><small>${safe(spec(p.kin).name)} · Level ${levelFromXP(p.xp)}</small></div><div class="xp">${Number(p.xp).toLocaleString()} XP · ${p.wins} W</div></div>`).join(''):'<p>No online rankings loaded yet.</p>'}`;
}
function renderDuoStatus(){let d=hasCloud()?online.activeDuo:localDuo;
 if(!d)return `<p>Choose a duo adventure above to begin.</p>`;
 let id=d.kind||d.id,title=DUOS[id]?.[0]||'Shared adventure';
 if(hasCloud())return `<div class="online-card"><h3>${safe(title)}</h3><p>Share your code with a friend: <b class="goldtext">${safe(d.code)}</b></p><div class="two"><div class="slot"><b>${d.host_done?'✓':'◯'}</b><small>Host check-in</small></div><div class="slot"><b>${d.guest_done?'✓':'◯'}</b><small>Friend check-in</small></div></div><div class="two duo-kin-pair"><div>${kinVisual(d.host_kin||kin(),'lobby-kin')}<small>Player 1 Kin</small></div><div>${kinVisual(d.guest_kin||'longwei','lobby-kin')}<small>Player 2 Kin</small></div></div><p>${d.status==='waiting'?'Waiting for a friend to join…' :d.status==='finished'?'Complete! Both players earned +140 XP and +6 Bond.':'Both players must confirm their activity.'}</p><div class="actions"><button class="primary" data-action="checkDuo" ${d.status!=='active'||(online.user.id===d.host?d.host_done:d.guest_done)?'disabled':''}>✓ My task is complete</button><button data-action="copyDuo">Copy code</button><button data-action="sync">↻ Refresh</button></div></div>`;
 return `<div class="online-card"><h3>${safe(title)}</h3><p>Single-device co-op preview — online duo quests use real friends and cloud saves.</p><div class="two duo-kin-pair"><div>${kinVisual(kin(),'lobby-kin',stage(),'walk')}<small>Your Kin</small></div><div>${kinVisual(SPEC.find(sp=>sp.id!==kin()).id,'lobby-kin',stage(),'walk')}<small>Guest preview Kin</small></div></div><div class="two"><button data-action="localCheck1" ${d.one?'disabled':''}>${d.one?'✓ Player 1':'Player 1 check-in'}</button><button data-action="localCheck2" ${d.two?'disabled':''}>${d.two?'✓ Player 2':'Player 2 check-in'}</button></div></div>`;
}
window.onCloudUpdate=()=>{render();if(hasCloud())Promise.all([online.fetchCommunity(),online.fetchLeaderboard()]).then(()=>render()).catch(()=>{});};
function openModal(html){stopCamera();let d=$('modal');d.innerHTML=html+'<div class="actions"><button class="ghost" data-action="closeModal">Close</button></div>';d.showModal()}
function closeModal(){if(currentTimer){clearInterval(currentTimer);currentTimer=null}stopCamera();$('modal')?.close();activeQuest=null;photoStart=null;mealCaptured=false}
async function startCamera(){try{if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia)throw Error('Camera requires HTTPS in Safari');cam=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280}}});const v=$('camera');if(!v)throw Error('Camera view missing');v.srcObject=cam;await v.play();return true}catch(e){if($('cameraInfo'))$('cameraInfo').textContent='Camera unavailable: '+e.message;toast('Camera needs permission and HTTPS.');return false}}
function stopCamera(){if(cam){cam.getTracks().forEach(t=>t.stop());cam=null}}
function photoHash(){const v=$('camera');if(!v?.videoWidth)return null;let c=document.createElement('canvas');c.width=144;c.height=108;let x=c.getContext('2d',{willReadFrequently:true});x.drawImage(v,0,0,c.width,c.height);let pixels=x.getImageData(0,0,c.width,c.height).data;let gray=[];for(let i=0;i<pixels.length;i+=64)gray.push((pixels[i]+pixels[i+1]+pixels[i+2])/765);return {time:Date.now(),gray,thumbnail:c.toDataURL('image/jpeg',.7)}}
function photoDifference(a,b){if(!a||!b||!a.gray.length)return 0;let diff=0;for(let i=0;i<a.gray.length;i++)diff+=Math.abs(a.gray[i]-b.gray[i]);return diff/a.gray.length}
function selectQuest(id){const t=[...TASKS,...s.custom,...(hasCloud()?online.communityQuests.map(q=>({id:'shared:'+q.id,name:q.name,cat:q.category,xp:25,mode:q.mode,description:'Shared community quest'})):[])].find(t=>t.id===id);if(!t)return;
 if(dayCount(t.id)>=(t.id.startsWith('custom:')||t.id.startsWith('shared:')?1:2)){toast('You already reached this quest’s daily limit');return}
 activeQuest=t;photoStart=null;mealCaptured=false;
 if(t.mode==='photo'){
  openModal(`<div class="eyebrow">Quest verification · Experimental</div><h2>${safe(t.name)}</h2><p>Take a live <b>before</b> photo, complete your activity, then take an <b>after</b> photo of the same area. Saved gallery pictures are not accepted.</p><video id="camera" muted playsinline autoplay></video><div id="cameraInfo" class="notice">The camera will open after you grant permission. Photos are not uploaded or saved.</div><div id="photoPreview"></div><div class="actions"><button id="captureBtn" class="primary" data-action="captureBefore">📸 Capture BEFORE</button></div>`);
  startCamera();return;
 }
 if(t.mode==='meal'){
  openModal(`<div class="eyebrow">Eat with your Kin</div><h2>Mealtime Bond ✦</h2><p>Take a live picture of your meal. Your Kin will eat a magical meal too! More variety means more XP — no calorie counts, weight judgments, or 'bad food' penalties.</p><video id="camera" playsinline muted autoplay></video><div id="cameraInfo" class="notice">Your photo stays private in this session.</div><div id="mealPreview"></div><button class="primary" id="mealSnap" data-action="mealSnap">📷 Capture My Meal</button>
   <div id="mealInputs" class="hide"><p>What food groups are included? Choose only what is visible.</p>${[['fruit','Fruit or vegetables'],['protein','Protein source'],['grain','Grains or starches'],['dairy','Dairy or alternative'],['water','Water or another drink']].map(([v,label])=>`<label class="label row"><input type="checkbox" class="mealGroup" value="${v}"> ${label}</label>`).join('')}<div class="actions"><button class="gold" data-action="mealComplete">🍲 Eat Together + XP</button></div></div>`);
  startCamera();return;
 }
 if(t.mode==='timer'){
  const seconds=t.id==='teeth'?120:t.id==='move'?300:t.id==='read'?300:90;
  openModal(`<div class="eyebrow">Focused real-life quest</div><h2>${safe(t.name)}</h2><p>${safe(t.description)}</p><div class="slot" style="margin:16px 0"><b id="timerValue" style="font-size:65px">${formatSeconds(seconds)}</b><small>Activity timer</small></div><div id="timerInfo" class="notice">Start the timer, then complete your task. Please don't rush a healthy activity for XP.</div><div class="actions"><button class="primary" data-action="startTimer" data-seconds="${seconds}">▶ Start</button><button data-action="finishTimer" id="finishTimer" disabled>✓ Claim XP</button></div>`);
  return;
 }
 openModal(`<div class="eyebrow">Private activity</div><h2>${safe(t.name)}</h2><p>${safe(t.description)}</p><p class="notice">This is a personal honesty-based check-in. Never submit photos of your body, medication, money accounts, or private documents.</p><button class="primary wide" data-action="confirmCheck">✓ I completed this task</button>`);
}
async function finishQuest(t,bonus=0){
 const prev=stage();
 try{
  if(hasCloud()){await online.claimQuest(t.id,bonus)}else{localXP(t.xp+bonus,t.cat);s.food+=1;s.bond+=t.id==='meal'?3:1;if(!s.qualifyingDays.includes(today()))s.qualifyingDays.push(today())}
  (s.quests[t.id]??=[]).push({day:today(),at:Date.now(),xp:t.xp+bonus});
  if(t.id==='meal'){if(!hasCloud()){s.hunger=Math.min(100,s.hunger+22);s.happiness=Math.min(100,s.happiness+7)}s.mealHistory.push({day:today(),xp:t.xp+bonus});}
  if(!hasCloud())s.energy=Math.max(20,s.energy-1);
  if(!s.categories.includes(t.cat))s.categories.push(t.cat);
  log('Quest complete: '+t.name+' (+'+(t.xp+bonus)+' XP)');save();closeModal();render();
  if(t.id==='meal'){doAnim('feed');showKinMoment('feed','You ate together! +'+(t.xp+bonus)+' XP')}
  else if(page==='quests')doAnim('victory');
  if(stage()>prev){emerge();toast('✦ EVOLUTION! Your Kin reached form '+stage())}else toast('✦ Quest finished! +'+(t.xp+bonus)+' XP');sound();
 }catch(e){toast('Could not claim: '+(e.message||e))}
}
function formatSeconds(s){return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`}
async function feedKin(){const before=stage();try{if(food()<1)throw Error('Earn food through quests first');if(hasCloud())await online.feed();else{s.food--;s.bond+=2;localXP(5,'Care')};if(!hasCloud()){s.hunger=Math.min(100,s.hunger+24);s.happiness=Math.min(100,s.happiness+5)}save();render();doAnim('feed');sound('feed');toast('Yum! Kin fed · +2 Bond');if(stage()>before)emerge()}catch(e){toast(e.message||String(e))}}
function todayStep(){if(!s.stepsHistory[today()])s.stepsHistory[today()]={manual:0,motion:0,awarded:0};return s.stepsHistory[today()]}
function steps(){let st=todayStep();return Math.max(0,st.manual||0,st.motion||0,hasCloud()?(online.stepToday?.best_steps||0):0)}
function walkXP(){return Math.min(80,Math.floor(steps()/1000)*10)}
async function setSteps(n){if(!Number.isInteger(n)||n<0||n>100000){toast('Enter a step total between 0 and 100,000');return}const oldXP=walkXP();let item=todayStep();item.manual=Math.max(item.manual||0,n);await awardSteps();render();if(walkXP()>oldXP)doAnim('victory')}
async function awardSteps(){let d=todayStep(),newXp=walkXP(),delta=Math.max(0,newXp-(d.awarded||0));if(delta){if(hasCloud()){try{await online.claimSteps(steps())}catch(e){toast('Cloud step save: '+e.message);return}}else localXP(delta,'Fitness');d.awarded=newXp;save();toast('👟 Step milestone! +'+delta+' bonus XP');sound();}else{save()}}
function motionHandler(e){if(!stepMotionActive||document.visibilityState!=='visible')return;let a=e.accelerationIncludingGravity||e.acceleration;if(!a)return;let magnitude=Math.sqrt((a.x||0)**2+(a.y||0)**2+(a.z||0)**2);let high=Math.abs(magnitude-9.81)>2;if(high&&!motionHigh&&Date.now()-lastStepPulse>430){lastStepPulse=Date.now();todayStep().motion=Math.min(100000,(todayStep().motion||0)+1);sensorTotal++;if(sensorTotal%25===0){awardSteps();if(page==='steps')render()}}motionHigh=high}
async function toggleMotion(){if(stepMotionActive){window.removeEventListener('devicemotion',motionHandler);stepMotionActive=false;awardSteps();render();toast('Motion beta stopped');return}if(!window.isSecureContext||typeof DeviceMotionEvent==='undefined'){toast('Motion requires a compatible browser and HTTPS');return}try{if(typeof DeviceMotionEvent.requestPermission==='function'){let p=await DeviceMotionEvent.requestPermission();if(p!=='granted')throw Error('Motion permission declined')};stepMotionActive=true;window.addEventListener('devicemotion',motionHandler);toast('Experimental motion steps enabled (keep app open)');render()}catch(e){toast(e.message)}}
function doArenaVictory(){
 const img=$('battleOwn')?.querySelector('img.kin-live');if(!img)return;
 img.src=motionSrc(kin(),'victory');img.dataset.motion='victory';
 setTimeout(()=>{if(img.isConnected){img.src=motionSrc(kin(),'idle');img.dataset.motion='idle'}},2100);
}
function startAI(){battleToken++;battleBusy=false;const options=SPEC.filter(x=>x.id!==kin());myBattle={enemy:options[Math.floor(Math.random()*options.length)].id,hp:100,enemyHp:100,guard:false,enemyGuard:false,over:false,log:['A rival Kin steps into the arena!']};sound('ding');render()}
async function battleMove(move){
 if(!myBattle||myBattle.over||battleBusy)return;
 const selected=MOVES.find(m=>m.id===move);
 if(selected&&level()<selected.level){toast('Unlock this move at level '+selected.level);return}
 if(!selected&&!['guard','heal'].includes(move))return;
 battleBusy=true;const token=++battleToken;let b=myBattle;
 document.querySelectorAll('[data-move]').forEach(x=>x.disabled=true);
 const power=selected?.power||0, multiplier=typeMultiplier(kin(),b.enemy);
 let dmg=power?Math.max(1,Math.round((power+Math.floor(Math.random()*7)+Math.floor(level()/12))*multiplier)):0;
 if(selected){if(b.enemyGuard){dmg=Math.ceil(dmg/2);b.enemyGuard=false}b.log.push(`${spec(kin()).name} used ${selected.id==='special'?spec(kin()).move:selected.name}! ${multiplier>1?'SUPER EFFECTIVE!':multiplier<1?'Resisted':''}`)}
 else if(move==='guard'){b.guard=true;b.log.push(`${spec(kin()).name} braces for impact.`)}
 else b.log.push(`${spec(kin()).name} recovers energy.`);
 playBattleAttack('own',move,dmg);sound(move==='heal'?'feed':'hit');
 await battleDelay(900);if(token!==battleToken)return;
 if(move==='heal')b.hp=Math.min(100,b.hp+20);else if(selected)b.enemyHp=Math.max(0,b.enemyHp-dmg);
 if(b.enemyHp<=0){b.over=true;b.log.push('🏆 Victory! Your Kin wins.');if(!hasCloud()){s.wins++;localXP(35,'Battle')}save();battleBusy=false;render();doArenaVictory();toast('🏆 Victory!');return}
 render();await battleDelay(160);if(token!==battleToken)return;
 const enemyLv=Math.max(1,Math.min(66,level()-2+Math.floor(Math.random()*5)));
 const enemyChoices=MOVES.filter(x=>enemyLv>=x.level), choice=enemyChoices[Math.floor(Math.random()*enemyChoices.length)];
 const enemyMove=Math.random()<.12?'guard':Math.random()<.10?'heal':choice.id;
 let enemyDmg=choice?Math.max(1,Math.round((choice.power+Math.floor(Math.random()*6)+Math.floor(enemyLv/12))*typeMultiplier(b.enemy,kin()))):0;
 if(enemyMove==='guard'){b.enemyGuard=true;b.log.push('Opponent guards.')}
 else if(enemyMove==='heal')b.log.push('Opponent recovers HP.');
 else{if(b.guard){enemyDmg=Math.ceil(enemyDmg/2);b.guard=false}b.log.push(`Opponent used ${enemyMove} for ${enemyDmg} damage!`)}
 playBattleAttack('enemy',enemyMove,enemyDmg);sound('hit');
 await battleDelay(900);if(token!==battleToken)return;
 if(enemyMove==='heal')b.enemyHp=Math.min(100,b.enemyHp+18);
 else if(enemyMove!=='guard')b.hp=Math.max(0,b.hp-enemyDmg);
 if(b.hp<=0){b.over=true;b.log.push('Your Kin fell. Try another strategy!');if(!hasCloud())s.losses++;save()}
 battleBusy=false;render();
}

async function duoStart(id){if(hasCloud()){try{await online.duoCreate(id);render();toast('Share the invite code with your friend!')}catch(e){toast(e.message)}}else{localDuo={id,one:false,two:false};render();toast('Local duo started')}}
async function duoLocal(side){if(!localDuo)return;localDuo[side]=true;if(localDuo.one&&localDuo.two){s.bond+=6;s.food+=1;localXP(140,'Social');log('Duo activity completed: '+DUOS[localDuo.id][0]);toast('🤝 Bond quest completed! +140 XP');localDuo=null}save();render()}
function chooseKin(){openModal(`<div class="eyebrow">Five ancient powers awaken</div><h2>CHOOSE YOUR KIN</h2><p>Pick your companion. All five have original abilities and personalities.</p><div class="kin-grid">${SPEC.map(k=>`<button class="kin-choice ${kin()===k.id?'selected':''}" data-pick="${k.id}">${kinVisual(k.id,'choice-kin')}<b>${k.name}</b><small>${k.type}</small></button>`).join('')}</div><p class="notice">Changing Kin preserves your current progress during this playtest. Separate creature collections are a future expansion.</p>`)}
function newQuest(){openModal(`<div class="eyebrow">Make healthy living your adventure</div><h2>CRAFT A CUSTOM QUEST</h2><label class="label">Your goal</label><input id="customName" maxlength="55" placeholder="Practice drawing for 30 minutes"><label class="label">Category</label><select id="customCat"><option>Learning</option><option>Fitness</option><option>Home</option><option>Care</option><option>Social</option><option>Creativity</option></select><label class="label">Verification</label><select id="customProof"><option value="check">Private check-in</option><option value="timer">Focus timer</option><option value="photo">Before & after photos</option></select><label class="label row"><input id="questPublic" type="checkbox" ${hasCloud()?'checked':''}> Share with every LIFEBOUND player (requires cloud account)</label><p class="notice">Each quest awards 25 XP and is capped to prevent farming. Shared quests must be safe and appropriate for everyone; do not include names, locations, or personal information.</p><button class="primary wide" data-action="makeQuest">Create Quest ✦</button>`)}
function backupExport(){const blob=new Blob([JSON.stringify({format:'lifebound-save-v06',data:s},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`lifebound-save-${today()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1200)}
async function backupImport(f){if(!f)return;try{let j=JSON.parse(await f.text());if(!j.data||!SPEC.find(k=>k.id===j.data.kin)||!Array.isArray(j.data.qualifyingDays))throw Error('Unrecognized LIFEBOUND save');if(!confirm('Replace your local playtest progress? Cloud data will not be overwritten.'))return;s={...fresh(),...j.data};if(!Number.isFinite(s.totalXp)){let earned=Math.max(0,Number(s.xp)||0);for(let i=1;i<Math.max(1,Number(s.level)||1);i++)earned+=70+i*35;s.totalXp=earned}s.bondPresses=Number(s.bondPresses)||0;s.bondRewards=s.bondRewards||{};save();render();toast('Local game restored')}catch(e){toast('Import error: '+e.message)}}
async function cloudAction(name,cb){try{await cb();render();}catch(e){toast('Online error: '+(e.message||e))}}
document.addEventListener('click',async e=>{
 const tab=e.target.closest('[data-tab]');if(tab){page=tab.dataset.tab;render();window.scrollTo({top:0,behavior:'smooth'});return}
 const switchSpecies=e.target.closest('[data-evo-kin]');if(switchSpecies){evoViewKin=switchSpecies.dataset.evoKin;evoViewForm=1;render();return}
 const switchForm=e.target.closest('[data-evo-form]');if(switchForm){evoViewForm=Number(switchForm.dataset.evoForm);render();return}
 const quest=e.target.closest('[data-quest]');if(quest){selectQuest(quest.dataset.quest);return}
 const picked=e.target.closest('[data-pick]');if(picked){const id=picked.dataset.pick;s.kin=id;save();if(hasCloud()){try{await online.profileEdit(prog().handle,id)}catch(err){toast(err.message)}}closeModal();render();toast('Welcome, '+spec(id).name+'!');return}
 const duo=e.target.closest('[data-duo]');if(duo){duoStart(duo.dataset.duo);return}
 const move=e.target.closest('[data-move]');if(move){battleMove(move.dataset.move);return}
 const netmove=e.target.closest('[data-online-move]');if(netmove){await cloudAction('move',async()=>{await online.battleMove(netmove.dataset.onlineMove);if(online.activeBattle.status==='finished')await online.refreshPlayer();sound('hit')});return}
 const report=e.target.closest('[data-report-quest]');if(report){if(!hasCloud())return;if(confirm('Report this public quest as inappropriate?')){try{await online.reportQuest(report.dataset.reportQuest);toast('Report submitted');render()}catch(err){toast(err.message||String(err))}}return}
 const a=e.target.closest('[data-action]');if(!a)return;
 try{switch(a.dataset.action){
  case 'feed':await feedKin();break;
  case 'pet':{
    if(hasCloud()){await online.care('pet')}else{
      s.bondPresses++;s.bond++;s.happiness=Math.min(100,s.happiness+1);
      let count=s.bondRewards[today()]||0;
      if(s.bondPresses%25===0&&count<10){localXP(1,'Care');s.bondRewards[today()]=count+1;toast('💜 25 bonds! +1 XP')}
    }
    save();render();doAnim('bond');if(hasCloud()||s.bondPresses%25!==0)toast('♡ Bond grows · 1 XP per 25 presses');sound('feed');break;
  }
  case 'rest':if(hasCloud())await online.care('rest');else s.energy=Math.min(100,s.energy+20);save();render();doAnim('rest');toast('☾ Kin rested');break;
  case 'pick':chooseKin();break;
  case 'closeModal':closeModal();break;
  case 'skipCinema':document.getElementById('evolutionCinema')?.remove();break;
  case 'captureBefore':{
    const shot=photoHash();if(!shot){toast('Grant camera access first');return}photoStart=shot;
    $('captureBtn').dataset.action='captureAfter';$('captureBtn').textContent='📷 Capture AFTER';
    $('cameraInfo').innerHTML=`Before photo captured at ${new Date(shot.time).toLocaleTimeString()}. Complete your task, then photograph the same area again. Photos never leave this page.`;
    $('photoPreview').innerHTML=`<img class="preview" alt="Before photo preview" src="${shot.thumbnail}">`;
    toast('Before photo captured');break;
  }
  case 'captureAfter':{
    if(!activeQuest||!photoStart)return;
    const next=photoHash();if(!next){toast('Camera is not ready');return}
    if(next.time-photoStart.time<10000){toast('Do the task first; at least 10 seconds must pass.');return}
    let change=photoDifference(photoStart,next);
    if(change<.035){toast('Photos look too similar. Try another after photo.');return}
    const t=activeQuest;await finishQuest(t);break;
  }
  case 'mealSnap':{
    let shot=photoHash();if(!shot){toast('Camera permission is needed for meal photo quests');return}mealCaptured=true;
    $('mealPreview').innerHTML=`<img class="preview" alt="Your meal photo (not saved)" src="${shot.thumbnail}">`;
    $('mealInputs').classList.remove('hide');$('mealSnap').disabled=true;$('mealSnap').textContent='✓ Meal captured';stopCamera();toast('Now choose your meal groups');break;
  }
  case 'mealComplete':{
    if(!mealCaptured||!activeQuest)return toast('Capture a live meal photo first');
    const groups=Array.from(document.querySelectorAll('.mealGroup:checked')).map(el=>el.value);
    const foodGroups=groups.filter(x=>x!=='water').length;
    const bonus=Math.min(35,Math.max(0,foodGroups-1)*10+(groups.includes('water')?5:0));
    await finishQuest(activeQuest,bonus);break;
  }
  case 'confirmCheck':if(activeQuest)await finishQuest(activeQuest);break;
  case 'startTimer':{
    let seconds=parseInt(a.dataset.seconds,10);const target=Date.now()+seconds*1000;
    a.disabled=true;$('timerInfo').textContent='Keep your activity going. The timer completes even when this tab is temporarily inactive.';
    currentTimer=setInterval(()=>{let rem=Math.max(0,Math.ceil((target-Date.now())/1000));if($('timerValue'))$('timerValue').textContent=formatSeconds(rem);if(rem===0){clearInterval(currentTimer);currentTimer=null;if($('finishTimer'))$('finishTimer').disabled=false;if($('timerInfo'))$('timerInfo').textContent='Time completed. Claim your XP!'}},500);
    break;
  }
  case 'finishTimer':if(activeQuest)await finishQuest(activeQuest);break;
  case 'newQuest':newQuest();break;
  case 'makeQuest':{
    const name=$('customName')?.value.trim();if(!name||name.length<3)return toast('Enter a goal with at least 3 characters');
    const id='custom:'+(globalThis.crypto?.randomUUID?.().slice(0,12)||Math.random().toString(36).slice(2,14));
    if(hasCloud()&&$('questPublic')?.checked){await online.publishQuest(name,$('customCat').value,$('customProof').value);closeModal();render();toast('🌍 Quest shared with all signed-in players!');}
    else{s.custom.push({id,name,cat:$('customCat').value,mode:$('customProof').value,description:'Your personally chosen goal',icon:'⭐',xp:25});save();closeModal();render();toast('Private quest created!')};break;
  }
  case 'refreshCommunity':if(hasCloud()){await online.fetchCommunity();render();toast('Quest board refreshed')}break;
  case 'refreshLeaderboard':if(hasCloud()){await online.fetchLeaderboard();render();toast('Rankings updated')}break;
  case 'setSteps':{
    openModal(`<div class="eyebrow">Walking progress</div><h2>UPDATE MY STEPS</h2><p>Enter your total steps from the iPhone Health app or another tracker. The total is self-reported for this browser edition.</p><label class="label" for="manualSteps">Today’s step count</label><input id="manualSteps" type="number" inputmode="numeric" min="0" max="100000" value="${steps()}"><div class="actions"><button class="primary" data-action="confirmSteps">Save steps</button></div>`);break;
  }
  case 'confirmSteps':await setSteps(parseInt($('manualSteps')?.value,10));closeModal();break;
  case 'motion':await toggleMotion();break;
  case 'saveStepGoal':{
    let n=parseInt($('goalNum')?.value,10);if(n<500||n>30000||!Number.isInteger(n))return toast('Choose a goal from 500 to 30,000');s.stepGoal=n;if(hasCloud())await online.setStepGoal(n);save();render();toast('Walking goal saved');break;
  }
  case 'startAI':startAI();break;
  case 'hostBattle':await cloudAction('host',async()=>{await online.battleCreate(kin());toast('Battle created! Share your code')});break;
  case 'showJoinBattle':openModal(`<div class="eyebrow">Online Kin Arena</div><h2>JOIN YOUR FRIEND</h2><p>Enter the eight-character code your friend shared with you.</p><label class="label">Battle invite code</label><input id="battleCode" autocapitalize="characters" maxlength="8" placeholder="A1B2C3D4"><div class="actions"><button class="primary" data-action="joinBattle">⚔ Join battle</button></div>`);break;
  case 'joinBattle':{
    const code=$('battleCode')?.value.trim().toUpperCase();if(!/^[A-F0-9]{8}$/.test(code))return toast('Enter a valid 8-character code');
    await cloudAction('join',async()=>{await online.battleJoin(code,kin());closeModal();toast('Your friend’s battle is ready!')});break;
  }
  case 'copyBattle':await navigator.clipboard.writeText(online.activeBattle.code);toast('Battle code copied');break;
  case 'leaveBattle':online.activeBattle=null;online.unwatch();render();break;
  case 'checkDuo':await cloudAction('check-in',async()=>{await online.duoCheck();if(online.activeDuo.status==='finished'){await online.refreshPlayer();toast('🤝 Duo complete! +140 XP')}});break;
  case 'copyDuo':await navigator.clipboard.writeText(online.activeDuo.code);toast('Duo code copied');break;
  case 'joinDuo':{
    let c=$('joinDuoCode')?.value.trim().toUpperCase();if(!/^[A-F0-9]{8}$/.test(c))return toast('Enter the 8-character invite code');
    await cloudAction('join duo',async()=>{await online.duoJoin(c);toast('You joined the adventure')});break;
  }
  case 'localCheck1':duoLocal('one');break;
  case 'localCheck2':duoLocal('two');break;
  case 'saveName':{
    const name=$('playerName')?.value.trim();if(!name||name.length>24)return toast('Name must be 1–24 characters');s.name=name;save();if(hasCloud())await online.profileEdit(name,kin());render();toast('Trainer name saved');break;
  }
  case 'toggleSound':s.mute=!s.mute;save();render();break;
  case 'saveConfig':{
    let url=$('projectUrl')?.value.trim().replace(/\/$/,'')||'',publishableKey=$('projectKey')?.value.trim()||'';
    if(!/^https:\/\/[^/]+\.supabase\.co$/.test(url)||!publishableKey)return toast('Enter a valid Supabase project URL and public key');
    localStorage.setItem('lifebound-cloud-config',JSON.stringify({url,publishableKey}));online.client=null;
    let ok=await online.init();render();toast(ok?'Cloud project connected. Sign in with email.':'Could not connect. Check your public key.');break;
  }
  case 'signIn':{
    const email=$('email')?.value.trim();if(!/^\S+@\S+\.\S+$/.test(email))return toast('Enter a valid email');
    await online.login(email);toast('✉ Check your email for your secure sign-in link.');break;
  }
  case 'signOut':await online.logout();render();toast('Signed out');break;
  case 'sync':if(hasCloud()){await online.refreshPlayer();await online.checkActive();render();toast('Cloud game refreshed')}break;
  case 'export':backupExport();break;
  case 'import':$('backupInput')?.click();break;
 }
 }catch(err){toast(err.message||String(err))}
});
document.addEventListener('change',e=>{if(e.target?.id==='backupInput')backupImport(e.target.files?.[0])});
$('modal').addEventListener('close',()=>{stopCamera();if(currentTimer){clearInterval(currentTimer);currentTimer=null}});
render();
if(online.isConfigured())online.init().then(()=>render()).catch(e=>console.warn('Cloud not yet available',e));
if('serviceWorker'in navigator && location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
