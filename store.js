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
      o.innerHTML=`<div class="kkr-box"><p class="kkr-top">${from>20?'Your first rank!':KK.rankName(now)!==KK.rankName(from)?'You are a '+KK.rankName(now)+' now!':'You moved up!'}</p><div class="kkr-b">${KK.badge(now,120)}</div><p class="kkr-t">Rank ${now}</p><p class="kkr-nm">${KK.rankName(now)}</p>${name?`<p class="kkr-n">${name}</p>`:''}<p class="kkr-s">${now>1?`Next: Rank ${now-1} · ${KK.rankName(now-1)}`:'You reached the top rank!'}</p><p class="kkr-tap">Tap to go on</p></div>`;
      if(!document.getElementById('kkr-css')){const s=document.createElement('style');s.id='kkr-css';s.textContent=`.kkrank{position:fixed;top:0;right:0;bottom:0;left:0;z-index:60;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle,#fff8df 0%,#ffe6a6 45%,#14202b 100%);cursor:pointer;font-family:Fredoka,system-ui,sans-serif;text-align:center;color:#273449}.kkr-top{margin:0;font:800 18px Nunito,system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#b47b00}.kkr-t{margin:4px 0 0;font-weight:600;font-size:clamp(40px,12vw,60px);line-height:1}.kkr-nm{margin:2px 0 0;font-weight:600;font-size:26px;color:#ce1126}.kkr-n{margin:4px 0 0;font-weight:600;font-size:28px;color:#62708a}.kkr-s{margin:10px 0 0;font:700 16px Nunito,system-ui,sans-serif;color:#62708a}.kkr-tap{margin:14px 0 0;font:700 14px Nunito,system-ui,sans-serif;color:#fff;opacity:.9}@media(prefers-reduced-motion:no-preference){.kkr-b{animation:kkrIn .9s cubic-bezier(.2,1.6,.4,1) both}@keyframes kkrIn{from{transform:scale(.2) rotate(-200deg);opacity:0}to{transform:none;opacity:1}}.kkr-t,.kkr-n{animation:kkrUp .5s .45s both}@keyframes kkrUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}}`;document.head.appendChild(s);}
      const show=()=>{document.body.appendChild(o);
        try{const a=new (window.AudioContext||window.webkitAudioContext)();[523,659,784,1047,1319].forEach((f,i)=>{const os=a.createOscillator(),g=a.createGain(),t=a.currentTime+i*.12;os.type='triangle';os.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.16,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.3);os.connect(g).connect(a.destination);os.start(t);os.stop(t+.35);});}catch(e){}
        let ok=false;setTimeout(()=>ok=true,1200);o.addEventListener('click',()=>{if(ok)o.remove();});};
      /* wait a moment so the game's own "well done" shows first */
      setTimeout(show,1800);
    },
    /* first visit to a game: its animal says what to do, then flies away */
    INTRO:{
      whatis:{who:'Kapul the cuscus',title:'What is ×?',goal:'Find out what × means.',how:['Are the groups the same?','Make equal groups.','Write it with ×.'],bye:'You can do it'},
      build:{who:'Kumul the bird of paradise',title:'Build the Table',goal:'Build each times table, one row at a time.',how:['Pick a table at the top.','Add one more group.','Find the new answer.'],bye:'Build them all'},
      cards:{who:'Puk Puk the crocodile',title:'Card game',goal:'Play with times table cards.',how:['Bigger? Pick the bigger card.','Same: find two cards with the same answer.','2 players: race a friend to 5.'],bye:'Have fun'},
      split:{who:'Sikau the tree kangaroo',title:'Split the Dots',goal:'Cut a big fact into two facts you know.',how:['Tap between the balls to cut.','Find the red part and the gold part.','Add them to get the total.'],bye:'Cut it up'},
      secrets:{who:'Muruk the cassowary',title:'Table secrets',goal:'Find the secrets hiding in the times table.',how:['Jump: count on in jumps.','Swap: 3 × 4 is the same as 4 × 3.','Find: spot the answers in the table.'],bye:'Find them all'},
      medal:{who:'Kokomo the hornbill',title:'Medal challenge',goal:'Answer times facts to win medals.',how:['Bronze: get 30 right. You have 3 hearts.','Silver and gold: a clock, and no mistakes!','Type the answer on the number keys.'],bye:'Go for gold'},
      medal2:{who:'Kokomo the hornbill',title:'the silver challenge',goal:'Now it gets hard!',how:['81 questions.','One mistake and you start again.','There is a clock: 8 seconds, then faster.'],bye:'Go for silver'},
      medal3:{who:'Kokomo the hornbill',title:'the gold challenge',goal:'Only times table stars win gold!',how:['81 questions. No mistakes.','The clock starts at 5 seconds.','At the end: only 2 seconds!'],bye:'Go for gold'}
    },
    intro(game,force,done){
      const I=KK.INTRO[game];if(!I)return false;
      const p=KK.player(),box=p?(p.intro||(p.intro={})):(db.introGuest||(db.introGuest={}));
      if(box[game]&&!force)return false;
      const name=p?p.name.replace(/[<>&"]/g,''):'';
      const calm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
      const src=document.getElementById('bird');
      const pet=src?src.outerHTML.replace(/\sid="bird"/,'').replace(/class="[^"]*"/,'class="kki-pet"'):'';
      if(!document.getElementById('kki-css')){const s=document.createElement('style');s.id='kki-css';s.textContent=`
.kki{position:fixed;top:0;right:0;bottom:0;left:0;z-index:55;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(20,32,43,.55);font-family:Nunito,system-ui,sans-serif;color:#273449;overflow:hidden;transition:background .5s}
.kki.out{background:rgba(20,32,43,0)}
.kki-card{position:relative;width:min(380px,100%);background:#fff;border-radius:24px;padding:74px 20px 18px;box-shadow:0 12px 40px rgba(0,0,0,.3);text-align:left}
.kki-petbox{position:absolute;left:50%;top:-70px;width:130px;height:130px;margin-left:-65px}
.kki-pet{width:130px;height:130px;display:block}
.kki-who{margin:0;text-align:center;font-weight:800;font-size:14px;color:#62708a}
.kki-hi{margin:2px 0 0;text-align:center;font:600 26px Fredoka,system-ui,sans-serif;line-height:1.15}
.kki-goal{margin:8px 0 10px;text-align:center;font-weight:700;font-size:17px}
.kki ol{list-style:none;margin:0 0 14px;padding:0;display:grid;gap:8px}
.kki li{display:flex;gap:10px;align-items:center;font-weight:700;font-size:16px;line-height:1.3;background:#f3f6fa;border-radius:14px;padding:8px 10px}
.kki li b{flex:none;width:28px;height:28px;border-radius:14px;background:#4aa3df;color:#fff;display:flex;align-items:center;justify-content:center;font:600 16px Fredoka,system-ui,sans-serif}
.kki-go{display:block;width:100%;min-height:56px;border:0;border-radius:18px;background:#2fa86b;color:#fff;font:600 24px Fredoka,system-ui,sans-serif;cursor:pointer;box-shadow:0 4px 0 #1f7a4c}
.kki-go:active{transform:translateY(3px);box-shadow:0 1px 0 #1f7a4c}
.kki-bye{position:absolute;left:0;right:0;top:34%;text-align:center;font:600 clamp(34px,10vw,52px) Fredoka,system-ui,sans-serif;color:#fff;text-shadow:0 3px 0 #e85d04,0 6px 18px rgba(0,0,0,.35);pointer-events:none;opacity:0}
.kki-bye small{display:block;font-size:.55em}
.kki-fly{position:absolute;width:130px;height:130px;pointer-events:none}
.kki-field{position:absolute;left:0;right:0;bottom:0;background:repeating-linear-gradient(90deg,#5fae4f 0 60px,#6dbb5d 60px 120px);border-top:4px solid #fff}
.kki-line{position:absolute;top:0;bottom:0;width:6px;background:#fff}
.kki-posts{position:absolute;bottom:40%}
.kki-ball{position:absolute;right:-4px;top:62px;transform:rotate(-20deg)}
.kki-try{position:absolute;left:0;right:0;top:16%;text-align:center;font:700 clamp(70px,24vw,130px) Fredoka,system-ui,sans-serif;color:#ffb703;text-shadow:0 5px 0 #ce1126,0 10px 24px rgba(0,0,0,.4);pointer-events:none;opacity:0}
.kki-bit{position:absolute;width:12px;height:12px;border-radius:3px;pointer-events:none}
@media(prefers-reduced-motion:no-preference){
.kki-card{animation:kkiCard .45s .15s cubic-bezier(.2,1.4,.4,1) both}
.kki-petbox{animation:kkiDrop .8s cubic-bezier(.3,1.6,.5,1) both}
.kki-pet{animation:kkiBob 1.6s 1s ease-in-out infinite}
.kki li{animation:kkiUp .35s both}.kki li:nth-child(1){animation-delay:.5s}.kki li:nth-child(2){animation-delay:.75s}.kki li:nth-child(3){animation-delay:1s}
.kki-go{animation:kkiUp .35s 1.25s both}
@keyframes kkiCard{from{transform:scale(.6);opacity:0}to{transform:none;opacity:1}}
@keyframes kkiDrop{0%{transform:translateY(-110vh) rotate(-30deg)}100%{transform:none}}
@keyframes kkiBob{0%,100%{transform:none}50%{transform:translateY(-6px) rotate(4deg)}}
@keyframes kkiUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
}`;document.head.appendChild(s);}
      const o=document.createElement('div');o.className='kki';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label',I.title);
      o.innerHTML=`<div class="kki-card"><div class="kki-petbox">${pet}</div><p class="kki-who">${I.who}</p><p class="kki-hi">${name?`Hi ${name}!`:'Hi!'} Welcome to<br>${I.title}</p><p class="kki-goal">${I.goal}</p><ol>${I.how.map((h,i)=>`<li><b>${i+1}</b><span>${h}</span></li>`).join('')}</ol><button class="kki-go" type="button">Let's go!</button></div>`;
      document.body.appendChild(o);
      const tone=(seq,type)=>{try{const a=KK._ac||(KK._ac=new (window.AudioContext||window.webkitAudioContext)());seq.forEach(([f,d,f2],i)=>{const os=a.createOscillator(),g=a.createGain(),t=a.currentTime+i*.09;os.type=type||'triangle';os.frequency.setValueAtTime(f,t);if(f2)os.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.14,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+d);os.connect(g).connect(a.destination);os.start(t);os.stop(t+d+.05);});}catch(e){}};
      const go=o.querySelector('.kki-go');go.focus({preventScroll:true});
      go.addEventListener('click',()=>{
        box[game]=1;write();go.disabled=true;
        const card=o.querySelector('.kki-card'),pb=o.querySelector('.kki-petbox'),r=pb.getBoundingClientRect();
        if(calm){o.remove();done&&done();return;}
        /* a rugby try: the animal grabs the ball, runs, dives over the line, then runs off */
        const W=innerWidth,H=innerHeight,FH=Math.min(260,H*.36),LINE=W*.78;
        const ball=`<svg viewBox="0 0 40 26" width="40" height="26"><ellipse cx="20" cy="13" rx="18" ry="11" fill="#a0522d" stroke="#6b3419" stroke-width="2"/><path d="M12 13H28M16 9v8M20 9v8M24 9v8" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>`;
        const field=document.createElement('div');field.className='kki-field';field.style.height=FH+'px';
        field.innerHTML=`<i class="kki-line" style="left:${LINE}px"></i><svg class="kki-posts" style="left:${LINE+10}px" viewBox="0 0 60 150" width="60" height="150"><path d="M8 150V0M52 150V0M8 70H52" stroke="#fff" stroke-width="5" stroke-linecap="round"/></svg>`;
        o.appendChild(field);
        card.animate([{transform:'none',opacity:1},{transform:'scale(.7) translateY(40px)',opacity:0}],{duration:350,easing:'ease-in',fill:'forwards'});
        field.animate([{transform:'translateY(100%)'},{transform:'none'}],{duration:400,delay:150,easing:'ease-out',fill:'both'});
        pb.style.visibility='hidden';
        const fly=document.createElement('div');fly.className='kki-fly';fly.innerHTML=pet+`<span class="kki-ball">${ball}</span>`;
        const gy=H-FH*.55-110;fly.style.left='0px';fly.style.top='0px';o.appendChild(fly);
        const X=x=>x-65;
        fly.animate([
          {transform:`translate(${r.left}px,${r.top}px)`},
          {transform:`translate(${X(W*.08)}px,${gy}px) scale(.9)`,offset:.12},
          {transform:`translate(${X(W*.22)}px,${gy-24}px) scale(.9)`,offset:.2},
          {transform:`translate(${X(W*.36)}px,${gy}px) scale(.9)`,offset:.28},
          {transform:`translate(${X(W*.50)}px,${gy-24}px) scale(.9)`,offset:.36},
          {transform:`translate(${X(LINE-70)}px,${gy}px) scale(.9)`,offset:.44},
          {transform:`translate(${X(LINE+20)}px,${gy+40}px) scale(.9) rotate(70deg)`,offset:.52},
          {transform:`translate(${X(LINE+20)}px,${gy+40}px) scale(.9) rotate(70deg)`,offset:.72},
          {transform:`translate(${X(LINE)}px,${gy-60}px) scale(1) rotate(0deg)`,offset:.8},
          {transform:`translate(${W+60}px,${gy-140}px) scale(.8) rotate(20deg)`}
        ],{duration:3400,easing:'linear',fill:'forwards'});
        const step=(i)=>setTimeout(()=>tone([[180,.06]],'square'),450+i*160);for(let i=0;i<9;i++)step(i);
        const crowd=()=>{try{const a=KK._ac||(KK._ac=new (window.AudioContext||window.webkitAudioContext)()),n=a.sampleRate*1.6,bf=a.createBuffer(1,n,a.sampleRate),d=bf.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain(),t=a.currentTime;s.buffer=bf;f.type='bandpass';f.frequency.value=900;f.Q.value=.6;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.25,t+.25);g.gain.exponentialRampToValueAtTime(.0001,t+1.6);s.connect(f).connect(g).connect(a.destination);s.start(t);}catch(e){}};
        const big=document.createElement('div');big.className='kki-try';big.textContent='TRY!';o.appendChild(big);
        big.animate([{opacity:0,transform:'scale(.2) rotate(-12deg)'},{opacity:1,transform:'scale(1.25) rotate(-6deg)',offset:.25},{opacity:1,transform:'scale(1) rotate(-6deg)',offset:.8},{opacity:0,transform:'scale(1.3) rotate(-6deg)'}],{duration:1300,delay:1750,fill:'both'});
        const bye=document.createElement('div');bye.className='kki-bye';bye.innerHTML=`${I.bye}${name?', '+name:''}!<small>Good luck!</small>`;o.appendChild(bye);
        bye.animate([{opacity:0,transform:'scale(.3)'},{opacity:1,transform:'scale(1.1)',offset:.3},{opacity:1,transform:'scale(1)',offset:.8},{opacity:0,transform:'scale(1.2)'}],{duration:1500,delay:2950,fill:'both'});
        setTimeout(()=>{crowd();tone([[523,.25],[659,.25],[784,.25],[1047,.5]]);
          const cols=['#ce1126','#ffb703','#000','#fff','#2fa86b','#4aa3df'];
          for(let i=0;i<50;i++){const b=document.createElement('i');b.className='kki-bit';b.style.background=cols[i%cols.length];b.style.left=LINE+'px';b.style.top=(gy+70)+'px';if(i%3===0)b.style.borderRadius='50%';o.appendChild(b);
            const a=-Math.PI*Math.random(),d=120+Math.random()*Math.max(W,H)*.45;
            b.animate([{transform:'translate(0,0) rotate(0)',opacity:1},{transform:`translate(${Math.cos(a)*d}px,${Math.sin(a)*d+200}px) rotate(${Math.random()*720}deg)`,opacity:0}],{duration:1400+Math.random()*900,delay:Math.random()*300,easing:'cubic-bezier(.2,.7,.4,1)',fill:'both'});}
        },1770);
        setTimeout(()=>o.classList.add('out'),4200);
        setTimeout(()=>{o.remove();done&&done();},4700);
      });
      return true;
    },
    /* rugby names for the ranks */
    rankName(r){return r>20?'':r===1?'Kumul captain':r<=4?'Kumul':r<=8?'Star player':r<=12?'Club player':'Rookie';},
    /* a correct answer scores a try: a small pop and 4 points in the top bar */
    pts:0,
    tryPop(){
      KK.pts+=4;
      const bar=document.querySelector('.kkbar');let pill=document.querySelector('.kkpts');
      if(bar&&!pill){pill=document.createElement('b');pill.className='kkpts';bar.insertBefore(pill,bar.lastChild);}
      if(pill){pill.innerHTML=`${KK.BALL(18)}<span>${KK.pts}</span>`;pill.animate&&pill.animate([{transform:'scale(1.35)'},{transform:'none'}],{duration:350});}
      if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
      const t=document.createElement('div');t.className='kktry';t.innerHTML=`${KK.BALL(26)}TRY! <small>+4</small>`;document.body.appendChild(t);
      const a=t.animate([{opacity:0,transform:'translate(-50%,10px) scale(.6) rotate(-6deg)'},{opacity:1,transform:'translate(-50%,0) scale(1.1) rotate(-6deg)',offset:.25},{opacity:1,transform:'translate(-50%,-10px) scale(1) rotate(-6deg)',offset:.7},{opacity:0,transform:'translate(-50%,-34px) scale(.9) rotate(-6deg)'}],{duration:900,easing:'ease-out'});
      a.onfinish=()=>t.remove();
    },
    BALL(w){return`<svg viewBox="0 0 40 26" width="${w}" height="${w*.65}" aria-hidden="true" style="flex:none"><ellipse cx="20" cy="13" rx="18" ry="11" fill="#a0522d" stroke="#6b3419" stroke-width="2"/><path d="M12 13H28M16 9v8M20 9v8M24 9v8" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>`;},
    NEED,
    isOpen(id,game){return !!db.openAll||OPEN[game]((db.rec[id])||{});},
    openAll(on){db.openAll=!!on;write();},
    medalOf(id){return(((db.rec[id]||{}).medal)||{}).medal||0;},
    bestOf(id){return(((db.rec[id]||{}).medal)||{}).best||0;},
    player(){return db.players.find(p=>p.id===db.cur)||null;},
    choose(id){db.cur=id;save();},
    add(name,color){const id='p'+Date.now().toString(36);db.players.push({id,name:name.slice(0,14),color});db.rec[id]={};db.cur=id;save();return id;},
    remove(id){db.players=db.players.filter(p=>p.id!==id);delete db.rec[id];if(db.cur===id)db.cur=null;save();},
    rec(game){KK._g=game;const id=db.cur||'guest';db.rec[id]=db.rec[id]||{};return db.rec[id][game]=db.rec[id][game]||{};},
    starsOf(id,game){const r=((db.rec[id]||{})[game])||{};const g=GAMES.find(x=>x.id===game);return Math.min(g.max,g.stars(r));},
    total(id){return GAMES.reduce((a,g)=>a+KK.starsOf(id,g.id),0);},
    /* a small bar at the top of each game: Home, and who is playing */
    bar(){
      const p=KK.player(),el=document.createElement('div');el.className='kkbar';
      el.innerHTML=`<a href="../index.html" aria-label="Home"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M3 11l9-7l9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" fill="currentColor"/></svg>Home</a><span>${p?`<i style="background:${p.color}"></i>${p.name.replace(/[<>&]/g,'')}${KK.medalOf(p.id)?` <b style="display:inline-block;width:14px;height:14px;border-radius:7px;background:${['','#cd7f32','#9aa5b1','#ffb703'][KK.medalOf(p.id)]}" title="${KK.MEDALS[KK.medalOf(p.id)]} medal"></b>`:''}`:'Guest'}</span>`;
      const w=document.querySelector('.wrap');w.insertBefore(el,w.firstChild);
      const s=document.createElement('style');s.textContent=`.kkbar{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:0 0 8px;font:700 15px Nunito,system-ui,sans-serif}.kkbar a{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 12px;border-radius:18px;background:var(--card);border:2px solid var(--line);color:var(--ink);text-decoration:none}.kkbar span{display:inline-flex;align-items:center;gap:6px;color:var(--soft)}.kkbar i{width:12px;height:12px;border-radius:6px;display:inline-block}.kkpts{display:inline-flex;align-items:center;gap:4px;margin-left:auto;margin-right:8px;padding:2px 10px;border-radius:14px;background:#fff4d6;color:#8a5a00;font:600 16px Fredoka,system-ui,sans-serif}.kktry{position:fixed;left:50%;top:22%;z-index:50;display:flex;align-items:center;gap:6px;padding:6px 16px;border-radius:22px;background:#ffb703;color:#fff;font:700 28px Fredoka,system-ui,sans-serif;text-shadow:0 2px 0 #ce1126;box-shadow:0 6px 16px rgba(0,0,0,.2);pointer-events:none;opacity:0}.kktry small{font-size:18px}@media(max-width:819px){.kkbar{flex:none;margin:0 0 6px;font-size:14px}.kkbar a{min-height:32px}}`;
      document.head.appendChild(s);
      if(KK._g)setTimeout(()=>KK.intro(KK._g),350);
    }
  };
  window.KK=KK;
  /* ---- debug mode (for the teacher testing the app) ----
     Turn on: add ?debug=1 to the address. Turn off: ?debug=0 or the button in the panel.
     A small DEBUG button then shows on every page. */
  try{const m=/[?&]debug=([01])/.exec(location.search);if(m){db.debug=m[1]==='1';write();}}catch(e){}
  const dbgExtra=[];
  KK.dbgAdd=(label,fn)=>{dbgExtra.push([label,fn]);};
  function dbgPanel(){
    const p=KK.player(),R=p?(db.rec[p.id]||(db.rec[p.id]={})):null;
    const full={whatis:()=>({lv:{1:6,2:6,3:6}}),build:()=>{const d={};for(let t=1;t<=9;t++)d[t]=1;return{done:{...d},fast:{...d}};},cards:()=>({lv:{1:6,2:6,3:6}}),split:()=>{const d={};for(let t=3;t<=9;t++)d[t]=1;return{fin:{...d},two:{...d}};},secrets:()=>({lv:{1:6,2:6,3:6}})};
    const o=document.createElement('div');o.className='kkd';
    const btn=(id,t)=>`<button type="button" data-d="${id}">${t}</button>`;
    o.innerHTML=`<div class="kkd-box"><h3>Debug${p?' · '+p.name.replace(/[<>&]/g,''):''}</h3>
<p>${btn('open',db.openAll?'Close games (textbook order)':'Open all games')}${btn('intro','Show intros again')}</p>
${p?`<h4>Fill stars</h4><p>${GAMES.map(g=>btn('fill:'+g.id,g.name)).join('')}${btn('fill:all','All games')}</p>
<h4>Medal</h4><p>${btn('medal:0','None')}${btn('medal:1','Bronze')}${btn('medal:2','Silver')}${btn('medal:3','Gold')}</p>
<p>${btn('clear','Clear this player')}</p>`:'<p>Pick a player first.</p>'}
${dbgExtra.length?`<h4>This page</h4><p>${dbgExtra.map((x,i)=>btn('x:'+i,x[0])).join('')}</p>`:''}
<p>${btn('off','Debug off')}${btn('close','Close')}</p></div>`;
    document.body.appendChild(o);
    o.addEventListener('click',e=>{
      const b=e.target.closest('[data-d]');if(!b){if(e.target===o)o.remove();return;}
      const [a,v]=b.dataset.d.split(':');
      if(a==='close'){o.remove();return;}
      if(a==='x'){o.remove();dbgExtra[+v][1]();return;}
      if(a==='open')db.openAll=!db.openAll;
      if(a==='intro'){if(p)p.intro={};db.introGuest={};}
      if(a==='fill'){(v==='all'?GAMES.map(g=>g.id):[v]).forEach(id=>{R[id]=Object.assign(R[id]||{},full[id]());});}
      if(a==='medal'){R.medal=R.medal||{};R.medal.medal=+v;if(+v===3&&!R.medal.goldDate)R.medal.goldDate=new Date().toISOString().slice(0,10);}
      if(a==='clear'){db.rec[p.id]={};p.rank=21;p.seen={};p.intro={};}
      if(a==='off')db.debug=false;
      write();if(a!=='clear')KK.save();
      location.reload();
    });
  }
  function dbgButton(){
    if(!db.debug||document.querySelector('.kkd-btn'))return;
    const s=document.createElement('style');s.textContent=`.kkd-btn{position:fixed;left:calc(10px + env(safe-area-inset-left));bottom:calc(14px + env(safe-area-inset-bottom));z-index:80;min-height:44px;padding:8px 16px;border-radius:22px;border:0;background:#c00;color:#fff;font:700 16px system-ui,sans-serif;box-shadow:0 4px 12px rgba(0,0,0,.3);cursor:pointer}
.kkd-btn.top{left:50%;transform:translateX(-50%);bottom:auto;top:calc(6px + env(safe-area-inset-top));min-height:36px;padding:5px 14px;font-size:14px}
.kkd{position:fixed;top:0;right:0;bottom:0;left:0;z-index:81;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center}
.kkd-box{width:min(460px,100%);max-height:85vh;overflow:auto;background:#fff;border-radius:16px 16px 0 0;padding:12px 14px 16px;font:14px system-ui,sans-serif;color:#222}
.kkd h3{margin:0 0 6px;color:#c00}.kkd h4{margin:10px 0 4px;font-size:13px;color:#555}.kkd p{margin:4px 0;display:flex;flex-wrap:wrap;gap:6px}
.kkd button{padding:8px 10px;border-radius:10px;border:1px solid #bbb;background:#f6f6f6;font:600 13px system-ui,sans-serif;cursor:pointer}`;
    document.head.appendChild(s);
    const b=document.createElement('button');b.className='kkd-btn'+(document.getElementById('games')?'':' top');b.type='button';b.textContent='DEBUG';b.onclick=dbgPanel;document.body.appendChild(b);
  }
  KK.debugOn=on=>{db.debug=!!on;write();if(on)dbgButton();else{const b=document.querySelector('.kkd-btn');b&&b.remove();}};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',dbgButton);else setTimeout(dbgButton,0);
  if('serviceWorker' in navigator&&location.protocol==='https:'){
    const here=document.currentScript&&document.currentScript.src;
    if(here)navigator.serviceWorker.register(new URL('sw.js',here).href).catch(()=>{});
  }
})();
