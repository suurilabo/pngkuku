/* Shared progress for all games. One record per player, kept in this phone's browser storage.
   Games call KK.rec('<game>') to get that game's record for the current player, then KK.save(). */
(function(){
  const KEY='kuku-v1';
  let db=null;
  try{db=JSON.parse(localStorage.getItem(KEY));}catch(e){}
  if(!db||!db.players)db={players:[],cur:null,rec:{}};
  const write=()=>{try{localStorage.setItem(KEY,JSON.stringify(db));}catch(e){}};
  /* saving also checks the rank: if the player moved up, show the "rank up" screen */
  const save=()=>{write();try{const p=KK.player();if(!p)return;const now=KK.rankOf(p.id);if(now<(p.rank||21)){const from=p.rank||21;p.rank=now;write();KK.rankUp(now,from);}}catch(e){}};
  const COLORS=['#c8102e','#e0a100','#2fa86b','#4aa3df','#a66cff','#ff7a59','#111111','#d94f9a'];
  const sum=o=>Object.values(o||{}).reduce((a,b)=>a+(+b||0),0);
  const cnt=o=>Object.values(o||{}).filter(Boolean).length;
  /* ★ per game: what can be earned, and what this player has */
  const GAMES=[
    {id:'whatis',name:'What is ×?',path:'what-is/index.html',max:18,stars:r=>sum(r.lv)},
    {id:'build',name:'Build the Table',path:'build-table/index.html',max:18,stars:r=>cnt(r.done)+cnt(r.fast)},
    {id:'cards',name:'Card game',path:'cards/index.html',max:12,stars:r=>sum(r.lv)},
    {id:'split',name:'Split the Dots',path:'split-dots/index.html',max:14,stars:r=>cnt(r.fin)+cnt(r.two)},
    {id:'secrets',name:'Table secrets',path:'secrets/index.html',max:18,stars:r=>sum(r.lv)}
  ];
  /* Games open one after another, in the order of the textbook:
     What is × first; Build the Table when What is × is finished; Card game when the 2, 5, 3 and 4 tables are built;
     Split the Dots, Table secrets and the medal challenge when all nine tables are built. */
  const builtAll=R=>[1,2,3,4,5,6,7,8,9].every(t=>(R.build||{}).done&&R.build.done[t]);
  const OPEN={
    whatis:()=>true,
    build:R=>[1,2,3].every(i=>((R.whatis||{}).lv||{})[i]>=6),
    cards:R=>[2,5,3,4].every(t=>(R.build||{}).done&&R.build.done[t]),
    split:builtAll, secrets:builtAll, medal:builtAll
  };
  const NEED={build:'Finish What is × to open',cards:'Build the 2, 5, 3 and 4 tables to open',split:'Build all the tables to open',secrets:'Build all the tables to open',medal:'Build all the tables to open'};
  /* Ranks 15 (first) to 1 (top), like abacus grades. Stars from any game count, so a child can start anywhere.
     One session reaches the first rank (15) at most; later ranks come slowly. From rank 14 the stars must come from at least 2 games, from rank 10 from at least 3,
     and from rank 5 every game needs at least 3 stars, so one game alone is not enough. */
  const RANKS=[[15,2],[14,8],[13,13],[12,18],[11,23],[10,28],[9,33],[8,38],[7,44],[6,50],[5,56],[4,62],[3,68],[2,74],[1,79]];
  const RULE=r=>r<=5?{each:3}:r<=10?{games:3}:r<=14?{games:2}:{};
  /* the medal game is not counted in stars: it gives bronze, silver and gold medals */
  const MEDALS=['','Bronze','Silver','Gold'];
  const KK={
    db,save,COLORS,GAMES,MEDALS,
    RANKS,
    rankOf(id){const t=KK.total(id),per=GAMES.map(g=>KK.starsOf(id,g.id));let best=21;
      for(const [r,need] of RANKS){const R=RULE(r);if(t<need)break;if(R.games&&per.filter(x=>x>0).length<R.games)break;if(R.each&&per.some(x=>x<R.each))break;best=r;}
      return best;},
    nextOf(id){const cur=KK.rankOf(id),nx=RANKS.find(([r])=>r===cur-1)||(cur===21?RANKS[0]:null);if(!nx)return null;
      const [r,need]=nx,t=KK.total(id),per=GAMES.map(g=>KK.starsOf(id,g.id)),R=RULE(r);
      const gap=Math.max(0,need-t);let block='';
      if(R.games&&per.filter(x=>x>0).length<R.games)block=`Get stars in ${R.games} different games`;
      if(R.each&&per.some(x=>x<R.each))block=`Get ${R.each} stars in every game`;
      const prevNeed=(RANKS.find(([q])=>q===cur)||[0,0])[1];
      return{rank:r,need,gap,block,frac:Math.max(0,Math.min(1,(t-prevNeed)/Math.max(1,need-prevNeed)))};},
    badge(r,size){size=size||44;const t=r>20?'–':r;const col=r<=4?'#ffb703':r<=8?'#a66cff':r<=12?'#4aa3df':'#2fa86b';
      return`<svg viewBox="0 0 48 54" width="${size}" height="${size*54/48}" aria-label="${r>20?'No rank yet':'Rank '+r}"><path d="M24 2L45 10V28C45 41 35 49 24 52C13 49 3 41 3 28V10Z" fill="${col}" stroke="rgba(0,0,0,.18)" stroke-width="2"/><path d="M24 7L40 13V28C40 38 32 44 24 47C16 44 8 38 8 28V13Z" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="1.5"/><text x="24" y="${String(t).length>1?33:34}" text-anchor="middle" font-family="Fredoka,system-ui,sans-serif" font-weight="600" font-size="${String(t).length>1?18:21}" fill="#fff">${t}</text></svg>`;},
    rankUp(now,from){
      const p=KK.player();const o=document.createElement('div');o.className='kkrank';
      const name=p?p.name.replace(/[<>&"]/g,''):'';
      o.innerHTML=`<div class="kkr-box"><p class="kkr-top">${from>20?'Your first rank!':'You moved up!'}</p><div class="kkr-b">${KK.badge(now,120)}</div><p class="kkr-t">Rank ${now}</p>${name?`<p class="kkr-n">${name}</p>`:''}<p class="kkr-s">${now>1?`Next: Rank ${now-1}`:'You reached the top rank!'}</p><p class="kkr-tap">Tap to go on</p></div>`;
      if(!document.getElementById('kkr-css')){const s=document.createElement('style');s.id='kkr-css';s.textContent=`.kkrank{position:fixed;top:0;right:0;bottom:0;left:0;z-index:60;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle,#fff8df 0%,#ffe6a6 45%,#14202b 100%);cursor:pointer;font-family:Fredoka,system-ui,sans-serif;text-align:center;color:#273449}.kkr-top{margin:0;font:800 18px Nunito,system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#b47b00}.kkr-t{margin:4px 0 0;font-weight:600;font-size:clamp(40px,12vw,60px);line-height:1}.kkr-n{margin:4px 0 0;font-weight:600;font-size:28px;color:#62708a}.kkr-s{margin:10px 0 0;font:700 16px Nunito,system-ui,sans-serif;color:#62708a}.kkr-tap{margin:14px 0 0;font:700 14px Nunito,system-ui,sans-serif;color:#fff;opacity:.9}@media(prefers-reduced-motion:no-preference){.kkr-b{animation:kkrIn .9s cubic-bezier(.2,1.6,.4,1) both}@keyframes kkrIn{from{transform:scale(.2) rotate(-200deg);opacity:0}to{transform:none;opacity:1}}.kkr-t,.kkr-n{animation:kkrUp .5s .45s both}@keyframes kkrUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}}`;document.head.appendChild(s);}
      const show=()=>{document.body.appendChild(o);
        try{const a=new (window.AudioContext||window.webkitAudioContext)();[523,659,784,1047,1319].forEach((f,i)=>{const os=a.createOscillator(),g=a.createGain(),t=a.currentTime+i*.12;os.type='triangle';os.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.16,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.3);os.connect(g).connect(a.destination);os.start(t);os.stop(t+.35);});}catch(e){}
        let ok=false;setTimeout(()=>ok=true,1200);o.addEventListener('click',()=>{if(ok)o.remove();});};
      /* wait a moment so the game's own "well done" shows first */
      setTimeout(show,1800);
    },
    NEED,
    isOpen(id,game){return !!db.openAll||OPEN[game]((db.rec[id])||{});},
    openAll(on){db.openAll=!!on;write();},
    medalOf(id){return(((db.rec[id]||{}).medal)||{}).medal||0;},
    bestOf(id){return(((db.rec[id]||{}).medal)||{}).best||0;},
    player(){return db.players.find(p=>p.id===db.cur)||null;},
    choose(id){db.cur=id;save();},
    add(name,color){const id='p'+Date.now().toString(36);db.players.push({id,name:name.slice(0,14),color});db.rec[id]={};db.cur=id;save();return id;},
    remove(id){db.players=db.players.filter(p=>p.id!==id);delete db.rec[id];if(db.cur===id)db.cur=null;save();},
    rec(game){const id=db.cur||'guest';db.rec[id]=db.rec[id]||{};return db.rec[id][game]=db.rec[id][game]||{};},
    starsOf(id,game){const r=((db.rec[id]||{})[game])||{};const g=GAMES.find(x=>x.id===game);return Math.min(g.max,g.stars(r));},
    total(id){return GAMES.reduce((a,g)=>a+KK.starsOf(id,g.id),0);},
    /* a small bar at the top of each game: Home, and who is playing */
    bar(){
      const p=KK.player(),el=document.createElement('div');el.className='kkbar';
      el.innerHTML=`<a href="../index.html" aria-label="Home"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M3 11l9-7l9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" fill="currentColor"/></svg>Home</a><span>${p?`<i style="background:${p.color}"></i>${p.name.replace(/[<>&]/g,'')}${KK.medalOf(p.id)?` <b style="display:inline-block;width:14px;height:14px;border-radius:7px;background:${['','#cd7f32','#9aa5b1','#ffb703'][KK.medalOf(p.id)]}" title="${KK.MEDALS[KK.medalOf(p.id)]} medal"></b>`:''}`:'Guest'}</span>`;
      const w=document.querySelector('.wrap');w.insertBefore(el,w.firstChild);
      const s=document.createElement('style');s.textContent=`.kkbar{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:0 0 8px;font:700 15px Nunito,system-ui,sans-serif}.kkbar a{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 12px;border-radius:18px;background:var(--card);border:2px solid var(--line);color:var(--ink);text-decoration:none}.kkbar span{display:inline-flex;align-items:center;gap:6px;color:var(--soft)}.kkbar i{width:12px;height:12px;border-radius:6px;display:inline-block}@media(max-width:819px){.kkbar{flex:none;margin:0 0 6px;font-size:14px}.kkbar a{min-height:32px}}`;
      document.head.appendChild(s);
    }
  };
  window.KK=KK;
  if('serviceWorker' in navigator&&location.protocol==='https:'){
    const here=document.currentScript&&document.currentScript.src;
    if(here)navigator.serviceWorker.register(new URL('sw.js',here).href).catch(()=>{});
  }
})();
