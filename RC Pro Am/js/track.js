"use strict";
// ------------------------------------------------------------------
// TRACK: stadium-oval spline, arc-length parameterised.
// Provides at(s) -> {x,y,a,nx,ny,dk} and project(x,y) -> {s,lat,d}
// ------------------------------------------------------------------
const TRACK_W = 300;          // full drivable width (asphalt + clay aprons)
const ASPHALT_FRAC = 0.64;    // centre fraction that is grippy asphalt

const CTRL = [
  {x:760,y:240},{x:1640,y:210},{x:2330,y:470},{x:2540,y:940},
  {x:2180,y:1340},{x:1450,y:1470},{x:760,y:1340},{x:360,y:1060},
  {x:250,y:620},{x:450,y:330},
];

function catmullRom(p0,p1,p2,p3,t){
  const t2=t*t,t3=t2*t;
  return {
    x:0.5*((2*p1.x)+(-p0.x+p2.x)*t+(2*p0.x-5*p1.x+4*p2.x-p3.x)*t2+(-p0.x+3*p1.x-3*p2.x+p3.x)*t3),
    y:0.5*((2*p1.y)+(-p0.y+p2.y)*t+(2*p0.y-5*p1.y+4*p2.y-p3.y)*t2+(-p0.y+3*p1.y-3*p2.y+p3.y)*t3)
  };
}
function angNorm(a){ while(a>Math.PI)a-=2*Math.PI; while(a<-Math.PI)a+=2*Math.PI; return a; }
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;

const TRACK = (()=>{
  const pts=[];
  const n=CTRL.length, sub=40;
  for(let i=0;i<n;i++){
    const p0=CTRL[(i-1+n)%n],p1=CTRL[i],p2=CTRL[(i+1)%n],p3=CTRL[(i+2)%n];
    for(let s=0;s<sub;s++) pts.push(catmullRom(p0,p1,p2,p3,s/sub));
  }
  const N=pts.length;
  const cum=new Float64Array(N);
  for(let i=1;i<N;i++) cum[i]=cum[i-1]+Math.hypot(pts[i].x-pts[i-1].x,pts[i].y-pts[i-1].y);
  const segLast=Math.hypot(pts[0].x-pts[N-1].x,pts[0].y-pts[N-1].y);
  const total=cum[N-1]+segLast;
  const segLen=i=> i<N-1 ? cum[i+1]-cum[i] : total-cum[N-1];

  // heading (smoothed), signed curvature (smoothed), normals
  const heads=new Float64Array(N);
  for(let i=0;i<N;i++){
    const a=pts[(i-1+N)%N], b=pts[(i+1)%N];
    heads[i]=Math.atan2(b.y-a.y,b.x-a.x);
  }
  const dk=new Float64Array(N);
  for(let i=0;i<N;i++) dk[i]=angNorm(heads[(i+1)%N]-heads[i]);
  for(let pass=0;pass<4;pass++){
    const tmp=new Float64Array(N);
    for(let i=0;i<N;i++) tmp[i]=(dk[(i-2+N)%N]+2*dk[(i-1+N)%N]+3*dk[i]+2*dk[(i+1)%N]+dk[(i+2)%N])/9;
    dk.set(tmp);
  }
  for(let i=0;i<N;i++){
    pts[i].a=heads[i];
    pts[i].nx=-Math.sin(heads[i]);
    pts[i].ny=Math.cos(heads[i]);
    pts[i].dk=dk[i];
  }

  // bbox for minimap
  let minX=1e18,minY=1e18,maxX=-1e18,maxY=-1e18;
  for(const p of pts){ minX=Math.min(minX,p.x); maxX=Math.max(maxX,p.x); minY=Math.min(minY,p.y); maxY=Math.max(maxY,p.y); }

  function at(s){
    s=((s%total)+total)%total;
    // binary search on cum
    let lo=0,hi=N-1;
    while(lo<hi){ const mid=(lo+hi+1)>>1; if(cum[mid]<=s) lo=mid; else hi=mid-1; }
    const i=lo, f=(s-cum[i])/segLen(i);
    const A=pts[i], B=pts[(i+1)%N];
    const a=A.a+angNorm(B.a-A.a)*f;
    return {
      x:lerp(A.x,B.x,f), y:lerp(A.y,B.y,f),
      a, nx:-Math.sin(a), ny:Math.cos(a),
      dk:lerp(A.dk,B.dk,f)
    };
  }

  function project(x,y){
    let best=1e18,bi=0,bt=0;
    for(let i=0;i<N;i++){
      const A=pts[i],B=pts[(i+1)%N];
      const dx=B.x-A.x,dy=B.y-A.y,l2=dx*dx+dy*dy||1;
      let t=((x-A.x)*dx+(y-A.y)*dy)/l2; t=clamp(t,0,1);
      const cx=A.x+t*dx,cy=A.y+t*dy;
      const d=(x-cx)*(x-cx)+(y-cy)*(y-cy);
      if(d<best){best=d;bi=i;bt=t;}
    }
    const A=pts[bi],B=pts[(bi+1)%N];
    const cx=A.x+bt*(B.x-A.x),cy=A.y+bt*(B.y-A.y);
    const sa=Math.atan2(B.y-A.y,B.x-A.x);
    const ex=x-cx,ey=y-cy;
    const lat=ex*(-Math.sin(sa))+ey*Math.cos(sa);  // signed: + = left of heading
    return {s:cum[bi]+bt*segLen(bi), lat, d:Math.sqrt(best)};
  }

  // edge polylines for curbs / runoff strips
  const edgeL=[],edgeR=[];
  for(let i=0;i<N;i++){
    const p=pts[i], hw=TRACK_W/2;
    edgeL.push({x:p.x+p.nx*hw,y:p.y+p.ny*hw});
    edgeR.push({x:p.x-p.nx*hw,y:p.y-p.ny*hw});
  }

  return {pts,N,total,at,project,edgeL,edgeR,bbox:{minX,minY,maxX,maxY},segLen};
})();
