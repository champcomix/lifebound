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
const STORE='lifebound-v06';
const $=id=>document.getElementById(id);
const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>{const d=new Date(),y=d.getFullYear(),m=String(d.getMonth()+1).padStart(2,'0'),day=String(d.getDate()).padStart(2,'0');return `${y}-${m}-${day}`};
const spec=id=>SPEC.find(k=>k.id===id)||SPEC[0];
const fresh=()=>({name:'Kin Keeper',kin:'nyxara',level:1,xp:0,coins:100,food:3,bond:0,hunger:75,energy:95,happiness:82,qualifyingDays:[],mealHistory:[],wins:0,losses:0,quests:{},custom:[],duos:[],categories:[],log:[],stepsHistory:{},stepGoal:6000,created:Date.now(),mute:false});
let previous={};try{previous=JSON.parse(localStorage.getItem(STORE)||localStorage.getItem('lifebound-v05')||localStorage.getItem('lifebound-v04')||'{}')}catch{}
let s={...fresh(),...previous};for(let prop of ['qualifyingDays','mealHistory','custom','categories','log'])if(!Array.isArray(s[prop]))s[prop]=[];if(!s.quests||typeof s.quests!=='object')s.quests={};if(!s.stepsHistory||typeof s.stepsHistory!=='object')s.stepsHistory={};
let page='home',myBattle=null,localDuo=null,activeQuest=null,cam=null,photoStart=null,mealCaptured=false,currentTimer=null,modalCloseHook=null,actionAnim='',lastSpriteFrame=0,toastTimer=null,stepMotionActive=false,lastStepPulse=0,motionHigh=false,sensorTotal=0;
const online=window.Cloud;
const hasCloud=()=>!!(online.user&&online.player);
const prog=()=>hasCloud()?online.player:null;
const level=()=>hasCloud()?Math.floor(prog().xp/175)+1:s.level;
const money=()=>hasCloud()?prog().coins:s.coins;
const food=()=>hasCloud()?prog().food:s.food;
const bond=()=>hasCloud()?prog().bond:s.bond;
const kin=()=>hasCloud()?prog().kin:s.kin;
const days=()=>hasCloud()?prog().qualifying_days:(s.qualifyingDays||[]).length;
const hunger=()=>hasCloud()?prog().hunger:s.hunger;
const energy=()=>hasCloud()?prog().energy:s.energy;
const stepGoal=()=>hasCloud()?prog().step_goal:(s.stepGoal||6000);
const stage=()=>Math.min(4,1+Math.floor(days()/22));
const needed=l=>70+l*35;
const dayCount=id=>(s.quests[id]||[]).filter(e=>e.day===today()).length;
function save(){try{localStorage.setItem(STORE,JSON.stringify(s))}catch{toast('Device storage full: export a backup')}}
function toast(msg){const el=$('toast');if(!el)return;el.textContent=msg;el.classList.remove('hide');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.add('hide'),3300)}
function log(msg){s.log.unshift(new Date().toLocaleString()+': '+msg);s.log=s.log.slice(0,50)}
function sound(t='ding'){if(s.mute)return;try{const a=new (window.AudioContext||window.webkitAudioContext)(),o=a.createOscillator(),g=a.createGain();o.type=t==='hit'?'sawtooth':'sine';o.frequency.setValueAtTime(t==='hit'?150:t==='feed'?440:700,a.currentTime);o.frequency.exponentialRampToValueAtTime(t==='hit'?70:t==='feed'?880:1050,a.currentTime+.18);g.gain.setValueAtTime(.09,a.currentTime);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+.24);o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+.25);setTimeout(()=>a.close(),400)}catch{}}
function localXP(n,cat){s.xp+=n;s.coins+=Math.max(3,Math.floor(n/5));if(!s.categories.includes(cat))s.categories.push(cat);while(s.xp>=needed(s.level)){s.xp-=needed(s.level);s.level++;s.food++;}save();}
function emerge(){const el=$('celebration');if(el){el.classList.remove('hide');setTimeout(()=>el.classList.add('hide'),1850)};sound('evolve')}
function doAnim(kind){actionAnim=kind;const el=$('heroKin')||$('focusKin');if(!el)return;el.classList.remove('feed-anim','attack-anim');void el.offsetWidth;el.classList.add(kind==='feed'?'feed-anim':'attack-anim');setTimeout(()=>el.classList.remove('feed-anim','attack-anim'),1600)}

function svgKin(id,phase=0,scale=1){let k=spec(id),a=k.accent,c=k.color,d=k.dark,p=Math.sin(phase*2*Math.PI),q=Math.cos(phase*2*Math.PI),st=stage(),extra=st>=4?1.45:st>=4?1.3:st===2?1.12:1;let body='';if(id==='longwei'){body=`<path d="M65 185 Q115 ${155+9*p} 126 110 Q148 52 199 82 Q249 112 265 61" fill="none" stroke="${d}" stroke-width="37" stroke-linecap="round"/><path d="M65 185 Q115 ${155+9*p} 126 110 Q148 52 199 82 Q249 112 265 61" fill="none" stroke="${c}" stroke-width="24" stroke-linecap="round"/><path d="M65 185 Q115 ${155+9*p} 126 110 Q148 52 199 82 Q249 112 265 61" fill="none" stroke="${a}" stroke-width="3" stroke-dasharray="5 9"/><path d="M253 48L274 24 280 52 296 46 289 67 277 76 257 69Z" fill="${c}" stroke="${a}" stroke-width="3"/><path d="M265 49L258 18 273 34 283 12 285 47" fill="${a}"/><circle cx="282" cy="53" r="4" fill="#e24b91"/><path d="M280 66Q308 83 317 65 M265 69Q245 90 242 105" fill="none" stroke="${a}" stroke-width="3"/>`;}
else if(id==='anukhet'){body=`<path d="M67 159L86 103 159 96 215 118 222 164 201 171 192 146 175 146 163 199 149 199 144 149 111 153 100 200 84 200 85 153Z" fill="${d}" stroke="${c}" stroke-width="4"/><path d="M181 108L185 44 201 68 215 29 220 99 247 113 243 132 207 137 185 126Z" fill="${d}" stroke="${a}" stroke-width="4"/><path d="M188 95L198 85 211 89" stroke="${a}" fill="none" stroke-width="3"/><path d="M206 107L220 108" stroke="#b879ff" stroke-width="5"/><path d="M175 125L221 135 225 145 179 137Z" fill="${a}"/><path d="M70 139Q35 117 51 88" stroke="${d}" stroke-width="14" fill="none"/><path d="M93 115L148 112" stroke="${a}" stroke-width="3"/>`;}
else if(id==='veyra'){body=`<path d="M64 155Q98 112 163 125L209 141 221 160 184 160 167 193 152 193 157 160 115 165 95 195 79 195 88 153Z" fill="${d}" stroke="${c}" stroke-width="4"/><path d="M183 131L190 91 211 108 225 86 241 118 261 126 257 148 230 153 214 146Z" fill="${d}" stroke="${a}" stroke-width="4"/><path d="M217 124L233 121" stroke="${a}" stroke-width="5"/><path d="M67 144Q20 116 45 69Q58 50 67 71" fill="none" stroke="${d}" stroke-width="13"/><path d="M105 140L120 132 134 144 150 131 162 140 M189 141L204 130" stroke="${a}" stroke-width="5" fill="none"/>`;}
else if(id==='zyphren'){body=`<path d="M116 171L130 118 165 103 190 122 199 171 184 193 166 188 160 158 145 159 135 191 119 187Z" fill="${d}" stroke="${c}" stroke-width="4"/><path d="M128 112L124 61 145 79 164 47 184 77 199 61 195 111 177 130 146 132Z" fill="${c}" stroke="${a}" stroke-width="4"/><path d="M139 106L152 108 157 116 144 115 M167 116L172 108 185 105 180 115" fill="${a}"/><path d="M127 139L91 161 82 147 M188 140L226 158 235 143" fill="none" stroke="${c}" stroke-width="12" stroke-linecap="round"/><path d="M146 185L125 212 M179 186L194 212" stroke="${c}" stroke-width="13"/><circle cx="78" cy="142" r="10" fill="${a}" opacity=".8"/><circle cx="239" cy="140" r="10" fill="${a}" opacity=".8"/>`;}
else{body=`<path d="M70 150L100 106 161 108 195 129 214 159 194 166 180 150 168 196 153 196 152 158 117 158 100 195 84 195 91 153Z" fill="${d}" stroke="${c}" stroke-width="4"/><path d="M130 115L97 ${65+10*p} 143 80 158 34 171 92 208 108" fill="${d}" stroke="${a}" stroke-width="4"/><path d="M158 119L183 ${60+8*p} 201 86 234 66 222 133" fill="${d}" stroke="${a}" stroke-width="4"/><path d="M187 113L196 74 217 92 232 76 250 107 267 116 258 142 225 148 206 134Z" fill="${d}" stroke="${c}" stroke-width="4"/><path d="M223 116L240 115" stroke="${a}" stroke-width="5"/><path d="M70 145Q36 134 42 96" fill="none" stroke="${d}" stroke-width="14"/><path d="M115 140L142 132 159 142" fill="none" stroke="${a}" stroke-width="4"/>`;}
let marks=st>1?`<circle cx="153" cy="72" r="${st*4}" fill="${a}" opacity=".45"/><path d="M92 205L112 217 131 205" fill="none" stroke="${a}" stroke-width="${st}"/>`:'';return `<svg viewBox="0 0 330 240" role="img" aria-label="${k.name}, original ${k.type} creature"><defs><radialGradient id="g${id}"><stop stop-color="${a}" stop-opacity=".45"/><stop offset="1" stop-color="${a}" stop-opacity="0"/></radialGradient></defs><ellipse cx="166" cy="209" rx="110" ry="19" fill="url(#g${id})"/><g transform="translate(0 ${5*p}) scale(${extra}) translate(${(1-extra)*160/extra} ${(1-extra)*120/extra})">${body}${marks}</g>${st>=4?`<circle cx="165" cy="115" r="105" stroke="${a}" stroke-dasharray="6 14" fill="none" opacity=".3"/>`:''}</svg>`}

function progressBar(percent,extra=''){return `<div class="progress ${extra}"><span style="width:${Math.max(0,Math.min(100,percent))}%"></span></div>`}
function creature(id=kin(),css=''){return `<div class="sprite-box ${css}">${svgKin(id,0)}</div>`}
function renderNav(){let tabs=[['home','⌂','Home'],['quests','✦','Quests'],['steps','♧','Steps'],['arena','⚔','Battle'],['duo','♧','Duo'],['profile','☷','Profile']];$('tabs').innerHTML=tabs.map(([id,ic,title])=>`<button class="tab ${page===id?'active':''}" data-tab="${id}" aria-label="${title}"><b>${ic}</b>${title}</button>`).join('')}
function render(){
 const k=spec(kin());$('wallet').innerHTML=`✦ Lv ${level()} <span>·</span> 🪙 ${money()}`;
 $('netStatus').innerHTML=hasCloud()?'● Online account':'● Solo mode';$('netStatus').style.color=hasCloud()?'#84f7cc':'#d7b7f9';renderNav();
 let html='';
 if(page==='home'){
  html=`<section class="hero"><div class="hero-content"><div class="hero-copy"><div class="overline">✦ The world grows with you</div><h1>LIVE YOUR LIFE.<br><em>RAISE YOUR KIN.</em></h1><p>Every real-life win makes your companion stronger. The bond is yours to build.</p><div class="badge-line"><span>${k.emoji} ${k.name}</span><span>FORM ${stage()} / 4</span></div><div class="actions"><button class="primary small" data-action="feed">🍲 Feed Kin</button><button class="ghost small" data-action="pick">Choose Kin</button></div></div><div class="hero-kin" id="heroKin">${svgKin(kin(),0)}</div></div></section>
  <div class="layout"><section class="panel glow"><div class="panel-title"><div><div class="eyebrow">Your companion</div><h2>${k.name} <span class="level">LV. ${level()}</span></h2><div class="section-sub">${k.title} · ${k.type} Kin</div></div><span class="tinybadge">✦ BOND ${bond()}</span></div>
    <div class="row" style="justify-content:space-between;font-size:12px"><span>Experience</span><b class="goldtext">${hasCloud()?prog().xp:s.xp} XP</b></div>${progressBar(hasCloud()?prog().xp%175/175*100:s.xp/needed(s.level)*100)}
    <div class="stats"><div class="stat"><div class="stat-icon">🍎</div><b>${hunger()}%</b><small>Fullness</small></div><div class="stat"><div class="stat-icon">💜</div><b>${bond()}</b><small>Kin Bond</small></div><div class="stat"><div class="stat-icon">⚡</div><b>${energy()}%</b><small>Energy</small></div></div>
    <div class="actions"><button class="primary" data-action="feed">🍎 Feed (${food()})</button><button data-action="pet">♡ Bond</button><button data-action="rest">☾ Rest</button></div>
   </section>
   <section class="panel"><div class="panel-title"><div><div class="eyebrow">The 66-day promise</div><h2>Evolution Journey</h2></div><span class="tinybadge">🌱 ${days()}/66</span></div>
    <div class="evo-day"><strong>${days()}</strong> / 66 <small>QUALIFYING DAYS</small></div>${progressBar(days()/66*100)}
    <div class="evo-steps">${[[22,'AWAKEN'],[44,'ASCEND'],[66,'ULTIMATE']].map(([n,x])=>`<div class="evo-step ${days()>=n?'done':''}"><div class="tinykin">${days()>=n?'✦':'◇'}</div><b>DAY ${n}</b><small>${x}</small></div>`).join('')}</div>
    <p class="section-sub">Sign in and complete a quest to count a day. Missing a day never erases the days you've earned.</p></section></div>
   <div class="layout"><section class="panel"><div class="panel-title"><div><div class="eyebrow">Today's focus</div><h2>Little Wins. Big Power.</h2></div><button class="small ghost" data-tab="quests">All quests →</button></div>
   ${[TASKS[7],TASKS[0],TASKS[4]].map(t=>`<div class="quest-row"><div class="quest-icon">${t.icon}</div><div class="quest-desc"><b>${t.name}</b><small>${t.description}</small></div><div class="xp">+${t.xp} XP</div><button class="small ${dayCount(t.id)?'ghost':'primary'}" data-quest="${t.id}">Go</button></div>`).join('')}</section>
   <section class="panel"><div class="panel-title"><div><div class="eyebrow">Steps to greatness</div><h2>Walk With Your Kin</h2></div><span class="tinybadge">👟 Bonus XP</span></div><div class="row" style="justify-content:space-between"><div><div class="step-number">${steps().toLocaleString()}</div><small>STEPS TODAY</small></div><div class="step-points">+${walkXP()} / 80 XP</div></div>${progressBar(steps()/stepGoal()*100,'mint')}<div class="actions"><button data-tab="steps" class="aqua">Explore Steps →</button><button data-tab="arena">⚔ Arena</button></div></section></div>`;
 }
 if(page==='quests'){
  html=`<div class="panel"><div class="panel-title"><div><div class="eyebrow">Action becomes power</div><h1>DAILY QUESTS</h1></div><span class="tinybadge">✦ ${days()} / 66 days</span></div><p>Finish real-life tasks to raise your Kin. Photos are used for chores and meals. Hygiene and private tasks never require body or financial photos.</p><div class="three"><div class="slot"><b>${Object.values(s.quests).flat().filter(x=>x.day===today()).length}</b><small>Quests today</small></div><div class="slot"><b>${(s.categories||[]).length}</b><small>Life categories</small></div><div class="slot"><b>${food()}</b><small>Food inventory</small></div></div></div>
  <section class="panel" style="margin-top:14px"><div class="panel-title"><h2>Real-Life Missions</h2><span class="tinybadge">8/day online cap</span></div>${[...TASKS,...s.custom].map(t=>`<div class="quest-row"><div class="quest-icon">${t.icon||'⭐'}</div><div class="quest-desc"><b>${safe(t.name)}</b><small>${safe(t.description||'Your custom life goal')} · ${safe(t.cat)}</small><span class="tinybadge">${t.mode==='photo'?'📷 Before / After':t.mode==='meal'?'📷 Meal':t.mode==='timer'?'⏱ Timer':'✓ Check-in'}</span></div><div class="quest-actions"><div class="xp">+${t.xp}</div><button class="small primary" data-quest="${safe(t.id)}" ${dayCount(t.id)>=(t.id.startsWith('custom:')?1:2)?'disabled':''}>${dayCount(t.id)>=(t.id.startsWith('custom:')?1:2)?'Done':'Start'}</button></div></div>`).join('')}</section>
  <section class="panel" style="margin-top:14px"><div class="eyebrow">Forge your own path</div><h2>Custom Quest Forge</h2><p>Add a healthy goal that's missing from the list. Bonus XP is capped to keep progression fair.</p><button class="primary" data-action="newQuest">✦ Create a quest</button></section>`;
 }
 if(page==='steps'){
  html=`<section class="panel glow"><div class="eyebrow">Every step counts</div><h1>WALK WITH YOUR KIN</h1><p>Walking is optional, but it earns extra XP and strengthens your daily routine. Your creature moves while you explore.</p><div class="walk-world"><div class="walk-kin" id="focusKin">${svgKin(kin(),0)}</div></div><div class="row" style="justify-content:space-between;align-items:end;margin:17px 0"><div><div class="step-number">${steps().toLocaleString()}</div><small>OF ${(s.stepGoal||6000).toLocaleString()} DAILY STEP GOAL</small></div><div class="step-points">+${walkXP()} / 80 XP</div></div>${progressBar(steps()/stepGoal()*100,'mint')}
    <div class="actions"><button class="primary" data-action="setSteps">📱 Update Step Total</button><button class="aqua" data-action="motion">${stepMotionActive?'■ Stop Motion Beta':'👟 Motion Beta'}</button></div><p class="notice">iPhone Safari cannot read Apple Health steps in the background. Motion Beta estimates steps only while this page is open; you can enter your daily Apple Health total instead.</p></section>
    <div class="layout"><section class="panel"><h2>Step Milestones</h2><p>Receive cumulative bonuses up to 80 XP per day.</p>${[1000,2000,3000,4000,5000,6000,7000,8000].map(n=>`<div class="quest-row"><div class="quest-icon">${steps()>=n?'✓':'♧'}</div><div class="quest-desc"><b>${n.toLocaleString()} steps</b><small>${steps()>=n?'Reached!':'Still to explore'}</small></div><span class="xp">${n/1000*10} XP total</span></div>`).join('')}</section>
    <section class="panel"><h2>Daily Walking Goal</h2><p>Set the goal that works for your body and schedule.</p><label class="label" for="goalNum">Daily steps target</label><input id="goalNum" type="number" min="500" max="30000" step="500" value="${stepGoal()}"><div class="actions"><button data-action="saveStepGoal" class="primary">Save Goal</button></div><div class="sep"></div><h3>Walk Together</h3><p>Complete a social walking challenge with a friend through Kin Bonds.</p><button data-tab="duo">🤝 Duo Walk →</button></section></div>`;
 }
 if(page==='arena'){
  let k=spec(kin()), opp=spec(myBattle?.enemy||'veyra');
  html=`<div class="panel"><div class="eyebrow">Master the powers within</div><h1>THE KIN ARENA</h1><p>Fast turn-based battles with powerful special abilities. Try an AI duel or challenge a friend online when your game server is connected.</p><div class="battle-stage"><div><div class="fighter-info"><span>${k.name}</span><span>${myBattle?.hp??100} HP</span></div>${progressBar(myBattle?.hp??100,'mint')}<div id="battleOwn" class="sprite-box"><div class="kin-frame" style="background-image:url(assets/${kin()}-frames.webp)"></div></div></div><div class="vs">VS</div><div><div class="fighter-info"><span>${opp.name}</span><span>${myBattle?.enemyHp??100} HP</span></div>${progressBar(myBattle?.enemyHp??100,'mint')}<div id="battleEnemy" class="sprite-box"><div class="kin-frame enemy-frame" style="background-image:url(assets/${opp.id}-frames.webp)"></div></div></div></div>
  <div class="combat-log">${myBattle?.log?.slice(-4).map(t=>safe(t)).join('<br>')||'Your challenger is waiting. Start an AI duel!'}</div>
  <div class="battle-moves"><button class="primary" data-move="strike" ${!myBattle||myBattle.over?'disabled':''}>⚔ Strike</button><button data-move="special" ${!myBattle||myBattle.over?'disabled':''}>✦ ${k.move}</button><button data-move="guard" ${!myBattle||myBattle.over?'disabled':''}>🛡 Guard</button><button data-move="heal" ${!myBattle||myBattle.over?'disabled':''}>💚 Recover</button></div><div class="actions"><button class="gold" data-action="startAI">⚔ New AI Duel</button></div></div>
  <section class="panel" style="margin-top:14px"><div class="panel-title"><div><div class="eyebrow">Live, real opponents</div><h2>Online PvP Arena</h2></div><span class="tinybadge">${hasCloud()?'● ONLINE':'○ SETUP REQUIRED'}</span></div>${renderOnlineBattle()}</section>`;
 }
 if(page==='duo'){
  html=`<div class="panel"><div class="eyebrow">Two friends, one shared adventure</div><h1>KIN BONDS</h1><p>Create a real-world adventure and share an invitation code. When both players check in on their own phones, both earn Bond XP.</p><div class="two">${Object.entries(DUOS).map(([id,[title,icon]])=>`<div class="slot"><div style="font-size:36px">${icon}</div><h3>${title}</h3><small>Shared adventure · +70 XP</small><div class="actions" style="justify-content:center"><button class="small primary" data-duo="${id}">Start</button></div></div>`).join('')}</div></div>
  <section class="panel" style="margin-top:14px"><div class="eyebrow">Adventure status</div><h2>${hasCloud()?'Your online duo':'Local playtest duo'}</h2>${renderDuoStatus()}
  ${hasCloud()?`<div class="sep"></div><label class="label" for="joinDuoCode">Friend's adventure code</label><div class="setting-row"><input id="joinDuoCode" maxlength="8" placeholder="8-character code"><button data-action="joinDuo" class="aqua">Join</button></div>`:`<p class="notice">For separate phones, connect both players to the same Supabase backend in Profile. Local mode is a shared-device demonstration.</p>`}</section>`;
 }
 if(page==='profile'){
  let cfg=online.config();
  html=`<div class="panel"><div class="eyebrow">Keeper's sanctuary</div><h1>MY LIFEBOUND PROFILE</h1><div class="three" style="margin:17px 0"><div class="slot"><b>${level()}</b><small>Player level</small></div><div class="slot"><b>${days()}</b><small>Growth days</small></div><div class="slot"><b>${hasCloud()?prog().wins:s.wins}</b><small>Arena victories</small></div></div>
  <label class="label">Trainer name</label><div class="setting-row"><input id="playerName" maxlength="24" value="${safe(hasCloud()?prog().handle:s.name)}"><button data-action="saveName">Save</button></div><div class="actions"><button data-action="pick">🐉 Change Kin</button><button data-action="toggleSound">${s.mute?'🔇 Enable sound':'🔊 Mute sound'}</button></div></div>
  <div class="layout"><section class="panel"><div class="panel-title"><div><div class="eyebrow">Real multiplayer and permanent saves</div><h2>Cloud Connection</h2></div><span class="cloud-flag ${hasCloud()?'':'off'}">${hasCloud()?'● SIGNED IN':'○ NOT CONNECTED'}</span></div>
  ${hasCloud()?`<p>Signed in as <b>${safe(online.user.email||'player')}</b>. Your verified online quest records, Kin stats, battle wins, and evolution days are stored in your cloud account.</p><div class="actions"><button data-action="sync" class="aqua">↻ Refresh save</button><button data-action="signOut">Sign out</button></div>`:
  `<p>${online.isConfigured()?'Backend configured. Sign in with an email magic link to create your cloud Kin.':'To unlock two-phone battles and cloud saves, connect a free Supabase project first.'}</p><label class="label">Email for secure magic-link sign-in</label><input type="email" id="email" placeholder="you@example.com" autocomplete="email"><div class="actions"><button class="primary" data-action="signIn" ${online.isConfigured()?'':'disabled'}>✉ Send sign-in link</button></div>`}
  <div class="sep"></div><h3>Backend configuration</h3><p class="notice">Creator setup: Enter your Supabase project URL and public publishable key. Publish both in config.js for every player. Never use a service-role or secret key.</p>
  <label class="label" for="projectUrl">Project URL</label><input id="projectUrl" value="${safe(cfg.url||'')}" placeholder="https://your-project.supabase.co"><label class="label" for="projectKey">Public publishable / anon key</label><input id="projectKey" value="${safe(cfg.publishableKey||'')}" placeholder="sb_publishable_… or anon public key"><div class="actions"><button data-action="saveConfig">Connect Project</button></div>
  </section>
  <section class="panel"><h2>Backups & Privacy</h2><p>Your offline game lives in this browser. Export a save before clearing Safari data. Cloud progression is earned on the server and does not automatically import unverified local XP.</p><div class="actions"><button data-action="export">↓ Export local save</button><button data-action="import">↑ Restore backup</button><input class="hide" id="backupInput" type="file" accept="application/json"></div><div class="sep"></div><h3>Quest privacy</h3><p class="notice">Photos remain in your camera session: they are not uploaded or saved by LIFEBOUND. Meals are self-described; appearance does not diagnose health. Don't photograph bodies, bank records, or other people without permission.</p><div class="sep"></div><h3>Activity log</h3><div class="combat-log">${(s.log||[]).slice(0,8).map(safe).join('<br>')||'Your adventure begins here.'}</div></section></div>`;
 }
 $('view').innerHTML=html;
}
function renderOnlineBattle(){
 if(!hasCloud())return `<div class="online-card"><b>ONLINE BATTLES ARE READY FOR A BACKEND</b><p>Connect Supabase in Profile to battle a friend on a different device. AI battles already work offline.</p><button class="aqua" data-tab="profile">Set up online play →</button></div>`;
 let b=online.activeBattle;
 if(!b)return `<div class="two"><button data-action="hostBattle" class="primary">➕ Host a battle</button><button data-action="showJoinBattle">🔑 Join with code</button></div><p class="sub">Matches are real multiplayer. Each turn is validated by the server.</p>`;
 let mine=online.user.id===b.host, myhp=mine?b.host_hp:b.guest_hp,otherhp=mine?b.guest_hp:b.host_hp,isTurn=b.next_actor===online.user.id;
 return `<div class="online-card"><div class="panel-title"><h3>${b.status==='waiting'?'Waiting for your friend':b.status==='finished'?'Battle finished':'Battle in progress'}</h3><span class="tinybadge">CODE: ${safe(b.code)}</span></div>${b.status==='waiting'?`<p>Send this code to a friend. They tap <b>Join with code</b> on their phone.</p><button class="gold" data-action="copyBattle">Copy invite code</button>`:
 `<div class="two"><div><b>Your Kin</b><h3>${myhp} HP</h3>${progressBar(myhp,'mint')}</div><div><b>Opponent</b><h3>${otherhp} HP</h3>${progressBar(otherhp,'mint')}</div></div><p>${b.status==='finished'?(b.winner===online.user.id?'🏆 Victory! You won.':'Your Kin fought valiantly!'):isTurn?'⚡ YOUR TURN — choose an action':'Waiting for opponent to move…'}</p><div class="battle-moves">${['strike','special','guard','heal'].map((a,i)=>`<button class="${i===0?'primary':''}" data-online-move="${a}" ${!isTurn||b.status!=='active'?'disabled':''}>${['⚔ Strike','✦ Special','🛡 Guard','💚 Recover'][i]}</button>`).join('')}</div>`}
  <div class="actions"><button data-action="sync" class="small">↻ Refresh</button><button data-action="leaveBattle" class="small ghost">Close match view</button></div><div class="combat-log">${(b.events||[]).slice(-5).map(e=>safe(e.text+(e.damage?' −'+e.damage+' HP':''))).join('<br>')||'Invite code ready'}</div></div>`;
}
function renderDuoStatus(){let d=hasCloud()?online.activeDuo:localDuo;
 if(!d)return `<p>Choose a duo adventure above to begin.</p>`;
 let id=d.kind||d.id,title=DUOS[id]?.[0]||'Shared adventure';
 if(hasCloud())return `<div class="online-card"><h3>${safe(title)}</h3><p>Share your code with a friend: <b class="goldtext">${safe(d.code)}</b></p><div class="two"><div class="slot"><b>${d.host_done?'✓':'◯'}</b><small>Host check-in</small></div><div class="slot"><b>${d.guest_done?'✓':'◯'}</b><small>Friend check-in</small></div></div><p>${d.status==='waiting'?'Waiting for a friend to join…':d.status==='finished'?'Complete! Both players earned +70 XP and +6 Bond.':'Both players must confirm their activity.'}</p><div class="actions"><button class="primary" data-action="checkDuo" ${d.status!=='active'||(online.user.id===d.host?d.host_done:d.guest_done)?'disabled':''}>✓ My task is complete</button><button data-action="copyDuo">Copy code</button><button data-action="sync">↻ Refresh</button></div></div>`;
 return `<div class="online-card"><h3>${safe(title)}</h3><p>Use two check-ins on this device to demonstrate a shared adventure.</p><div class="two"><button data-action="localCheck1" ${d.one?'disabled':''}>${d.one?'✓ Player 1':'Player 1 check-in'}</button><button data-action="localCheck2" ${d.two?'disabled':''}>${d.two?'✓ Player 2':'Player 2 check-in'}</button></div></div>`;
}
window.onCloudUpdate=()=>{render()};
function openModal(html){stopCamera();let d=$('modal');d.innerHTML=html+'<div class="actions"><button class="ghost" data-action="closeModal">Close</button></div>';d.showModal()}
function closeModal(){if(currentTimer){clearInterval(currentTimer);currentTimer=null}stopCamera();$('modal')?.close();activeQuest=null;photoStart=null;mealCaptured=false}
async function startCamera(){try{if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia)throw Error('Camera requires HTTPS in Safari');cam=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280}}});const v=$('camera');if(!v)throw Error('Camera view missing');v.srcObject=cam;await v.play();return true}catch(e){if($('cameraInfo'))$('cameraInfo').textContent='Camera unavailable: '+e.message;toast('Camera needs permission and HTTPS.');return false}}
function stopCamera(){if(cam){cam.getTracks().forEach(t=>t.stop());cam=null}}
function photoHash(){const v=$('camera');if(!v?.videoWidth)return null;let c=document.createElement('canvas');c.width=144;c.height=108;let x=c.getContext('2d',{willReadFrequently:true});x.drawImage(v,0,0,c.width,c.height);let pixels=x.getImageData(0,0,c.width,c.height).data;let gray=[];for(let i=0;i<pixels.length;i+=64)gray.push((pixels[i]+pixels[i+1]+pixels[i+2])/765);return {time:Date.now(),gray,thumbnail:c.toDataURL('image/jpeg',.7)}}
function photoDifference(a,b){if(!a||!b||!a.gray.length)return 0;let diff=0;for(let i=0;i<a.gray.length;i++)diff+=Math.abs(a.gray[i]-b.gray[i]);return diff/a.gray.length}
function selectQuest(id){const t=[...TASKS,...s.custom].find(t=>t.id===id);if(!t)return;
 if(dayCount(t.id)>=(t.id.startsWith('custom:')?1:2)){toast('You already reached this quest’s daily limit');return}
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
  if(t.id==='meal')doAnim('feed');
  if(stage()>prev){emerge();toast('✦ EVOLUTION! Your Kin reached form '+stage())}else toast('✦ Quest finished! +'+(t.xp+bonus)+' XP');sound();
 }catch(e){toast('Could not claim: '+(e.message||e))}
}
function formatSeconds(s){return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`}
async function feedKin(){try{if(food()<1)throw Error('Earn food through quests first');if(hasCloud())await online.feed();else{s.food--;s.bond+=2;localXP(5,'Care')};if(!hasCloud()){s.hunger=Math.min(100,s.hunger+24);s.happiness=Math.min(100,s.happiness+5)}save();render();doAnim('feed');sound('feed');toast('Yum! Kin fed · +2 Bond')}catch(e){toast(e.message||String(e))}}
function todayStep(){if(!s.stepsHistory[today()])s.stepsHistory[today()]={manual:0,motion:0,awarded:0};return s.stepsHistory[today()]}
function steps(){let st=todayStep();return Math.max(0,st.manual||0,st.motion||0,hasCloud()?(online.stepToday?.best_steps||0):0)}
function walkXP(){return Math.min(80,Math.floor(steps()/1000)*10)}
async function setSteps(n){if(!Number.isInteger(n)||n<0||n>100000){toast('Enter a step total between 0 and 100,000');return}let item=todayStep();item.manual=Math.max(item.manual||0,n);await awardSteps();render()}
async function awardSteps(){let d=todayStep(),newXp=walkXP(),delta=Math.max(0,newXp-(d.awarded||0));if(delta){if(hasCloud()){try{await online.claimSteps(steps())}catch(e){toast('Cloud step save: '+e.message);return}}else localXP(delta,'Fitness');d.awarded=newXp;save();toast('👟 Step milestone! +'+delta+' bonus XP');sound();}else{save()}}
function motionHandler(e){if(!stepMotionActive||document.visibilityState!=='visible')return;let a=e.accelerationIncludingGravity||e.acceleration;if(!a)return;let magnitude=Math.sqrt((a.x||0)**2+(a.y||0)**2+(a.z||0)**2);let high=Math.abs(magnitude-9.81)>2;if(high&&!motionHigh&&Date.now()-lastStepPulse>430){lastStepPulse=Date.now();todayStep().motion=Math.min(100000,(todayStep().motion||0)+1);sensorTotal++;if(sensorTotal%25===0){awardSteps();if(page==='steps')render()}}motionHigh=high}
async function toggleMotion(){if(stepMotionActive){window.removeEventListener('devicemotion',motionHandler);stepMotionActive=false;awardSteps();render();toast('Motion beta stopped');return}if(!window.isSecureContext||typeof DeviceMotionEvent==='undefined'){toast('Motion requires a compatible browser and HTTPS');return}try{if(typeof DeviceMotionEvent.requestPermission==='function'){let p=await DeviceMotionEvent.requestPermission();if(p!=='granted')throw Error('Motion permission declined')};stepMotionActive=true;window.addEventListener('devicemotion',motionHandler);toast('Experimental motion steps enabled (keep app open)');render()}catch(e){toast(e.message)}}
function startAI(){const options=SPEC.filter(x=>x.id!==kin());myBattle={enemy:options[Math.floor(Math.random()*options.length)].id,hp:100,enemyHp:100,guard:false,enemyGuard:false,over:false,log:['A wild rival Kin approaches!']};sound('ding');render()}
function battleMove(move){if(!myBattle||myBattle.over)return;
 let b=myBattle,dmg=move==='special'?24+Math.floor(Math.random()*12):13+Math.floor(Math.random()*12);
 if(move==='guard'){b.guard=true;b.log.push(spec(kin()).name+' braces behind a shield.')}
 else if(move==='heal'){b.hp=Math.min(100,b.hp+20);b.log.push('Your Kin recovered 20 HP.')}
 else{if(b.enemyGuard){dmg=Math.round(dmg/2);b.enemyGuard=false}b.enemyHp=Math.max(0,b.enemyHp-dmg);b.log.push(`${spec(kin()).name} used ${move==='special'?spec(kin()).move:'Strike'} for ${dmg} damage!`)}
 sound('hit');doAnim('attack');
 if(b.enemyHp<=0){b.over=true;b.log.push('🏆 Victory! Your Kin wins.');if(!hasCloud()){s.wins++;localXP(35,'Battle')}save();render();toast('🏆 Victory!');return}
 let enemyMove=Math.random()<.13?'guard':Math.random()<.13?'heal':Math.random()<.27?'special':'strike';let enemyDmg=enemyMove==='special'?25:14;
 if(enemyMove==='guard'){b.enemyGuard=true;b.log.push('Opponent prepares a guard.')}
 else if(enemyMove==='heal'){b.enemyHp=Math.min(100,b.enemyHp+15);b.log.push('Opponent recovered HP.')}
 else{if(b.guard){enemyDmg=Math.ceil(enemyDmg/2);b.guard=false};b.hp=Math.max(0,b.hp-enemyDmg);b.log.push(`Opponent used ${enemyMove} for ${enemyDmg} damage!`)}
 if(b.hp<=0){b.over=true;b.log.push('Your Kin fell. Try another strategy!');if(!hasCloud())s.losses++;save()}
 render();
}
async function duoStart(id){if(hasCloud()){try{await online.duoCreate(id);render();toast('Share the invite code with your friend!')}catch(e){toast(e.message)}}else{localDuo={id,one:false,two:false};render();toast('Local duo started')}}
async function duoLocal(side){if(!localDuo)return;localDuo[side]=true;if(localDuo.one&&localDuo.two){s.bond+=6;s.food+=1;localXP(70,'Social');log('Duo activity completed: '+DUOS[localDuo.id][0]);toast('🤝 Bond quest completed! +70 XP');localDuo=null}save();render()}
function chooseKin(){openModal(`<div class="eyebrow">Five ancient powers awaken</div><h2>CHOOSE YOUR KIN</h2><p>Pick your companion. All five have original abilities and personalities.</p><div class="kin-grid">${SPEC.map(k=>`<button class="kin-choice ${kin()===k.id?'selected':''}" data-pick="${k.id}"><img class="portrait" src="assets/${k.id}-portrait.webp" alt="${k.name}, original ${k.type} Kin"><b>${k.name}</b><small>${k.type}</small></button>`).join('')}</div><p class="notice">Changing Kin preserves your current progress during this playtest. Separate creature collections are a future expansion.</p>`)}
function newQuest(){openModal(`<div class="eyebrow">Make healthy living your adventure</div><h2>CRAFT A CUSTOM QUEST</h2><label class="label">Your goal</label><input id="customName" maxlength="55" placeholder="Practice drawing for 30 minutes"><label class="label">Category</label><select id="customCat"><option>Learning</option><option>Fitness</option><option>Home</option><option>Care</option><option>Social</option><option>Creativity</option></select><label class="label">Verification</label><select id="customProof"><option value="check">Private check-in</option><option value="timer">Focus timer</option><option value="photo">Before & after photos</option></select><p class="notice">Custom quests award 25 XP. Online accounts can claim a specific custom quest once daily, up to eight daily quests total.</p><button class="primary wide" data-action="makeQuest">Create Quest ✦</button>`)}
function backupExport(){const blob=new Blob([JSON.stringify({format:'lifebound-save-v06',data:s},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`lifebound-save-${today()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1200)}
async function backupImport(f){if(!f)return;try{let j=JSON.parse(await f.text());if(!j.data||!SPEC.find(k=>k.id===j.data.kin)||!Array.isArray(j.data.qualifyingDays))throw Error('Unrecognized LIFEBOUND save');if(!confirm('Replace your local playtest progress? Cloud data will not be overwritten.'))return;s={...fresh(),...j.data};save();render();toast('Local game restored')}catch(e){toast('Import error: '+e.message)}}
async function cloudAction(name,cb){try{await cb();render();}catch(e){toast('Online error: '+(e.message||e))}}
document.addEventListener('click',async e=>{
 const tab=e.target.closest('[data-tab]');if(tab){page=tab.dataset.tab;render();window.scrollTo({top:0,behavior:'smooth'});return}
 const quest=e.target.closest('[data-quest]');if(quest){selectQuest(quest.dataset.quest);return}
 const picked=e.target.closest('[data-pick]');if(picked){const id=picked.dataset.pick;s.kin=id;save();if(hasCloud()){try{await online.profileEdit(prog().handle,id)}catch(err){toast(err.message)}}closeModal();render();toast('Welcome, '+spec(id).name+'!');return}
 const duo=e.target.closest('[data-duo]');if(duo){duoStart(duo.dataset.duo);return}
 const move=e.target.closest('[data-move]');if(move){battleMove(move.dataset.move);return}
 const netmove=e.target.closest('[data-online-move]');if(netmove){await cloudAction('move',async()=>{await online.battleMove(netmove.dataset.onlineMove);if(online.activeBattle.status==='finished')await online.refreshPlayer();sound('hit')});return}
 const a=e.target.closest('[data-action]');if(!a)return;
 try{switch(a.dataset.action){
  case 'feed':await feedKin();break;
  case 'pet':if(hasCloud())await online.care('pet');else{s.happiness=Math.min(100,s.happiness+4);s.bond++}save();render();doAnim('feed');toast('♡ Your Kin feels loved!');sound('feed');break;
  case 'rest':if(hasCloud())await online.care('rest');else s.energy=Math.min(100,s.energy+20);save();render();toast('☾ Kin rested');break;
  case 'pick':chooseKin();break;
  case 'closeModal':closeModal();break;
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
    const id='custom:'+(crypto.randomUUID?.().slice(0,12)||Math.random().toString(36).slice(2,14));
    s.custom.push({id,name,cat:$('customCat').value,mode:$('customProof').value,description:'Your personally chosen goal',icon:'⭐',xp:25});save();closeModal();render();toast('Quest created!');break;
  }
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
  case 'checkDuo':await cloudAction('check-in',async()=>{await online.duoCheck();if(online.activeDuo.status==='finished'){await online.refreshPlayer();toast('🤝 Duo complete! +70 XP')}});break;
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
function animationLoop(ms){if(ms-lastSpriteFrame>130){lastSpriteFrame=ms;
 for(let id of ['heroKin','focusKin']){let el=$(id);if(!el)continue;const idKin=id==='battleEnemy'?(myBattle?.enemy||'veyra'):kin();el.innerHTML=svgKin(idKin,ms/3500)}
 }requestAnimationFrame(animationLoop)}
render();requestAnimationFrame(animationLoop);
if(online.isConfigured())online.init().then(()=>render()).catch(e=>console.warn('Cloud not yet available',e));
if('serviceWorker'in navigator && location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
