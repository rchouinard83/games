"use strict";
// canvas + view globals (loaded first)
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
let VW=0, VH=0, DPR=1;
function resize(){
  DPR = Math.min(window.devicePixelRatio||1, 2);
  VW = window.innerWidth; VH = window.innerHeight;
  cv.width = Math.round(VW*DPR); cv.height = Math.round(VH*DPR);
}
addEventListener('resize', resize); resize();
const rand=(a,b)=>a+Math.random()*(b-a);
