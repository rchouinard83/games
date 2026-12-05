"use strict";
// ------------------------------------------------------------------
// FIELD FEATURES: boost pads, jump ramps, spinning roller bars,
// and pickup powerups. All positioned by arc-distance on TRACK.
// ------------------------------------------------------------------
const FIELD = (()=>{
  const T=TRACK.total;
  const boostPads=[], ramps=[], items=[];

  function mkOn(s,off){
    const p=TRACK.at(s);
    return {x:p.x+p.nx*off, y:p.y+p.ny*off, a:p.a, s};
  }
  // Boost strips along the racing line on the straights
  for(const frac of [0.06,0.22,0.53,0.79,0.95]){
    boostPads.push({...mkOn(T*frac,0), r:46, ph:Math.random()*7});
  }
  // Jump ramps (side by side) on two straights
  for(const frac of [0.30,0.71]){
    for(const off of [-80,80]){
      const o=mkOn(T*frac,off);
      ramps.push({x:o.x,y:o.y,a:o.a,s:T*frac,w:130,len:170});
    }
  }
  // Pickup pool
  window.__pickups = {
    items,
    spawnRandom(){
      const kinds=['nitro','nitro','shield','oil'];
      const k=kinds[(Math.random()*kinds.length)|0];
      items.push({...mkOn(T*Math.random(), (Math.random()-0.5)*TRACK_W*0.5), kind:k, r:26, ph:Math.random()*7, born:performance.now()});
    }
  };

  // Roller bars — the signature hazard. Two bars pivot across the track.
  const rollers=[
    {s:T*0.42, spin: 1.15, len:TRACK_W*0.60, wbar:30, ph:0},
    {s:T*0.86, spin:-0.95, len:TRACK_W*0.60, wbar:30, ph:Math.PI/2},
  ];
  rollers.forEach(r=>{ const p=TRACK.at(r.s); r.cx=p.x; r.cy=p.y; r.baseA=p.a; });

  function update(dt,now){
    for(const r of rollers) r.t = r.ph + now*0.001*r.spin;
  }
  function rollerBar(r){
    const ang=r.baseA + r.t;
    const c=Math.cos(ang)*r.len, sn=Math.sin(ang)*r.len;
    return {ax:r.cx+c, ay:r.cy+sn, bx:r.cx-c, by:r.cy-sn, ang};
  }
  return {boostPads, ramps, rollers, items, update, rollerBar};
})();

// point-to-segment with closest point returned
function segClosest(px,py,ax,ay,bx,by){
  const dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy||1;
  let t=((px-ax)*dx+(py-ay)*dy)/l2; t=clamp(t,0,1);
  const cx=ax+t*dx, cy=ay+t*dy;
  return {d:Math.hypot(px-cx,py-cy), cx,cy};
}

// ------------------------------------------------------------------
// RACER: shared physics for player + AI.
// ------------------------------------------------------------------
const SURF = {
  asphalt:{ lat:0.80, drag:0.55, top:1.00, gripTurn:1.0 },
  clay:   { lat:0.93, drag:1.45, top:0.88, gripTurn:0.9 },
};
// lat = fraction of lateral velocity KEPT per frame (HIGHER = looser/slidey).
// Clay keeps more of its sideways slide than asphalt, and has more drag.

class Racer{
  constructor(color,name,isHuman,skill){
    this.color=color; this.name=name; this.isHuman=!!isHuman;
    this.skill=skill||0.8;
    this.reset();
    this.lap=1; this.lapTimes=[]; this.bestLap=Infinity;
    this.finished=false; this.finishT=0; this.place=1;
  }
  reset(){
    this.x=0;this.y=0;this.a=0;this.vx=0;this.vy=0;this.vz=0;this.h=0;
    this.s=0;this.prevS=0;this.lat=0;this.totalS=0;this.lap=1;
    this.speed=0;this.fwd=0;this.drift=false;this.driftMag=0;
    this.nitro=0;this.nBoost=0;this.air=0;this.spin=0;this.shield=0;
    this.hitCd=0;this.wrong=0;this.lapStart=0;this.aiOff=0;this.aiOffTarget=0;
    this.finished=false; this.lapTimes=[]; this.bestLap=Infinity; this.lastSkidT=0;
  }
  surface(){
    // asphalt if |lat| within asphalt band, else clay apron (still drivable, loose)
    return Math.abs(this.lat) < TRACK_W*ASPHALT_FRAC/2 ? 'asphalt':'clay';
  }
  throttlePower(){ return (this.nBoost>0?1.7:1)*(this.boostT>0?1.4:1); }

  update(dt, now, input){
    const sf=SURF[this.surface()];
    if(this.boostT>0) this.boostT-=dt;
    if(this.nBoost>0) this.nBoost-=dt;
    if(this.shield>0) this.shield-=dt;
    if(this.hitCd>0) this.hitCd-=dt;

    // ---- steering / heading ----
    const speedAbs=Math.hypot(this.vx,this.vy);
    // steering authority scales in with speed (no spin-in-place)
    const steerAuth=clamp(speedAbs/2.2,0,1);
    let turn=input.steer*0.055*steerAuth*sf.gripTurn;
    // reversing flips steering
    if(this.fwd<-0.3) turn=-turn;
    // drift: more turn + slide
    if(input.drift && speedAbs>2 && this.fwd>0.5){
      turn*=1.7; this.drift=true;
    } else this.drift=false;
    this.a+=turn*dt + this.spin*dt;
    this.spin*=Math.pow(0.85,dt);

    // ---- forward / lateral decomposition ----
    const fx=Math.cos(this.a), fy=Math.sin(this.a);
    const rx=-Math.sin(this.a), ry=Math.cos(this.a);
    let fwd=this.vx*fx+this.vy*fy;
    let lat=this.vx*rx+this.vy*ry;

    // ---- engine ----
    const ACC=0.22, BRK=0.55, REV=0.12;
    const topSpeed=12*sf.top*(this.nBoost>0?1.35:1)*(this.boostT>0?1.28:1);
    if(input.throttle>0) fwd+=ACC*input.throttle*this.throttlePower()*dt;
    else if(input.throttle<0){
      if(fwd>0.4) fwd=Math.max(0,fwd-BRK*-input.throttle*dt);
      else fwd=Math.max(-4.5,fwd+REV*input.throttle*dt);
    }
    // drag + rolling resistance
    fwd-=fwd*sf.drag*0.012*dt;
    if(input.throttle===0 && Math.abs(fwd)<0.15) fwd=0;
    fwd=clamp(fwd,-4.5,topSpeed);

    // ---- lateral grip (this is where drift & clay feel live) ----
    let retain=this.drift?0.955:sf.lat;           // clay/high retains less -> grips
    // nitro reduces grip a touch (kick of slide)
    if(this.nBoost>0) retain=Math.max(retain,0.93);
    lat*=Math.pow(retain,dt);
    // slip angle for fx / nitro charge
    this.driftMag=Math.abs(lat);

    // recombine
    this.vx=fx*fwd+rx*lat;
    this.vy=fy*fwd+ry*lat;
    this.fwd=fwd;
    this.speed=Math.hypot(this.vx,this.vy);

    // ---- nitro charge from drifting ----
    if(this.drift && this.driftMag>1.4){
      this.nitro=clamp(this.nitro+this.driftMag*0.010*dt,0,1);
    }
    // fire nitro
    if(input.nitro && this.nitro>0.15 && this.nBoost<=0){
      this.nBoost=1.2*Math.min(1,this.nitro/0.5);
      this.nitro=Math.max(0,this.nitro-0.5);
      if(this.isHuman) Sound.nitro();
    }

    // ---- jump/gravity ----
    if(this.air>0){
      this.vz-=0.9*dt; this.h+=this.vz*dt; this.air-=dt;
      if(this.h<=0){ this.h=0; this.air=0; if(this.isHuman)Sound.land(); 
        for(let i=0;i<10;i++) spawnRingDust(this.x,this.y);
      }
    }

    // ---- integrate ----
    this.x+=this.vx*dt; this.y+=this.vy*dt;

    // ---- track projection, clamp to runoff ----
    const pr=TRACK.project(this.x,this.y);
    this.s=pr.s; this.lat=pr.lat;
    const maxLat=TRACK_W/2+55;   // small runoff before a hard wall
    if(Math.abs(this.lat)>maxLat){
      const p=TRACK.at(this.s);
      const sign=Math.sign(this.lat);
      const excess=Math.abs(this.lat)-maxLat;
      this.x-=p.nx*sign*excess; this.y-=p.ny*sign*excess;
      // bounce off wall: kill outward velocity
      const latV=this.vx*p.nx+this.vy*p.ny;
      if(latV*sign>0){
        const impact=latV*sign;
        this.vx-=p.nx*latV*1.5; this.vy-=p.ny*latV*1.5;
        this.vx*=0.7; this.vy*=0.7;
        if(impact>2.2){
          this.spin+=rand(-0.05,0.05);
          if(this.isHuman && this.hitCd<=0){ Sound.hit(); this.hitCd=0.25; shake(impact*3); }
        }
      }
    }
    this.lapProgress();

    // ---- features ----
    this.featureCollisions(dt,now);
    this.racerCollisions();

    // ---- skid marks + dust particles ----
    this.emitFx(dt);
  }

  lapProgress(){
    const T=TRACK.total;
    let d=this.s-this.prevS;
    if(d<-T*0.5){                  // wrapped forward across the start/finish
      if(this.crossedHalf) onLap(this);   // ignore a wrap unless a half was crossed
      this.crossedHalf=false;
    } else if(d>T*0.5){            // wrapped backward across the start/finish
      this.crossedHalf=false;
    } else this.totalS+=d;
    if(this.s>T*0.45 && this.s<T*0.55) this.crossedHalf=true;   // ~halfway checkpoint
    if(this.s>30 && this.s<T*0.4) this.crossedHalf=false;        // reset after the start zone
    this.prevS=this.s;
  }

  featureCollisions(dt,now){
    // Boost pads
    for(const pad of FIELD.boostPads){
      if(Math.hypot(this.x-pad.x,this.y-pad.y) < pad.r+14){
        if(this.boostT<=0.2 && this._padCd<=0){
          this.boostT=1.3; this._padCd=0.6;
          if(this.isHuman)Sound.boost();
          for(let i=0;i<10;i++) spawnBoost(this.x,this.y);
        }
      }
    }
    if(this._padCd==null)this._padCd=0; this._padCd=(this._padCd||0)-dt;

    // Ramps
    if(this.air<=0){
      for(const r of FIELD.ramps){
        const dx=this.x-r.x, dy=this.y-r.y;
        const ca=Math.cos(-r.a), sa=Math.sin(-r.a);
        const lx=dx*ca-dy*sa, ly=dx*sa+dy*ca;
        if(Math.abs(lx)<r.w/2 && Math.abs(ly)<r.len/2 && this.fwd>5){
          this.air=0.75; this.vz=3.4+this.fwd*0.12; this.h=0.1;
          if(this.isHuman)Sound.jump();
        }
      }
    }
    // Roller bars (knock cars unless shielded / airborne)
    for(const r of FIELD.rollers){
      const bar=FIELD.rollerBar(r);
      const cp=segClosest(this.x,this.y,bar.ax,bar.ay,bar.bx,bar.by);
      if(cp.d < r.wbar/2+12 && this.air<=0.2){
        // hit! knock in direction along the bar arm sweep
        let nx=this.x-cp.cx, ny=this.y-cp.cy;
        const l=Math.hypot(nx,ny)||1; nx/=l; ny/=l;
        // sweep tangent velocity of bar at contact
        const rx=cp.cx-r.cx, ry=cp.cy-r.cy;
        const svx=-Math.sin(r.t)*r.spin*6, svy=Math.cos(r.t)*r.spin*6;
        if(this.shield>0){
          this.vx+=nx*3; this.vy+=ny*3;
        } else {
          this.vx=nx*7+svx*4; this.vy=ny*7+svy*4;
          this.spin+=r.spin*0.16;
          this.speed=Math.hypot(this.vx,this.vy);
          if(this.isHuman){ if(this.hitCd<=0){Sound.hit(); shake(12);} this.hitCd=0.6; }
        }
      }
    }
    // Pickups
    if(window.__pickups) FIELD.items.forEach((it,idx)=>{
      if(Math.hypot(this.x-it.x,this.y-it.y)<it.r+14){
        if(this.isHuman){
          if(it.kind==='nitro'){ this.nitro=clamp(this.nitro+0.5,0,1); Sound.boost(); }
          if(it.kind==='shield'){ this.shield=5; Sound.ui(); }
          flash(it.kind==='shield'?'SHIELD!':it.kind==='nitro'?'NITRO!':'', it.kind==='shield'?'#7cf':it.kind==='nitro'?'#3f7':'#ff0');
        }
        FIELD.items.splice(idx,1);
      }
    });
  }

  racerCollisions(){
    for(const o of G.cars){
      if(o===this) continue;
      const dx=this.x-o.x, dy=this.y-o.y;
      const d=Math.hypot(dx,dy);
      const min=24;
      if(d<min && d>0.001){
        const nx=dx/d, ny=dy/d, push=(min-d);
        // airborne over a grounded car? no collide
        if(Math.abs(this.h-o.h)>18) continue;
        this.x+=nx*push*0.5; this.y+=ny*push*0.5;
        o.x-=nx*push*0.5; o.y-=ny*push*0.5;
        const rel=(this.vx-o.vx)*nx+(this.vy-o.vy)*ny;
        if(rel<0){
          const e=0.4;
          this.vx-=(1+e)*0.5*rel*nx; this.vy-=(1+e)*0.5*rel*ny;
          o.vx+=(1+e)*0.5*rel*nx; o.vy+=(1+e)*0.5*rel*ny;
          if(this.isHuman&&rel<-3&&this.hitCd<=0){Sound.hit();shake(6);this.hitCd=0.2;}
          this.spin+=(Math.random()-0.5)*0.1; 
        }
      }
    }
  }

  emitFx(dt){
    const fx=Math.cos(this.a), fy=Math.sin(this.a);
    // rear wheel positions
    const bx=this.x-fx*16, by=this.y-fy*16;
    const rx=-fy*10, ry=fx*10;
    if(this.drift && this.driftMag>1.6 && this.air<=0){
      for(const s of [-1,1]) addSkid(bx+rx*s,by+ry*s,this.a);
      if(Math.random()<0.6) spawn(this.x-fx*18,this.y-fy*18,rand(-0.6,0.6),rand(-0.6,0.6),500,rand(2,5),'rgba(220,210,190,0.5)');
    }
    if((this.boostT>0||this.nBoost>0) && Math.random()<0.8){
      fx&&spawn(this.x-fx*20+rand(-4,4),this.y-fy*20+rand(-4,4),-fx*rand(1,3),-fy*rand(1,3),350,rand(3,7),this.nBoost>0?'rgba(120,220,255,0.75)':'rgba(255,180,80,0.8)');
    }
    if(this.surface()==='clay' && this.speed>3 && Math.random()<0.5){
      spawn(bx,by,rand(-0.5,0.5),rand(-0.5,0.5),420,rand(2,4),'rgba(150,110,70,0.55)');
    }
  }
}

// ------------------------------------------------------------------
// AI driver: follow racing line with speed target from curvature.
// ------------------------------------------------------------------
const MAXTURN=0.055;
function aiDrive(r){
  const T=TRACK.total;
  const look=clamp(40 + r.speed*16, 60, 260);
  const skill=r.skill;
  // corner-driven lateral offset: bias toward inside of the upcoming corner
  let maxK=0, sign=0;
  for(let i=0;i<10;i++){
    const p=TRACK.at(r.s+look*0.4*i);
    if(Math.abs(p.dk)>Math.abs(maxK)){maxK=p.dk;sign=Math.sign(p.dk);}
  }
  // inside = opposite normal of turn direction
  const desired = clamp(maxK*2200,0,95) * (-sign);
  r.aiOff += (desired-r.aiOff)*0.03;
  if(Math.random()<0.01) r.aiOff += rand(-15,15)*(1-skill);
  const ap=TRACK.at(r.s+look);
  const tx=ap.x+ap.nx*r.aiOff, ty=ap.y+ap.ny*r.aiOff;
  // steering
  const da=angNorm(Math.atan2(ty-r.y,tx-r.x)-r.a);
  let steer=clamp(da*2.2,-1,1);
  // target speed from curvature
  const kAhead=Math.abs(TRACK.at(r.s+clamp(30+r.speed*12,45,220)).dk);
  let vTarget=clamp(1 / Math.sqrt(kAhead*3 + 0.006) - 2, 5, 13) * (0.82+skill*0.2);
  if(r.boostT>0) vTarget*=1.2;
  let throttle=1;
  if(r.speed>vTarget+0.6) throttle=r.fwd>vTarget?0:-1;  // coast/brake
  // nitro on straights when skilled
  const useNitro = r.nitro>0.25 && kAhead<0.004 && skill>0.55 && (Math.random()<skill);
  // avoid rollers when close
  for(const ro of FIELD.rollers){
    let ds=ro.s-r.s; if(ds<-T/2)ds+=T; if(ds>T/2)ds-=T;
    if(ds>0 && ds<260){
      const p=TRACK.at(ro.s); const da2=angNorm(Math.atan2(r.y-ro.cy,r.x-ro.cx)-p.a);
      // if bar is sweeping toward us, brake/yield
      const barAngle=clamp(ANGDIFF(ro.t, da2),-2,2);
      if(Math.abs(barAngle)<0.5) { throttle=r.speed>6?-1:0; steer=clamp(-sign(da2)*1,-1,1); }
    }
  }
  return {throttle, steer, drift:Math.abs(da)>0.5 && r.speed>7 && skill>0.7, nitro:useNitro};
}
function ANGDIFF(a,b){ return angNorm(a-b); }
