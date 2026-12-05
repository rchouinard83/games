"use strict";
// ------------------------------------------------------------------
// INPUT: keyboard + touch. Exposes Input.state() -> {th,steer,drift,nitro}
// ------------------------------------------------------------------
const Input = (()=>{
  const keys={};
  const touch={l:false,r:false,drift:false,nitro:false};
  addEventListener('keydown',e=>{
    const k=e.key.toLowerCase();
    keys[k]=true;
    if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k)) e.preventDefault();
  });
  addEventListener('keyup',e=>{ keys[e.key.toLowerCase()]=false; });
  addEventListener('blur',()=>{ for(const k in keys) keys[k]=false; touch.l=touch.r=touch.drift=touch.nitro=false; });

  // Touch zones
  const active=new Map();
  function recalcTouch(){
    touch.l=false; touch.r=false; touch.drift=false;
    let lt=false,rt=false;
    for(const t of active.values()){
      if(t.x < VW*0.5) lt=true; else rt=true;
    }
    touch.l=lt; touch.r=rt;
    touch.drift=active.size>=2;   // two fingers = drift/donut
    touch.nitro=nitroBtn;
  }
  let nitroBtn=false;
  cv.addEventListener('touchstart',e=>{
    for(const t of e.changedTouches) active.set(t.identifier,{x:t.clientX,y:t.clientY});
    recalcTouch(); e.preventDefault();
  },{passive:false});
  cv.addEventListener('touchmove',e=>{
    for(const t of e.changedTouches) if(active.has(t.identifier)) active.get(t.identifier).x=t.clientX;
    recalcTouch(); e.preventDefault();
  },{passive:false});
  function ended(e){ for(const t of e.changedTouches) active.delete(t.identifier); recalcTouch(); }
  cv.addEventListener('touchend',ended); cv.addEventListener('touchcancel',ended);

  window.__touchNitro = { set:(v)=>{ nitroBtn=v; recalcTouch(); } };

  function state(){
    let th=0,st=0;
    if(keys['w']||keys['arrowup'])th+=1;
    if(keys['s']||keys['arrowdown'])th-=1;
    if(keys['a']||keys['arrowleft'])st-=1;
    if(keys['d']||keys['arrowright'])st+=1;
    if(touch.l||touch.r){
      th=1;
      st=(touch.l&&touch.r)?0:(touch.l?-1:1);
    }
    return {
      throttle:clamp(th,-1,1), steer:clamp(st,-1,1),
      drift:!!keys[' ']||touch.drift,
      nitro:!!keys['shift']||touch.nitro
    };
  }
  return {state,keys};
})();
