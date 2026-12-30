"use strict";
// ------------------------------------------------------------------
// AUDIO: engine hum (3 detuned oscillators) + one-shot FX.
// ------------------------------------------------------------------
const Sound = (()=>{
  let ac=null, master=null, eng=[], started=false, muted=false;
  function init(){
    if(started) return;
    const AC = window.AudioContext||window.webkitAudioContext;
    if(!AC) return;
    started=true;
    ac=new AC();
    master=ac.createGain(); master.gain.value=0.55; master.connect(ac.destination);
    const specs=[['sawtooth',0,1.0],['square',7,0.45],['sawtooth',-9,0.6]];
    for(const [type,det,vol] of specs){
      const o=ac.createOscillator(),g=ac.createGain();
      o.type=type; o.detune.value=det; g.gain.value=0;
      o.connect(g); g.connect(master); o.start();
      eng.push({o,g,vol});
    }
  }
  function resume(){ if(ac && ac.state==='suspended') ac.resume(); }
  function engineFrac(f){ // f = 0..1 throttle/speed mix
    if(!ac) return;
    const base=52+f*190;
    eng.forEach((e,i)=>{ e.o.frequency.setTargetAtTime(base*(1+i*0.015),ac.currentTime,0.05); });
  }
  function engineVol(v){
    if(!ac) return;
    eng.forEach(e=>e.g.gain.setTargetAtTime(muted?0:v*e.vol*0.05,ac.currentTime,0.08));
  }
  function blip(f1,f2,dur,type,vol){
    if(!ac||muted) return;
    const o=ac.createOscillator(),g=ac.createGain();
    o.type=type||'sine'; o.frequency.value=f1; o.connect(g); g.connect(master);
    g.gain.setValueAtTime(vol||0.12,ac.currentTime);
    if(f2) o.frequency.exponentialRampToValueAtTime(Math.max(1,f2),ac.currentTime+dur);
    g.gain.exponentialRampToValueAtTime(0.0001,ac.currentTime+dur);
    o.start(); o.stop(ac.currentTime+dur+0.02);
  }
  function noise(dur,vol,cut){
    if(!ac||muted) return;
    const n=ac.createBufferSource();
    const b=ac.createBuffer(1,Math.max(1,ac.sampleRate*dur),ac.sampleRate);
    const d=b.getChannelData(0);
    for(let i=0;i<d.length;i++) d[i]=(Math.random()*2-1)*(1-i/d.length);
    n.buffer=b;
    const g=ac.createGain(); g.gain.value=vol||0.2;
    const f=ac.createBiquadFilter(); f.type='lowpass'; f.frequency.value=cut||1400;
    n.connect(f); f.connect(g); g.connect(master); n.start();
  }
  return {
    init,resume,engineFrac,engineVol,
    setMute(v){ muted=v; if(v) engineVol(0); },
    isMuted(){ return muted; },
    boost(){ blip(280,880,.35,'sawtooth',.12); },
    nitro(){ blip(140,720,.5,'square',.14); noise(.25,.10,2600); },
    jump(){ blip(220,640,.28,'sine',.11); },
    land(){ noise(.25,.22,900); },
    hit(){ noise(.4,.34,700); blip(160,60,.25,'square',.16); },
    scrape(){ noise(.08,.06,2200); },
    lap(){ blip(660,990,.2,'square',.16); },
    ui(){ blip(520,780,.1,'square',.10); },
    count(hi){ blip(hi?880:440,hi?1180:440,hi?.45:.18,'square',.16); },
    win(){ [523,659,784,1046,1318].forEach((f,i)=>setTimeout(()=>blip(f,f,.28,'square',.16),i*130)); },
  };
})();
