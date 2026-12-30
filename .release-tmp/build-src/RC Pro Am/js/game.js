"use strict";
// ------------------------------------------------------------------
// GAME: state machine, cars, camera, rendering, HUD, minimap, loop.
// ------------------------------------------------------------------
const LAPS_GOAL = 3;         // laps to win the race
const G = {
  cars:[], player:null, state:'menu',   // menu | countdown | race | results
  countdown:0, elapsed:0,
  camX:0, camY:0, camZ:1, camShake:0, camSX:0, camSY:0,
  lastCountInt:4, pickupTimer:0, now:0, dt:0, best:0,
};

// ---------------- particle / fx systems ----------------
const fx={parts:[], skids:[]};
function spawn(x,y,vx,vy,life,size,col){ if(fx.parts.length>700)return; fx.parts.push({x,y,vx,vy,life,max:life,size,col}); }
function spawnBoost(x,y){ spawn(x,y,rand(-1,1),rand(-1,1),380,rand(3,8),'rgba(255,190,70,0.8)'); }
function spawnRingDust(x,y){ for(let i=0;i<6;i++){const a=rand(0,7);spawn(x,y,Math.cos(a)*rand(1,3),Math.sin(a)*rand(1,3),420,rand(3,7),'rgba(210,205,190,0.5)');} }
function addSkid(x,y,a){ fx.skids.push({x,y,a,life:1}); if(fx.skids.length>4200)fx.skids.shift(); }
function shake(v){ G.camShake=Math.max(G.camShake,Math.min(22,v)); }
function flash(text,col){
  if(!text)return;
  const el=document.getElementById('flash');
  el.textContent=text; el.style.color=col||'#fff';
  el.style.animation='none'; void el.offsetWidth;
  el.style.animation='flashpop 1s ease-out';
}
function updateFx(dt){
  for(let i=fx.parts.length-1;i>=0;i--){ const p=fx.parts[i];
    p.x+=p.vx*dt; p.y+=p.vy*dt; p.vx*=0.95; p.vy*=0.95;
    p.life-=16.67*dt; if(p.life<=0) fx.parts.splice(i,1); }
  for(let i=fx.skids.length-1;i>=0;i--){ const s=fx.skids[i]; s.life-=0.004*dt; if(s.life<=0)fx.skids.splice(i,1); }
}

// ---------------- setup race ----------------
const AI_PROFILES=[
  {name:"NEON", color:"#ff3d7f", skill:0.92},
  {name:"BOLT", color:"#ffce3a", skill:0.8},
  {name:"ZIP",  color:"#a06bff", skill:0.68},
];
// place a car on the grid; positive arcBack = behind finish, negative = ahead
function placeCar(c, arcBack, off){
  const ps=mod(TRACK.total-arcBack,TRACK.total);
  const p=TRACK.at(ps);
  c.a=p.a; c.x=p.x+p.nx*off; c.y=p.y+p.ny*off;
  const proj=TRACK.project(c.x,c.y);
  c.s=proj.s; c.prevS=proj.s; c.crossedHalf=false;
}
function mod(a,n){ return ((a%n)+n)%n; }
function startRace(){
  Sound.init(); Sound.resume();
  const grid=[{color:"#39ff88",name:"YOU",skill:1},...AI_PROFILES];
  G.cars=grid.map((g,i)=>{
    const c=new Racer(g.color,g.name,i===0,g.skill);
    const row=Math.floor(i/2), off=(i%2? 85:-85);
    placeCar(c, -(45+row*75), off);
    c.lap=1; c.lapStart=0;
    return c;
  });
  G.player=G.cars[0];
  FIELD.items.length=0; fx.skids.length=0; fx.parts.length=0;
  G.pickupTimer=5;
  G.state='countdown'; G.countdown=3.15; G.lastCountInt=4; G.elapsed=0;
  G.camZ=1; camSnap();
  hideScreen();
}
function camSnap(){ const p=G.player; if(!p)return; G.camX=p.x+p.vx*10; G.camY=p.y+p.vy*10; }

function rankCars(){
  const fin=G.cars.filter(c=>c.finished).sort((a,b)=>a.finishT-b.finishT);
  const un=G.cars.filter(c=>!c.finished).sort((a,b)=>b.lap*10000+b.totalS-(a.lap*10000+a.totalS));
  [...fin,...un].forEach((c,i)=>c.place=i+1);
}
function finishRace(){
  rankCars(); G.state='results'; Sound.win(); Sound.engineVol(0); showResults();
}

// ---------------- math / path helpers ----------------
function roundRectPath(x,y,w,h,r){
  ctx.beginPath();
  ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath();
}
function shade(hex,p){
  const n=parseInt(hex.slice(1),16); let r=(n>>16)+p,g=(n>>8&255)+p,b=(n&255)+p;
  r=clamp(r,0,255);g=clamp(g,0,255);b=clamp(b,0,255);
  return `rgb(${r},${g},${b})`;
}

// ---------------- draw: ground / track ----------------
function drawGround(){
  const b=TRACK.bbox;
  ctx.fillStyle='#40603a'; ctx.fillRect(b.minX-3500,b.minY-3500,(b.maxX-b.minX)+7000,(b.maxY-b.minY)+7000);
  // crowd / stands ring far out
  ctx.fillStyle='#2a3f28'; 
  ctx.fillRect(b.minX-3500,b.minY-3500,(b.maxX-b.minX)+7000, 900);
}
function bandPath(L,R){
  const {N}=TRACK; ctx.beginPath(); ctx.moveTo(L[0].x,L[0].y);
  for(let i=1;i<N;i++) ctx.lineTo(L[i].x,L[i].y); ctx.closePath();
  ctx.moveTo(R[0].x,R[0].y); for(let i=N-1;i>=0;i--) ctx.lineTo(R[i].x,R[i].y); ctx.closePath();
}
function drawTrack(now){
  drawGround();
  // dirt apron (full width)
  bandPath(TRACK.edgeL,TRACK.edgeR); ctx.fillStyle='#8a6640'; ctx.fill();
  // asphalt inset
  const ins=(1-ASPHALT_FRAC)/2;
  const aL=TRACK.edgeL.map((p,i)=>({x:lerp(p.x,TRACK.edgeR[i].x,ins),y:lerp(p.y,TRACK.edgeR[i].y,ins)}));
  const aR=TRACK.edgeR.map((p,i)=>({x:lerp(p.x,TRACK.edgeL[i].x,ins),y:lerp(p.y,TRACK.edgeL[i].y,ins)}));
  bandPath(aL,aR); ctx.fillStyle='#34353d'; ctx.fill();
  // subtle asphalt streaks
  ctx.save(); bandPath(aL,aR); ctx.clip();
  ctx.strokeStyle='rgba(255,255,255,.02)'; ctx.lineWidth=40;
  for(let i=0;i<3;i++){ dashLoop(); ctx.lineWidth=26+i*30; }
  ctx.restore();
  // curbs
  curbRun(TRACK.edgeL,TRACK.edgeR);
  ctx.strokeStyle='rgba(0,0,0,.25)'; ctx.lineWidth=3; traceClosed(aL); traceClosed(aR);

  // boost pads
  for(const pad of FIELD.boostPads){
    const p=TRACK.at(pad.s), pulse=0.5+0.5*Math.sin(now*0.006+pad.ph);
    ctx.save(); ctx.translate(pad.x,pad.y); ctx.rotate(p.a);
    for(let k=-1;k<=1;k++){ const bx=k*24-8+((now*0.05)%24)-12;
      ctx.fillStyle=`rgba(40,255,110,${0.18+0.4*pulse})`;
      ctx.beginPath(); ctx.moveTo(bx-14,-34); ctx.lineTo(bx+10,0); ctx.lineTo(bx-14,34); ctx.lineTo(bx-4,0); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  // ramps
  for(const r of FIELD.ramps){
    ctx.save(); ctx.translate(r.x,r.y); ctx.rotate(r.a);
    const w=r.w,len=r.len;
    const rg=ctx.createLinearGradient(0,-len/2,0,len/2);
    rg.addColorStop(0,'#e9b063'); rg.addColorStop(1,'#a9752f');
    ctx.fillStyle=rg; ctx.fillRect(-w/2,-len/2,w,len);
    ctx.strokeStyle='rgba(60,40,18,.55)'; ctx.lineWidth=4;
    for(let y=-len/2+10;y<len/2;y+=18){ ctx.beginPath(); ctx.moveTo(-w/2,y); ctx.lineTo(w/2,y); ctx.stroke(); }
    ctx.fillStyle='#fff3d0'; ctx.fillRect(-w/2,-len/2,w,8);
    ctx.restore();
  }
  drawRollers(); drawItems(now); drawFinish();
}
function dashLoop(){ ctx.beginPath(); ctx.moveTo(TRACK.pts[0].x,TRACK.pts[0].y); for(const p of TRACK.pts) ctx.lineTo(p.x,p.y); ctx.closePath(); ctx.stroke(); }
function traceClosed(pts){ ctx.beginPath(); ctx.moveTo(pts[0].x,pts[0].y); for(const p of pts) ctx.lineTo(p.x,p.y); ctx.closePath(); ctx.stroke(); }
function curbRun(L,R){
  const N=TRACK.N, seg=8; ctx.lineCap='butt';
  for(let i=0;i<N;i+=seg){ const j=(i+seg)%N, on=Math.floor(i/seg)%2===0;
    ctx.strokeStyle=on?'#e23b4e':'#f4f1ea'; ctx.lineWidth=13;
    ctx.beginPath(); ctx.moveTo(L[i].x,L[i].y); ctx.lineTo(L[j].x,L[j].y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(R[i].x,R[i].y); ctx.lineTo(R[j].x,R[j].y); ctx.stroke();
  }
}
function drawFinish(){
  const fp=TRACK.at(0.001);
  ctx.save(); ctx.translate(fp.x,fp.y); ctx.rotate(fp.a+Math.PI/2);
  const cell=22, half=TRACK_W/2;
  for(let y=-half;y<half;y+=cell) for(let x=-1;x<=1;x++){
    ctx.fillStyle=((x+1 + ((y+half)/cell|0))&1)?'#f6f6f6':'#141414'; ctx.fillRect(x*cell,y,cell,cell);
  }
  ctx.restore();
}
function drawRollers(){
  for(const r of FIELD.rollers){
    const bar=FIELD.rollerBar(r);
    ctx.fillStyle='#2c2216'; ctx.beginPath(); ctx.arc(r.cx,r.cy,r.len+18,0,7); ctx.fill();
    ctx.fillStyle='#3a2d1c'; ctx.beginPath(); ctx.arc(r.cx,r.cy,r.len-6,0,7); ctx.fill();
    ctx.lineCap='round';
    ctx.strokeStyle='#f0a72e'; ctx.lineWidth=r.wbar;
    ctx.beginPath(); ctx.moveTo(bar.ax,bar.ay); ctx.lineTo(bar.bx,bar.by); ctx.stroke();
    ctx.save(); ctx.setLineDash([24,18]); ctx.strokeStyle='#20170b'; ctx.lineWidth=r.wbar;
    ctx.beginPath(); ctx.moveTo(bar.ax,bar.ay); ctx.lineTo(bar.bx,bar.by); ctx.stroke(); ctx.restore();
    for(const [x,y] of [[bar.ax,bar.ay],[bar.bx,bar.by]]){
      ctx.fillStyle='#ffd97e'; ctx.beginPath(); ctx.arc(x,y,r.wbar/2+4,0,7); ctx.fill();
    }
    ctx.fillStyle='#0d0d0d'; ctx.beginPath(); ctx.arc(r.cx,r.cy,14,0,7); ctx.fill();
  }
}
function drawItems(now){
  FIELD.items.forEach(it=>{
    const b=Math.sin(now*0.004+it.ph)*4;
    const col={nitro:'#39ff88',shield:'#7cc4ff'}[it.kind]||'#fff';
    ctx.save(); ctx.translate(it.x,it.y+b);
    ctx.shadowColor=col; ctx.shadowBlur=16; ctx.fillStyle=col;
    ctx.beginPath(); ctx.arc(0,0,15,0,7); ctx.fill(); ctx.shadowBlur=0;
    ctx.fillStyle='#07210f'; ctx.font='bold 15px system-ui'; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText(it.kind==='nitro'?'N':'S',0,1); ctx.restore();
  });
}

// ---------------- draw: skid, particles, cars ----------------
function drawSkids(){
  ctx.save(); ctx.lineCap='round';
  for(const s of fx.skids){ ctx.strokeStyle=`rgba(20,18,16,${0.5*s.life})`; ctx.lineWidth=4;
    const dx=Math.cos(s.a)*9, dy=Math.sin(s.a)*9;
    ctx.beginPath(); ctx.moveTo(s.x-dx,s.y-dy); ctx.lineTo(s.x+dx,s.y+dy); ctx.stroke(); }
  ctx.restore();
}
function drawParts(){
  for(const p of fx.parts){ ctx.globalAlpha=clamp(p.life/p.max,0,1); ctx.fillStyle=p.col;
    ctx.beginPath(); ctx.arc(p.x,p.y,p.size,0,7); ctx.fill(); }
  ctx.globalAlpha=1;
}
function drawCar(c,now){
  const scl=1+c.h*0.012;
  ctx.save();
  ctx.translate(c.x,c.y); ctx.rotate(c.a); ctx.scale(scl,scl);
  // shadow
  ctx.save(); ctx.translate(3+c.h*0.12,5+c.h*0.18);
  ctx.fillStyle=`rgba(0,0,0,${0.33/(1+c.h*0.03)})`; roundRectPath(-23,-13,46,26,7); ctx.fill(); ctx.restore();
  // wheels
  ctx.fillStyle='#0b0b0e';
  ctx.beginPath(); ctx.ellipse(-15,-13,7,4.5,0,0,7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-15,13,7,4.5,0,0,7); ctx.fill();
  const steer=c.isHuman?Input.state().steer*0.4:0;
  for(const wy of [-13,13]){ ctx.save(); ctx.translate(15,wy); ctx.rotate(steer); roundRectPath(-7,-4.5,14,9,3); ctx.fill(); ctx.restore(); }
  // body
  const g=ctx.createLinearGradient(0,-13,0,13);
  g.addColorStop(0,shade(c.color,55)); g.addColorStop(.5,c.color); g.addColorStop(1,shade(c.color,-50));
  if(c.nBoost>0){ctx.shadowColor='#66ddff';ctx.shadowBlur=26;} else if(c.boostT>0){ctx.shadowColor='#ffab4d';ctx.shadowBlur=22;} else if(c.isHuman){ctx.shadowColor=c.color;ctx.shadowBlur=9;}
  ctx.fillStyle=g; roundRectPath(-23,-13,46,26,7); ctx.fill(); ctx.shadowBlur=0;
  ctx.fillStyle=shade(c.color,-40); roundRectPath(-25,-13,6,26,2); ctx.fill();       // spoiler
  ctx.fillStyle=shade(c.color,-25); roundRectPath(18,-9,6,18,3); ctx.fill();          // nose
  ctx.fillStyle='rgba(18,28,46,.88)'; roundRectPath(1,-10,10,20,3); ctx.fill();       // windshield
  ctx.fillStyle='rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(-8,0,3.2,0,7); ctx.fill(); // roof light
  if(c.shield>0){ ctx.strokeStyle=`rgba(120,200,255,${.45+.3*Math.sin(now*.01)})`; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(0,0,30,0,7); ctx.stroke(); }
  ctx.restore();
}

// ---------------- minimap ----------------
const map=document.getElementById('map'), mctx=map.getContext('2d');
function sizeMap(){ const r=map.parentElement.getBoundingClientRect(); map.width=r.width; map.height=r.height; }
function drawMap(){
  if(!map.width) sizeMap();
  const b=TRACK.bbox, pad=14;
  const sc=Math.min((map.width-pad*2)/(b.maxX-b.minX),(map.height-pad*2)/(b.maxY-b.minY));
  const ox=pad+((map.width-pad*2)-(b.maxX-b.minX)*sc)/2, oy=pad+((map.height-pad*2)-(b.maxY-b.minY)*sc)/2;
  const X=x=>ox+(x-b.minX)*sc, Y=y=>oy+(y-b.minY)*sc;
  mctx.clearRect(0,0,map.width,map.height);
  mctx.strokeStyle='#e9c68f'; mctx.lineWidth=TRACK_W*sc*0.9; mctx.lineJoin='round';
  mctx.beginPath(); mctx.moveTo(X(TRACK.pts[0].x),Y(TRACK.pts[0].y));
  for(const p of TRACK.pts) mctx.lineTo(X(p.x),Y(p.y)); mctx.closePath(); mctx.stroke();
  for(const c of G.cars){ const fx0=b.minX; mctx.fillStyle=c.color;
    mctx.beginPath(); mctx.arc(X(c.x),Y(c.y),c.isHuman?4.5:3,0,7); mctx.fill();
    if(c.isHuman){ mctx.strokeStyle='#fff'; mctx.lineWidth=1.5; mctx.stroke(); } }
}

// ---------------- HUD ----------------
const el={pos:document.getElementById('pos'),posof:document.getElementById('posof'),
  lap:document.getElementById('lap'),curlap:document.getElementById('curlap'),
  best:document.getElementById('best'),kmh:document.getElementById('kmh'),
  nitro:document.getElementById('nitro'),nitrofill:document.getElementById('nitrofill')};
function fmt(ms){ if(!isFinite(ms)||ms<=0)return'–:–.--'; const m=Math.floor(ms/60000),s=Math.floor(ms%60000/1000),cs=Math.floor(ms%1000/10); return `${m}:${String(s).padStart(2,'0')}.${String(cs).padStart(2,'0')}`; }
// called by Racer.lapProgress when a racer legally crosses the start/finish
function onLap(car){
  const doneLaps=car.lapTimes.length+1;
  const split=G.elapsed-(car.lapStartT||0);
  car.lapStartT=G.elapsed;
  if(doneLaps>=1){ car.lapTimes.push(split); if(split<car.bestLap) car.bestLap=split; }
  if(doneLaps>=LAPS_GOAL && !car.finished){
    car.finished=true; car.finishT=G.elapsed;
    if(car.isHuman) finishRace();
  } else {
    if(car.isHuman){ Sound.lap(); flash('LAP '+Math.min(car.lap+1,LAPS_GOAL),'#39ff88'); }
    car.lap++;
  }
}
function updateHUD(){
  const p=G.player; if(!p) return;
  el.pos.textContent=p.place; el.posof.textContent='/'+G.cars.length;
  el.lap.textContent=Math.min(p.lap,LAPS_GOAL);
  el.curlap.textContent = G.state==='race'? fmt(G.elapsed-(p.lapStartT||0))
                                            : (p.lapTimes.length? fmt(p.lapTimes[p.lapTimes.length-1]):'0:00.00');
  el.best.textContent=fmt(p.bestLap);
  const kmh=Math.min(999,Math.round(p.speed*22));
  el.kmh.innerHTML=kmh+'<small> KM/H</small>';
  const pct=Math.round(clamp(p.nitro,0,1)*100);
  el.nitrofill.style.width=pct+'%';
  el.nitro.classList.toggle('ready',p.nitro>0.15);
}

// ---------------- screens ----------------
function hideScreen(){ document.getElementById('screen').classList.add('hidden'); }
function showScreen(){ document.getElementById('screen').classList.remove('hidden'); document.getElementById('bigcount').textContent=''; }
function showResults(){
  rankCars();
  const p=G.player, scr=document.getElementById('screen');
  const medal=['🏆','🥈','🥉','4th'][p.place-1]||'';
  document.getElementById('title').textContent = p.place===1?'YOU WIN!':'RACE OVER';
  document.getElementById('subtitle').textContent = medal+' '+p.place+(p.place===1?'ST':p.place===2?'ND':p.place===3?'RD':'TH')+' PLACE';
  document.getElementById('reslist').innerHTML =
    G.cars.slice().sort((a,b)=>a.place-b.place).map(c=>
      `<div style="color:${c.color}">${c.place}. ${c.name}${c.isHuman?' ← you':''} &nbsp; ${c.bestLap<Infinity?fmt(c.bestLap)+' best':'DNF'}</div>`).join('')+
    `<div style="margin-top:14px;color:#9fe3a8">Press <b>RACE</b> (or <b class=k>R</b>) to go again</div>`;
  document.getElementById('playBtn').textContent='↻ RACE AGAIN';
  document.getElementById('roastatus').textContent='';
  showScreen();
}

// ---------------- countdown & main loop ----------------
let lastT=0;
function frame(ts){
  requestAnimationFrame(frame);
  const now=ts||performance.now();
  let dtms=Math.min(now-lastT,50); if(!lastT)dtms=16.7; lastT=now;
  const dt=dtms/16.667;               // "frames" at 60fps baseline
  G.dt=dt; G.now=now;

  if(G.state==='countdown'){
    G.countdown-=dtms/1000;
    const ci=Math.ceil(G.countdown);
    if(ci!==G.lastCountInt){ G.lastCountInt=ci;
      if(ci>0)Sound.count(false);
      const big=document.getElementById('bigcount');
      big.textContent = ci>0?ci:'GO!';
      big.style.color= ci>0?'#fff':'#39ff88';
      big.style.animation='none'; void big.offsetWidth; big.style.animation='countpop .9s ease-out';
      if(ci<=0) Sound.count(true);
    }
    if(G.countdown<=0){ G.state='race'; G.elapsed=0; G.cars.forEach(c=>{c.lapStart=0;c.prevS=c.s;}); 
      document.getElementById('bigcount').textContent=''; 
      document.getElementById('bigcount').style.animation='';
    }
  }

  if(G.state==='race'||G.state==='results'||G.state==='countdown'){
    const active = G.state==='race';
    for(const c of G.cars){
      const inp = c.isHuman ? Input.state() : aiDrive(c);
      c.update(dt, now, c.finished?{throttle:0,steer:0}:inp);
    }
    for(const r of FIELD.rollers) r.t = r.ph + now*0.001*r.spin;
    if(active){
      G.elapsed+=dtms;
      const p=G.player; p.lapStart=p.lapStart; // lapStart tracked via onLap
      // pickups spawn
      G.pickupTimer-=dtms/1000;
      if(G.pickupTimer<=0 && FIELD.items.length<4){ window.__pickups.spawnRandom(); G.pickupTimer=rand(5,8); }
    }
    rankCars();
    // engine audio
    const p=G.player;
    Sound.engineFrac(clamp((p.speed/12)+(p.nBoost>0||p.boostT>0?0.35:0),0,1.4));
    Sound.engineVol((p.speed>0.5||p.boostT>0)?1:0.06);
    updateFx(dt);
    updateCamera(dt);
  } else {
    updateFx(dt);
  }

  render(now);
  if(G.player && (G.state!=='menu')) updateHUD();
  if(G.state!=='menu') drawMap();
}

function updateCamera(dt){
  const p=G.player; if(!p)return;
  const zTarget=clamp(1.05 - p.speed*0.018, 0.62, 1.05)*(VW<720?0.78:1);
  G.camZ += (zTarget-G.camZ)*0.05*dt;
  const lead=22;
  const tx=p.x+p.vx*lead, ty=p.y+p.vy*lead;
  G.camX+= (tx-G.camX)*0.12*dt; G.camY+= (ty-G.camY)*0.12*dt;
  if(G.camShake>0.2){ G.camSX=rand(-1,1)*G.camShake; G.camSY=rand(-1,1)*G.camShake; G.camShake*=Math.pow(0.9,dt); } else {G.camSX=G.camSY=0;}
}

function render(now){
  // reset transform per-frame, draw world with camera, then no HUD (DOM HUD)
  ctx.setTransform(DPR,0,0,DPR,0,0);
  ctx.fillStyle='#40603a'; ctx.fillRect(0,0,VW,VH);
  ctx.save();
  ctx.translate(VW/2+G.camSX, VH/2+G.camSY);
  ctx.scale(G.camZ,G.camZ);
  ctx.translate(-G.camX,-G.camY);
  drawTrack(now);
  drawSkids();
  drawParts();
  // cars sorted by y for overlap
  [...G.cars].sort((a,b)=>a.y-b.y).forEach(c=>drawCar(c,now));
  ctx.restore();
}

// ---------------- boot ----------------
function boot(){
  sizeMap();
  // idle showcase: place a car so menu background has the track
  startIdleScene();
  document.getElementById('playBtn').addEventListener('click',()=>{ Sound.ui(); startRace(); });
  addEventListener('keydown',e=>{
    const k=e.key.toLowerCase();
    if(G.state==='menu' && (k===' '||k==='enter')) startRace();
    else if(G.state==='results' && k==='r') startRace();
    else if(k==='m'){ Sound.setMute(!Sound.isMuted()); }
  });
  requestAnimationFrame(frame);
}
function startIdleScene(){
  const c=new Racer('#39ff88','YOU',true,1); placeCar(c,30,0); G.cars=[c]; G.player=c; G.camX=c.x; G.camY=c.y; G.camZ=0.7;
}
addEventListener('load', boot);
