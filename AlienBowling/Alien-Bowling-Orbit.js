"use strict";

function createOrbitBowling(canvas){
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
  // if the GPU drops the context (common on mobile under memory pressure), stop rendering
  // instead of throwing every frame; the game shows a message and offers the 2D edition
  let contextLost=false;
  canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();contextLost=true;},false);
  renderer.outputEncoding=THREE.sRGBEncoding;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=.92;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const calmMotion=matchMedia("(prefers-reduced-motion: reduce)");
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0x171c27);
  scene.fog=new THREE.Fog(0x171c27,20,39);
  const camera=new THREE.PerspectiveCamera(42,0.72,.1,65);
  // aiming view, and the closer view the camera glides to while the ball rolls
  const AIM_VIEW={y:2.2,z:3.65,lookY:.25,lookZ:-5.7}, PIN_VIEW={y:2.0,z:-7.9,lookY:1.44,lookZ:-16};
  const view={...AIM_VIEW};let viewTime=null,shake=0;
  camera.position.set(0,view.y,view.z);
  camera.lookAt(0,view.lookY,view.lookZ);
  camera.updateMatrixWorld();

  // hex colors are sRGB; lighting needs linear values, otherwise everything looks chalky
  const tone=color=>new THREE.Color(color).convertSRGBToLinear();
  const materials=new Map();
  const unit=new THREE.BoxGeometry(1,1,1);
  const round=new THREE.SphereGeometry(1,32,22);
  const capsule=new THREE.CylinderGeometry(1,1,1,12);
  function material(color,lit=false){
    const key=color+":"+lit;
    if(!materials.has(key)) materials.set(key,lit
      ? new THREE.MeshBasicMaterial({color:tone(color)})
      : new THREE.MeshStandardMaterial({color:tone(color),roughness:.6,envMapIntensity:.55}));
    return materials.get(key);
  }
  function piece(parent,shape,color,x,y,z,sx,sy,sz,lit){
    const object=new THREE.Mesh(shape,material(color,lit));
    object.position.set(x,y,z);
    object.scale.set(sx,sy,sz);
    parent.add(object);
    return object;
  }
  const box=(parent,color,x,y,z,w,h,d,lit)=>piece(parent,unit,color,x,y,z,w,h,d,lit);
  const oval=(parent,color,x,y,z,w,h,d,lit)=>piece(parent,round,color,x,y,z,w,h,d,lit);
  const rimLights=[];
  const laneAccents=[];
  // soft studio surroundings, so the ball and the aliens have something to reflect
  {
    const studio=new THREE.Scene(), panel=(color,power,x,y,z,w,h,d)=>{
      const m=new THREE.Mesh(unit,new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(power)}));
      m.position.set(x,y,z);m.scale.set(w,h,d);studio.add(m);
    };
    studio.background=new THREE.Color(0x141a24);
    for(let i=0;i<4;i++)panel(0xfff3df,5,0,4.6,-7+i*4.4,5.5,.05,.7);
    panel(0x9ae8fa,1.6,-6,1.4,0,.1,.5,12);panel(0xffc49a,1.6,6,1.4,0,.1,.5,12);
    panel(0x6b5a4b,.8,0,-2,0,14,.1,18);
    const pmrem=new THREE.PMREMGenerator(renderer);
    scene.environment=pmrem.fromScene(studio,.03).texture;pmrem.dispose();
  }
  const everywhere=light=>{light.layers.enable(1);scene.add(light);return light;}; // layer 1 = what the lane mirrors
  const ambient=everywhere(new THREE.HemisphereLight(0xc5dbed,0x4a4046,.62));
  const glowLight=everywhere(new THREE.PointLight(0x2f9dff,0,16,1.4));
  glowLight.position.set(0,3.6,-8);
  const key=everywhere(new THREE.DirectionalLight(0xffe2ba,1.35));
  key.position.set(-2.4,9,-4.6);key.target.position.set(0,0,-7.6);scene.add(key.target);
  key.castShadow=true;key.shadow.mapSize.set(512,2048);key.shadow.bias=-.0006;key.shadow.normalBias=.012;key.shadow.radius=3;
  Object.assign(key.shadow.camera,{left:-2.3,right:2.3,top:11.4,bottom:-11.4,near:1,far:20});
  const fill=everywhere(new THREE.DirectionalLight(0x76cadd,.5));
  fill.position.set(3,2,-17);
  // a warm spot on the rack, like the lights over a real pin deck
  const deckSpot=everywhere(new THREE.SpotLight(0xfff0d8,1.7,9,.62,.75,1.1));
  deckSpot.position.set(0,3.9,-11.2);deckSpot.target.position.set(0,.1,-14.9);scene.add(deckSpot.target);

  const makeTexture=(width,height,draw)=>{
    const art=document.createElement("canvas");
    art.width=width;art.height=height;
    draw(art.getContext("2d"));
    const map=new THREE.CanvasTexture(art);
    map.encoding=THREE.sRGBEncoding;
    if(height===1024){map.wrapT=THREE.RepeatWrapping;map.repeat.set(1,2);} // lane skins: finer grain down the lane
    map.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8);
    return map;
  };
  const wood=makeTexture(256,1024,c=>{
    let seed=8123;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    for(let i=0;i<19;i++){
      const x=i*256/19,shade=9-Math.floor(random()*18);
      c.fillStyle=`rgb(${158+shade},${104+shade},${65+shade})`;
      c.fillRect(x,0,256/19+.5,1024);
      for(let g=0;g<20;g++){
        c.strokeStyle=g%2?"#53271926":"#ffe7bc32";
        c.lineWidth=.35+random()*.8;
        const gx=x+random()*12, y=random()*930;
        c.beginPath();c.moveTo(gx,y);
        c.bezierCurveTo(gx+2,y+26,gx-2,y+63,gx+1,y+94+random()*119);c.stroke();
      }
      c.fillStyle="#291a1536";c.fillRect(x,0,.65,1024);
      for(let y=(i*137)%180;y<1024;y+=180)c.fillRect(x,y,256/19,1);
    }
  });
  const cosmicSkin=makeTexture(256,1024,c=>{
    const glow=c.createLinearGradient(0,0,256,1024);
    glow.addColorStop(0,"#070b24");glow.addColorStop(.5,"#151037");glow.addColorStop(1,"#080d28");
    c.fillStyle=glow;c.fillRect(0,0,256,1024);
    let seed=8675309;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    for(let i=0;i<150;i++){
      const x=random()*256,y=random()*1024,r=.5+random()*1.8;
      c.fillStyle=i%3?"#7df9ff":"#e6a4ff";c.shadowColor=c.fillStyle;c.shadowBlur=5+r*2;
      c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
    }
    c.shadowBlur=0;c.strokeStyle="#8d7dff55";c.lineWidth=1;
    for(let i=0;i<12;i++){
      const x=random()*256,y=random()*1024;
      c.beginPath();c.moveTo(x,y);c.lineTo(x+12+random()*35,y+8+random()*28);c.lineTo(x+28+random()*45,y+4+random()*45);c.stroke();
    }
    for(let i=1;i<19;i++){
      c.fillStyle=i%2?"#7df9ff55":"#c77dff55";c.fillRect(i*256/19,0,1,1024);
    }
  });
  const glowSkin=makeTexture(256,1024,c=>{
    c.fillStyle="#07101f";c.fillRect(0,0,256,1024);
    for(let i=1;i<16;i++){
      c.fillStyle=i%2?"#0e2a52":"#123864";c.fillRect(i*256/16,0,256/16+.5,1024);
    }
    c.fillStyle="#2f9dff";c.shadowColor="#2f9dff";c.shadowBlur=12;
    for(const x of [6,128,250])c.fillRect(x,0,2,1024);
    c.shadowBlur=0;
  });
  const themes={
    "Oort Gate":{shell:0x25485e,trim:0x9ae8fa,ceiling:0x3b6079,key:0xc8edff,grain:"#6ba8c1",style:"ice"},
    Jupiter:{shell:0x48313e,trim:0xffc986,ceiling:0x66444b,key:0xffd4a0,grain:"#70472f",style:"storm"},
    Mars:{shell:0x6a433b,trim:0xff9f72,ceiling:0x50322b,key:0xffc19f,grain:"#a66249",style:"stone"},
    Earth:{shell:0x233b3e,trim:0xa8edd5,ceiling:0x374c50,key:0xffe2ba,grain:"#af784d",style:"wood"},
  };
  const laneSkins={};
  for(const [name,theme] of Object.entries(themes)){
    if(theme.style==="wood"){laneSkins[name]=wood;continue;}
    laneSkins[name]=makeTexture(256,1024,c=>{
      c.fillStyle=theme.grain;c.fillRect(0,0,256,1024);
      const glaze=c.createLinearGradient(0,0,256,0);
      glaze.addColorStop(0,"#0d182449");
      glaze.addColorStop(.5,theme.style==="ice"?"#cadff572":"#f6d0a34c");
      glaze.addColorStop(1,"#0d182460");
      c.fillStyle=glaze;c.fillRect(0,0,256,1024);
      let seed=417;
      const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
      for(let i=0;i<2200;i++){
        c.fillStyle=i%2?"#15112220":"#fff4e220";
        c.fillRect(random()*256,random()*1024,1+random()*1.5,1+random()*4);
      }
      if(theme.style==="ice"){
        for(let i=0;i<33;i++){
          const x=random()*256,y=random()*1024;
          c.strokeStyle=i%3?"#edfaff58":"#21446c52";
          c.beginPath();c.moveTo(x,y);c.lineTo(x-14,y+28);c.lineTo(x+5,y+54);c.lineTo(x-12,y+96);
          c.stroke();
        }
      }else if(theme.style==="storm"){
        for(let i=1;i<16;i++){
          c.strokeStyle=i%2?"#fae2b04d":"#301a1969";
          c.beginPath();c.moveTo(i*16,0);c.lineTo(i*16,1024);c.stroke();
        }
        for(let i=0;i<75;i++){
          const x=random()*256, y=random()*1024;
          c.strokeStyle="#efb77f35";c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+3,y+53,x-4,y+75,x+1,y+146);c.stroke();
        }
      }else{
        c.strokeStyle="#4b22234d";
        for(let y=64;y<1024;y+=128){
          c.beginPath();c.moveTo(0,y);c.lineTo(256,y);c.stroke();
        }
        for(let i=0;i<40;i++){
          const x=random()*256,y=random()*1024;
          c.strokeStyle="#e69b7865";c.beginPath();c.moveTo(x,y);c.lineTo(x+12,y+3);c.lineTo(x+31,y+21);c.stroke();
        }
      }
    });
  }
  const deckGeometry=new THREE.PlaneGeometry(2.26,20.8);
  deckGeometry.rotateX(-Math.PI/2);
  const deckMaterial=new THREE.MeshStandardMaterial({map:wood,roughness:.5,envMapIntensity:.35});
  // The oiled lane mirrors what stands on it: the scene is drawn once more from under the floor,
  // and the lane shader blends that picture in, blurrier with distance and stronger at low angles.
  const mirror=new THREE.WebGLRenderTarget(256,356);
  mirror.texture.encoding=renderer.outputEncoding;mirror.texture.generateMipmaps=false;
  const mirrorCamera=new THREE.PerspectiveCamera();mirrorCamera.layers.set(1);
  const mirrorUniforms={mirrorMap:{value:mirror.texture},mirrorMatrix:{value:new THREE.Matrix4()},mirrorMix:{value:1},mirrorTint:{value:new THREE.Color(1,1,1)}};
  const mirrorBias=new THREE.Matrix4().set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1);
  deckMaterial.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,mirrorUniforms);
    shader.vertexShader="uniform mat4 mirrorMatrix;varying vec4 vMirror;\n"+shader.vertexShader
      .replace("#include <project_vertex>","#include <project_vertex>\nvMirror=mirrorMatrix*modelMatrix*vec4(position,1.);");
    shader.fragmentShader="uniform sampler2D mirrorMap;uniform float mirrorMix;uniform vec3 mirrorTint;varying vec4 vMirror;\n"+shader.fragmentShader
      .replace("#include <tonemapping_fragment>",`
        if(mirrorMix>0.){
          vec2 at=vMirror.xy/vMirror.w;vec3 seen=vec3(0.);float total=0.;
          for(int i=-5;i<=5;i++){float k=float(i)*.6,w=exp(-k*k*.18);
            seen+=w*pow(texture2D(mirrorMap,at+vec2(k*.0011,k*.0062)).rgb,vec3(2.2));total+=w;}
          float facing=clamp(dot(normalize(vViewPosition),normal),0.,1.);
          float shine=mix(.13,.72,pow(1.-facing,2.6))*mirrorMix;
          gl_FragColor.rgb=mix(gl_FragColor.rgb,seen/total*mirrorTint,shine);
        }
        #include <tonemapping_fragment>`);
  };
  function drawMirror(){
    mirrorCamera.position.set(camera.position.x,-camera.position.y,camera.position.z);
    mirrorCamera.up.set(0,1,0);mirrorCamera.lookAt(view.x||0,-view.lookY,view.lookZ);
    mirrorCamera.projectionMatrix.copy(camera.projectionMatrix);mirrorCamera.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    mirrorCamera.updateMatrixWorld();mirrorCamera.matrixWorldInverse.copy(mirrorCamera.matrixWorld).invert();
    mirrorUniforms.mirrorMatrix.value.copy(mirrorBias).multiply(mirrorCamera.projectionMatrix).multiply(mirrorCamera.matrixWorldInverse);
    renderer.setRenderTarget(mirror);renderer.render(scene,mirrorCamera);renderer.setRenderTarget(null);
  }
  const inlay=new THREE.MeshStandardMaterial({color:tone(0xd8bc91),roughness:.61});
  const alignmentMarks=[];
  const aimArrow=new THREE.ConeGeometry(.054,.13,3);
  aimArrow.rotateX(-Math.PI/2);
  const signArt=makeTexture(640,192,c=>{
    const glow=c.createLinearGradient(0,0,640,192);glow.addColorStop(0,"#203c4a");glow.addColorStop(.5,"#182538");glow.addColorStop(1,"#111827");
    c.fillStyle=glow;c.fillRect(0,0,640,192);
    c.fillStyle="#8fe3d333";for(let y=20;y<192;y+=8)c.fillRect(0,y,640,1);
    c.strokeStyle="#a7efd9";c.lineWidth=3;c.strokeRect(8,8,624,176);c.strokeStyle="#a7efd944";c.lineWidth=1;c.strokeRect(15,15,610,162);
    c.save();c.translate(92,96);c.strokeStyle="#a7efd9";c.lineWidth=5;c.beginPath();c.arc(0,0,43,0,Math.PI*2);c.stroke();
    c.save();c.rotate(-.38);c.strokeStyle="#ffd18c";c.lineWidth=4;c.beginPath();c.ellipse(0,0,58,20,0,0,Math.PI*2);c.stroke();c.restore();
    c.fillStyle="#f2ffdc";c.shadowColor="#a7efd9";c.shadowBlur=16;c.beginPath();c.arc(0,0,13,0,Math.PI*2);c.fill();c.restore();
    c.textAlign="left";c.textBaseline="middle";c.font="800 24px system-ui";c.fillStyle="#a7efd9";c.fillText("ALIEN ARCADE",166,65);
    c.font="950 58px system-ui";c.fillStyle="#f2f3dd";c.shadowColor="#a7efd9";c.shadowBlur=10;c.fillText("ORBIT LANES",164,125);c.shadowBlur=0;
    c.fillStyle="#ffd18c";c.fillRect(166,158,274,4);
    c.fillStyle="#e8f8ef";c.font="700 16px system-ui";c.fillText("TEN ALIENS · ONE PERFECT SHOT",452,161,168);
  });
  box(scene,0x252831,0,-.34,-8,18,.4,24).userData.floor=true;
  const gutterShape=new THREE.CylinderGeometry(.155,.155,20.7,14,1,true,-Math.PI/2,Math.PI); // a real half-round channel
  gutterShape.rotateX(Math.PI/2);gutterShape.scale(1,.82,1);
  const gutterMaterial=new THREE.MeshStandardMaterial({color:tone(0x3b4659),roughness:.38,metalness:.35,side:THREE.DoubleSide});
  for(let i=-2;i<=2;i++){
    const x=i*3.02;
    const deck=new THREE.Mesh(deckGeometry,deckMaterial);
    deck.position.set(x,.002,-7.4);deck.receiveShadow=i===0;deck.userData.floor=true;scene.add(deck);
    for(const side of [-1,1]){
      const channel=new THREE.Mesh(gutterShape,gutterMaterial);channel.position.set(x+side*1.285,.0,-7.47);
      channel.receiveShadow=i===0;channel.userData.floor=true;scene.add(channel);
      box(scene,0x43474b,x+side*1.47,-.015,-7.47,.07,.16,20.65);
      if(i===0){
        // own material: draw() recolors these per world, and the shared cache would leak that change
        const rimMat=new THREE.MeshBasicMaterial({color:0x94e8d4});
        const rim=box(scene,0x94e8d4,x+side*1.45,.071,-8.4,.03,.016,17.9,true);
        rim.material=rimMat;rimLights.push(rim);
        const trace=box(scene,0x94e8d4,x+side*.91,.013,-7.43,.012,.008,19.5,true);
        trace.material=new THREE.MeshBasicMaterial({color:0x94e8d4,transparent:true,opacity:.22});laneAccents.push(trace);
      }
    }
    box(scene,0x181f28,x,.78,-18.15,2.83,1.67,.27);
    box(scene,0x35464f,x,1.18,-17.85,2.65,.27,.23);
    box(scene,0xa7d8c5,x,1.035,-17.71,2.45,.045,.06,true);
  }
  box(scene,0x483227,0,0,-.305,2.25,.013,.041);
  for(let i=-3;i<=3;i++){
    const marker=new THREE.Mesh(aimArrow,inlay);
    marker.position.set(i*.22,.014,-3.5-Math.abs(i)*.17);scene.add(marker);
    alignmentMarks.push(marker);
  }

  box(scene,0x19242b,0,2.45,-19.1,17,4.9,.35);
  box(scene,0x394b50,0,2.66,-18.91,16.8,1.51,.09);
  box(scene,0x25343a,0,1.82,-18.85,16.8,.12,.13);
  box(scene,0x617d79,0,3.44,-18.83,16.8,.072,.085);
  const interior=new THREE.Group();
  scene.add(interior);
  for(const [name,theme] of Object.entries(themes)){
    const room=new THREE.Group();
    room.visible=false;
    room.name=name;
    interior.add(room);
    box(room,theme.ceiling,0,4.59,-8,17,.29,23);
    for(let i=0;i<7;i++){
      const z=-17.5+i*3.05;
      if(theme.style==="ice"){
        box(room,0x7597aa,0,4.25,z,16,.24,.42);
        for(const side of [-1,1]){
          const brace=box(room,0x5c8095,side*6.25,2.98,z,.27,3.72,.32);
          brace.rotation.z=side*-.39;
          box(room,theme.trim,side*2.9,4.09,z,2.65,.025,.14,true);
        }
      }else if(theme.style==="storm"){
        const arch=new THREE.TorusGeometry(6.55,.15,8,30,Math.PI);
        piece(room,arch,0x875b54,0,0,z,1,.66,1);
        box(room,theme.trim,0,4.13,z,1.35,.03,.35,true);
      }else if(theme.style==="stone"){
        box(room,0x74443a,0,3.96,z,16,.47,.57);
        for(const side of [-1,1]){
          box(room,0x855449,side*6.35,1.95,z,.82,4,.63);
          box(room,theme.trim,side*4.4,3.71,z,1.28,.025,.26,true);
        }
      }else{
        box(room,0x4d5658,0,4.26,z,16,.22,.36);
        for(const x of [-5.8,-2.8,0,2.8,5.8]) {
          box(room,0x293a43,x,4.13,z,1.1,.14,.53);
          box(room,0xffe5c2,x,4.05,z,1,.025,.37,true);
        }
      }
      for(const side of [-1,1]){
        box(room,theme.shell,side*7.9,1.94,z,.21,4.12,3.2);
        box(room,theme.trim,side*7.78,1.14,z,.045,.047,3.05,true);
      }
    }
    const vista=makeTexture(640,190,c=>{
      const gradients={
        ice:["#101f40","#91bed7"],storm:["#502c50","#f1a775"],
        stone:["#482c44","#d38a69"],wood:["#1b3740","#517c71"],
      };
      const fade=c.createLinearGradient(0,0,0,190);
      gradients[theme.style].forEach((color,i)=>fade.addColorStop(i,color));
      c.fillStyle=fade;c.fillRect(0,0,640,190);
      if(theme.style==="storm"){
        for(let i=0;i<13;i++){
          const y=i*15;
          c.strokeStyle=i%2?"#f9c0928c":"#6f3b568b";c.lineWidth=9+i%4;
          c.beginPath();c.moveTo(0,y);c.bezierCurveTo(190,y+46,330,y-45,640,y+12);c.stroke();
        }
      }else if(theme.style==="wood"){
        for(let i=0;i<26;i++){
          const x=i*26,y=70+(i*67)%80;
          c.fillStyle="#13232d";c.fillRect(x,y,21,190-y);
          for(let wy=y+9;wy<181;wy+=15){
            c.fillStyle=i%3?"#e4bf8289":"#a9dbc5a8";
            c.fillRect(x+5,wy,3,4);c.fillRect(x+13,wy,3,4);
          }
        }
      }else{
        c.fillStyle=theme.style==="ice"?"#c3e9f0":"#ffd9a7";
        c.beginPath();c.arc(432,70,theme.style==="ice"?64:27,0,2*Math.PI);c.fill();
        for(let band=0;band<3;band++){
          c.fillStyle=(theme.style==="ice"?["#7198b3","#52738d","#263f58"]:["#b6776c","#92524c","#663c45"])[band];
          c.beginPath();c.moveTo(0,190);
          for(let x=0;x<=640;x+=32)c.lineTo(x,115+band*17+Math.sin(x*.036+band*3)*(.7-band*.12)*27+Math.sin(x*.017)*18);
          c.lineTo(640,190);c.fill();
        }
      }
    });
    for(const side of [-1,1]){
      const windowPanel=new THREE.Mesh(new THREE.PlaneGeometry(4.6,1.57),new THREE.MeshBasicMaterial({map:vista}));
      box(room,theme.shell,side*5.14,2.9,-18.93,4.88,1.83,.16);
      windowPanel.position.set(side*5.14,2.9,-18.83);room.add(windowPanel);
    }
  }
  let activeTheme=null,mirrorOn=true;
  let cosmicLane=false,glowLane=false,ballColor=0x487d72;
  function applyTheme(world,cosmic=false,glow=false){
    const themeKey=glow?"Glow Bowl":cosmic?"Cosmic Lanes":world.name;
    if(activeTheme===themeKey)return;
    activeTheme=themeKey;cosmicLane=cosmic;glowLane=glow;
    // Cosmic Lanes and Glow Bowl reuse the world geometry with their own lighting rigs.
    const theme=glow||cosmic?themes.Earth:(themes[activeTheme]||themes.Earth);
    for(const room of interior.children)room.visible=!cosmic&&!glow&&room.name===activeTheme;
    glowRoom.visible=glow;
    for(const halo of glowLampHalos)halo.visible=glow;
    deckMaterial.map=glow?glowSkin:cosmic?cosmicSkin:(laneSkins[activeTheme]||wood);
    deckMaterial.roughness=theme.style==="ice"?.42:theme.style==="stone"?.66:.48;
    deckMaterial.envMapIntensity=.35;ballMat.envMapIntensity=1.15;
    mirrorUniforms.mirrorMix.value=mirrorOn?(theme.style==="stone"?.62:theme.style==="ice"?1:.88):0;
    mirrorUniforms.mirrorTint.value.set(theme.style==="wood"?0xffe9cf:theme.style==="stone"?0xffd9c6:0xffffff);
    const onIce=theme.style==="ice";
    inlay.color.copy(tone(onIce?0x17364d:0x33180f));inlay.emissive.setHex(0x000000);inlay.emissiveIntensity=0;
    for(const mark of alignmentMarks)mark.scale.setScalar(onIce?1.24:1);
    deckMaterial.emissive.setHex(0x000000);deckMaterial.emissiveIntensity=0;deckMaterial.emissiveMap=null;
    deckMaterial.needsUpdate=true;
    for(const trace of laneAccents){trace.material.color.setHex(theme.trim);trace.material.opacity=theme.style==="ice"?.32:.2;}
    key.color.setHex(theme.key);key.intensity=1.35;
    fill.color.setHex(theme.trim);fill.intensity=.5;
    for(const light of sideLights)light.intensity=.27;
    ambient.intensity=.62;ambient.color.setHex(0xc5dbed);
    deckSpot.color.setHex(0xfff0d8);deckSpot.intensity=1.7;glowLight.intensity=0;
    gutterMaterial.color.setHex(0x3b4659);gutterMaterial.emissive.setHex(0x000000);gutterMaterial.emissiveIntensity=0;
    scene.background.copy(tone(theme.shell)).multiplyScalar(.6);
    scene.fog.color.copy(scene.background);
    if(cosmic){
      deckMaterial.roughness=.28;
      mirrorUniforms.mirrorMix.value=mirrorOn?.96:0;
      mirrorUniforms.mirrorTint.value.set(0xd8ccff);
      inlay.color.copy(tone(0x17132e));
      key.color.setHex(0x9bdcff);fill.color.setHex(0xff83d4);
      scene.background.set(0x070a1c);scene.fog.color.copy(scene.background);
      for(const [i,trace] of laneAccents.entries()){
        trace.material.color.setHex(i===0?0x72f7ff:0xff72d0);trace.material.opacity=.55;
      }
    }
    if(glow){
      deckMaterial.roughness=.3;
      mirrorUniforms.mirrorMix.value=mirrorOn?.62:0;
      mirrorUniforms.mirrorTint.value.set(0x2f9dff);
      inlay.color.copy(tone(0x0a2a55));inlay.emissive.setHex(0x174bba);inlay.emissiveIntensity=.45;
      // The ceiling lamp grid supplies the visible UV light; the rest of the room stays dark.
      ambient.intensity=.07;ambient.color.setHex(0x183a80);
      key.intensity=.08;key.color.setHex(0x5277ff);
      deckSpot.color.setHex(0x668cff);deckSpot.intensity=1.05;glowLight.intensity=.8;
      fill.color.setHex(0x7a62ff);fill.intensity=.16;
      for(const light of sideLights)light.intensity=.08;
      deckMaterial.envMapIntensity=.12;ballMat.envMapIntensity=.32;
      deckMaterial.emissive.setHex(0x06152f);deckMaterial.emissiveIntensity=.18;
      for(const light of glowFixtures)light.intensity=3.2;
      for(const tube of glowTubes){tube.visible=true;tube.material.color.setHex(tube.userData.neon);}
      for(const strip of glowWallNeon){
        strip.visible=true;
        strip.material.color.setHex(strip.userData.neon);
      }
      for(const halo of glowLampHalos)halo.visible=true;
      gutterMaterial.color.setHex(0x01040d);gutterMaterial.emissive.setHex(0x102f80);gutterMaterial.emissiveIntensity=.38;
      for(const light of rimLights)light.material.color.setHex(0x72eaff);
      for(const trace of laneAccents){trace.material.color.setHex(0xb56cff);trace.material.opacity=.9;}
      scene.background.set(0x01030a);scene.fog.color.set(0x01030a);
    }
  }
  const screenWidth=5.45, screenHeight=2.2;
  const screenGroup=new THREE.Group();
  scene.add(screenGroup);
  box(screenGroup,0x101519,0,2.66,-18.68,screenWidth+.19,screenHeight+.15,.16);
  const screenMaterial=new THREE.MeshBasicMaterial({map:signArt,toneMapped:false});
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(screenWidth,screenHeight),screenMaterial);
  screen.position.set(0,2.66,-18.59);
  screenGroup.add(screen);
  const streakCanvas=document.createElement("canvas");streakCanvas.width=768;streakCanvas.height=310;
  const streakInk=streakCanvas.getContext("2d");
  const streakTexture=new THREE.CanvasTexture(streakCanvas);
  streakTexture.encoding=THREE.sRGBEncoding;
  const streakPalettes=["#8cecff","#ffbd68","#ff79c8","#b8ff6d","#d4a0ff","#ffe66d","#73ffd9","#ff8b72","#9eb7ff","#f6ef99","#ff9bce","#fff2a1"];
  function drawStreakCard(streak,time){
    const c=streakInk,n=Math.max(2,Math.min(12,streak.count)),accent=streakPalettes[(n-2)%streakPalettes.length];
    c.clearRect(0,0,768,310);
    const bg=c.createLinearGradient(0,0,768,310);bg.addColorStop(0,"#11152f");bg.addColorStop(.55,"#202048");bg.addColorStop(1,"#101a32");
    c.fillStyle=bg;c.fillRect(0,0,768,310);
    c.save();c.translate(132,154);c.rotate(time*.12);c.strokeStyle=accent+"36";c.lineWidth=2;
    for(let i=0;i<18;i++){c.rotate(Math.PI/9);c.beginPath();c.moveTo(0,0);c.lineTo(0,-153);c.stroke();}
    c.restore();
    for(let i=0;i<22;i++){
      const x=(i*137+41)%768,y=(i*83+17)%310,r=1.5+(i%3);
      c.globalAlpha=.35+.55*(.5+.5*Math.sin(time*3+i));c.fillStyle=i%3?"#fff4d2":accent;
      c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
    }
    c.globalAlpha=1;
    // A custom orbit-medal: each tiny alien-pin light represents one consecutive strike.
    c.save();c.shadowColor=accent;c.shadowBlur=23;c.strokeStyle=accent;c.lineWidth=3;
    c.beginPath();c.arc(132,154,91,0,Math.PI*2);c.stroke();c.shadowBlur=0;
    c.strokeStyle=accent+"80";c.lineWidth=1.5;c.beginPath();c.ellipse(132,154,103,34,-.42,0,Math.PI*2);c.stroke();
    for(let i=0;i<n;i++){
      const a=-Math.PI/2+i*Math.PI*2/n+time*.22,x=132+Math.cos(a)*76,y=154+Math.sin(a)*76;
      c.fillStyle=accent;c.shadowColor=accent;c.shadowBlur=12;c.beginPath();c.arc(x,y,5.5,0,Math.PI*2);c.fill();c.shadowBlur=0;
      c.fillStyle="#fff7de";c.beginPath();c.arc(x-1.5,y-1.5,1.5,0,Math.PI*2);c.fill();
    }
    c.restore();
    c.textAlign="center";c.textBaseline="middle";c.font="950 74px system-ui";c.lineJoin="round";
    c.lineWidth=9;c.strokeStyle="#10152c";c.strokeText(String(n),132,157);
    c.fillStyle="#fff7dc";c.shadowColor=accent;c.shadowBlur=18;c.fillText(String(n),132,157);c.shadowBlur=0;
    c.textAlign="left";c.font="850 19px system-ui";c.fillStyle=accent;c.fillText("ALIEN ARCADE  ·  STRIKE STREAK",250,76);
    c.font="950 43px system-ui";c.lineWidth=6;c.strokeStyle="#10152c";c.strokeText(streak.title,250,137,485);
    c.fillStyle="#fff7dc";c.shadowColor=accent;c.shadowBlur=13;c.fillText(streak.title,250,137,485);c.shadowBlur=0;
    c.font="800 20px system-ui";c.fillStyle="#d7def5";c.fillText(`${n} STRIKES IN A ROW`,252,181);
    c.fillStyle="#ffffff18";c.beginPath();c.roundRect(250,213,470,34,17);c.fill();
    c.fillStyle=accent;c.beginPath();c.roundRect(250,213,470,34,17);c.fill();
    c.fillStyle="#151831";c.font="900 17px system-ui";c.textAlign="center";c.fillText("THE ALIENS ARE RUNNING OUT OF PINS!",485,230);
    streakTexture.needsUpdate=true;
  }
  const monitorCanvases=Array.from({length:2},()=>{const canvas=document.createElement("canvas");canvas.width=336;canvas.height=230;return canvas;});
  const monitorInks=monitorCanvases.map(canvas=>canvas.getContext("2d"));
  const monitorTextures=monitorCanvases.map(canvas=>{const texture=new THREE.CanvasTexture(canvas);texture.encoding=THREE.sRGBEncoding;return texture;});
  const monitorMaterials=monitorTextures.map(map=>new THREE.MeshBasicMaterial({map,toneMapped:false}));
  const pinMonitorShape=new THREE.PlaneGeometry(2.18,1.49);
  for(const [index,side] of [-1,1].entries()){
    box(scene,0x101519,side*4.04,2.61,-18.59,2.30,1.60,.13);
    const monitor=new THREE.Mesh(pinMonitorShape,monitorMaterials[index]);
    monitor.position.set(side*4.04,2.61,-18.51);
    scene.add(monitor);
  }
  let currentRack="",currentMonitorInfo="";
  function updatePinMonitors(pins,frameNumber,scoreNow,shot,world){
    let mask=0;
    for(const pin of pins)if(!pin.down)mask|=1<<pin.index;
    const rackKey=`${mask}|${world.name}`;
    if(rackKey!==currentRack){
      currentRack=rackKey;const ink=monitorInks[0],accent=themes[world.name]?.trim||0xa7efd9;
      ink.fillStyle="#101923";ink.fillRect(0,0,336,230);
      ink.fillStyle="#1d2d38";ink.fillRect(0,0,336,45);ink.fillStyle="#"+accent.toString(16).padStart(6,"0");ink.fillRect(0,43,336,3);
      ink.textAlign="left";ink.textBaseline="middle";ink.font="800 20px system-ui";ink.fillStyle="#ecf7f2";ink.fillText("PIN DECK",18,23);
      const standing=pins.filter(pin=>!pin.down).length;ink.textAlign="right";ink.font="800 18px system-ui";ink.fillStyle="#"+accent.toString(16).padStart(6,"0");ink.fillText(`${standing} / 10 UP`,318,23);
      for(let row=0;row<4;row++)for(let column=0;column<=row;column++){
        const index=row*(row+1)/2+column,x=168+(column-row/2)*62,y=197-row*42,up=Boolean(mask&(1<<index));
        ink.save();ink.shadowColor=up?"#"+accent.toString(16).padStart(6,"0"):"transparent";ink.shadowBlur=up?10:0;
        ink.fillStyle=up?"#"+accent.toString(16).padStart(6,"0"):"#273744";ink.beginPath();ink.arc(x,y,17,0,Math.PI*2);ink.fill();ink.restore();
        ink.fillStyle=up?"#11202a":"#8998a2";ink.font="800 16px system-ui";ink.textAlign="center";ink.fillText(String(index+1),x,y+.5);
      }
      monitorTextures[0].needsUpdate=true;
    }
    const info=`${frameNumber}|${scoreNow}|${shot}|${world.name}`;
    if(info===currentMonitorInfo)return;currentMonitorInfo=info;
    const ink=monitorInks[1],accent=themes[world.name]?.trim||0xa7efd9;
    ink.fillStyle="#101923";ink.fillRect(0,0,336,230);ink.fillStyle="#1d2d38";ink.fillRect(0,0,336,45);
    ink.fillStyle="#"+accent.toString(16).padStart(6,"0");ink.fillRect(0,43,336,3);
    ink.textAlign="left";ink.textBaseline="middle";ink.font="800 18px system-ui";ink.fillStyle="#aebfca";ink.fillText("LIVE FRAME",18,23);
    ink.textAlign="right";ink.fillStyle="#"+accent.toString(16).padStart(6,"0");ink.font="900 20px system-ui";ink.fillText(`${String(frameNumber).padStart(2,"0")} / 10`,318,23);
    ink.textAlign="center";ink.font="700 15px system-ui";ink.fillStyle="#9eafbd";ink.fillText("MATCH SCORE",168,83);
    ink.font="950 66px system-ui";ink.fillStyle="#f1f6e7";ink.shadowColor="#"+accent.toString(16).padStart(6,"0");ink.shadowBlur=12;ink.fillText(String(scoreNow),168,147);ink.shadowBlur=0;
    ink.fillStyle="#344751";ink.beginPath();ink.roundRect(18,190,300,20,10);ink.fill();
    ink.fillStyle="#"+accent.toString(16).padStart(6,"0");ink.beginPath();ink.roundRect(18,190,300*Math.min(1,scoreNow/150),20,10);ink.fill();
    ink.font="800 15px system-ui";ink.fillStyle="#edf5f2";ink.textAlign="center";ink.fillText(shot,168,220);
    monitorTextures[1].needsUpdate=true;
  }
  const pinFeed=new THREE.WebGLRenderTarget(768,310);
  pinFeed.texture.encoding=renderer.outputEncoding;
  const pinCamera=new THREE.PerspectiveCamera(34,screenWidth/screenHeight,.1,45);
  pinCamera.position.set(1.44,2.16,-11.12);
  pinCamera.lookAt(0,.24,-14.86);
  const reactionCamera=new THREE.PerspectiveCamera(29,screenWidth/screenHeight,.08,35);
  const captionArt=document.createElement("canvas");
  captionArt.width=768;captionArt.height=92;
  const captionInk=captionArt.getContext("2d");
  const captionMap=new THREE.CanvasTexture(captionArt);
  captionMap.encoding=THREE.sRGBEncoding;
  const caption=new THREE.Mesh(new THREE.PlaneGeometry(screenWidth,.61),
    new THREE.MeshBasicMaterial({map:captionMap,transparent:true,depthTest:false,depthWrite:false,toneMapped:false}));
  caption.position.set(0,4.09,-18.58);
  caption.renderOrder=10;
  screenGroup.add(caption);
  let lastCaption="";
  function showCaption(name,text){
    caption.visible=Boolean(text);
    const key=name+"\n"+text;
    if(!caption.visible||key===lastCaption)return;
    lastCaption=key;
    captionInk.clearRect(0,0,768,92);
    captionInk.fillStyle="#111d29ee";
    captionInk.fillRect(0,0,768,92);
    if(name){
      captionInk.font="700 24px system-ui";
      captionInk.fillStyle="#a6edcf";
      captionInk.fillText(name,21,29,725);
    }
    captionInk.fillStyle="#fff7dc";
    captionInk.font="800 39px system-ui";
    captionInk.fillText(text,21,name?71:58,726);
    captionMap.needsUpdate=true;
  }

  function frameReaction(pins,speaker){
    const standing=pins.filter(pin=>!pin.down);
    if(!standing.length)return false;
    let x,y;
    if(speaker&&!speaker.down){
      x=speaker.x;
      y=speaker.y;
    }else{
      x=(Math.min(...standing.map(pin=>pin.x))+Math.max(...standing.map(pin=>pin.x)))/2;
      y=(Math.min(...standing.map(pin=>pin.y))+Math.max(...standing.map(pin=>pin.y)))/2;
    }
    const distance=speaker&&!speaker.down?1.68:2.13;
    reactionCamera.position.set(x,.62,-y+distance);
    reactionCamera.lookAt(x,.29,-y);
    return true;
  }
  let lastFeed=-Infinity;

  function floorMark(geometry,color,x,z){
    const mark=new THREE.Mesh(geometry,material(color,true));
    mark.position.set(x,.022,z);
    scene.add(mark);
    return mark;
  }
  const discShape=new THREE.CircleGeometry(.033,12);
  discShape.rotateX(-Math.PI/2);
  const aimDots=Array.from({length:13},()=>floorMark(discShape,0xeaffab,0,0));
  const ring=new THREE.RingGeometry(.067,.087,24);
  ring.rotateX(-Math.PI/2);
  const targetDot=floorMark(ring,0xeaffab,0,0);
  const guideMarks=[...aimDots,targetDot];
  const borderRing=new THREE.RingGeometry(.056,.103,24);
  borderRing.rotateX(-Math.PI/2);
  const guideBorders=guideMarks.map((_,i)=>{
    const border=floorMark(i===guideMarks.length-1?borderRing:discShape,0x122b40,0,0);
    if(i<aimDots.length)border.scale.set(1.46,1,1.46);
    border.position.y=.019;
    return border;
  });
  const arrowOutline=new THREE.Shape();
  arrowOutline.moveTo(-.13,-.066);
  arrowOutline.lineTo(.115,0);
  arrowOutline.lineTo(-.13,.066);
  arrowOutline.lineTo(-.065,0);
  arrowOutline.closePath();
  const flatArrow=new THREE.ShapeGeometry(arrowOutline);
  flatArrow.rotateX(-Math.PI/2);
  const driftArrows=Array.from({length:8},()=>floorMark(flatArrow,0xe9faff,0,0));
  const driftShape=new THREE.PlaneGeometry(2.25,6);
  driftShape.rotateX(-Math.PI/2);
  const driftArea=new THREE.Mesh(driftShape,new THREE.MeshBasicMaterial({
    color:0x8bedff,transparent:true,opacity:.2,depthWrite:false,
  }));
  driftArea.position.set(0,.01,-8);
  scene.add(driftArea);
  const gravityRings=[.35,.24,.13].map(radius=>{
    const shape=new THREE.RingGeometry(radius-.025,radius,24);
    shape.rotateX(-Math.PI/2);
    return floorMark(shape,0xe6acff,0,-8);
  });
  const sideLights=[];
  for(const side of [-1,1]){
    const light=new THREE.PointLight(side===1?0x8fe3ce:0xffbd8d,.27,11);
    sideLights.push(light);
    light.position.set(side*2.25,2,-14.5);scene.add(light);
    box(scene,0x2e3b44,side*2.26,.13,1.2,.72,.66,2.4);
    box(scene,0x896547,side*2.26,.47,1.2,.75,.1,2.44);
  }

  const shadowMap=makeTexture(64,64,c=>{
    const shade=c.createRadialGradient(32,32,1,32,32,31);
    shade.addColorStop(0,"#0a0a10b0");shade.addColorStop(1,"#20150d00");
    c.fillStyle=shade;c.fillRect(0,0,64,64);
  });
  const shadowMat=new THREE.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false});
  const shadowGeo=new THREE.PlaneGeometry(1,1);
  shadowGeo.rotateX(-Math.PI/2);
  function makeShadow(){
    const shadow=new THREE.Mesh(shadowGeo,shadowMat);
    shadow.position.y=.016;shadow.userData.floor=true;scene.add(shadow);
    return shadow;
  }

  const pinModels=new Map();
  const shellMaterials=new Map();
  const pinBlacklightColor=tone(0xc4d7ff),pinBlacklightEmissive=tone(0x6fa8ff);
  const pinspec={
    blip:[0x68d792,1,.91,1],runner:[0xe6be50,2,.65,.91],goo:[0xba88df,2,.90,1.08],
    jelly:[0x75bddf,2,.85,1.04],chonk:[0xef9156,3,1.16,1.07],mother:[0xe77a9b,7,1.13,1.23],
  };
  function pinModel(id){
    const [color,eyes,width,high]=pinspec[id]||pinspec.blip;
    const group=new THREE.Group();scene.add(group);
    const body=new THREE.Group();group.add(body);
    body.scale.y=1.13;
    const belly=oval(body,color,0,.235*high,0,.157*width,.227*high,.145*width);
    if(!shellMaterials.has(id))shellMaterials.set(id,new THREE.MeshPhysicalMaterial({color:tone(color),roughness:.42,clearcoat:.75,clearcoatRoughness:.16,envMapIntensity:.85,emissive:tone(color),emissiveIntensity:.10}));
    belly.material=shellMaterials.get(id);
    const aura=new THREE.Sprite(new THREE.SpriteMaterial({map:ballGlowMap,color,transparent:true,opacity:.16,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));
    aura.position.set(0,.25,0);aura.scale.set(.48,.62,1);aura.visible=false;group.add(aura);
    const eye=(x,y,z,size)=>{
      // Unlit facial details stay readable as the ceiling lights fade during the close-up.
      oval(body,0xfff5de,x,y,z,size,size,size*.64,true);
      oval(body,0x405b88,x+.005,y,z+size*.49,size*.57,size*.58,size*.31,true);
      oval(body,0xf2fffa,x-.013,y+.015,z+size*.72,size*.2,size*.22,size*.1,true);
    };
    if(id==="runner"||id==="blip"){
      for(const side of [-1,1]){
        piece(body,capsule,color,side*.074,.445*high,0,.015,.15,.015).rotation.z=side*-.23;
        if(id==="runner")eye(side*.093,.53*high,.033,.042);
        else oval(body,0xf6dd87,side*.093,.523*high,0,.025,.025,.025,true);
      }
    }
    if(id==="blip")for(const side of [-1,1]){
      const stem=piece(body,capsule,color,side*.052,.485,0,.011,.115,.011);stem.rotation.z=side*-.18;
      oval(body,0xfff0a4,side*.073,.548,0,.026,.029,.026,true);
    }
    if(id!=="runner"){
      if(id==="mother"){
        // Match Mother Blob's seven-eye layout from Alien Defense Stage 1.
        const layout=[[0,.35,.24],[-.5,.2,.16],[.5,.2,.16],[-.3,.7,.12],[.3,.7,.12],[-.62,-.22,.1],[.62,-.22,.1]];
        for(const [x,y,r] of layout)eye(x*.2,.265+y*.3,.143-Math.abs(x*.2)*.12,r*.22);
      }else for(let i=0;i<eyes;i++){
        const x=(i-(eyes-1)/2)*(eyes>3?.053:.075);
        eye(x,.284*high+(eyes>3?Math.cos(i*2)*.041:0),.136*width-Math.abs(x)*.26,eyes===1?.071:.037);
      }
    }
    oval(body,0x80516f,0,.192*high,.139*width,.041,.019,.018,true);
    // A tiny lower lip and cheek freckles give the cast readable expressions at rack distance.
    oval(body,id==="mother"?0x982f53:0xf3a2ad,0,.174*high,.155*width,.016,.007,.006,true);
    if(id==="goo"||id==="jelly"||id==="chonk")for(const side of [-1,1]){
      oval(body,id==="goo"?0xffd0ee:id==="jelly"?0xc0f4ff:0xffc18e,side*.087*width,.205*high,.109*width,.014,.009,.006,true);
    }
    if(id==="jelly"){
      for(let i=-2;i<=2;i++)oval(body,0x65aace,i*.048,.068,.022,.022,.102,.027).rotation.z=i*.15;
    }else{
      for(const side of [-1,1]) oval(body,color,side*.086*width,.034,.036,.067*width,.035,.078);
    }
    group.traverse(part=>{part.layers.enable(1);if(part.isMesh&&!part.material.isMeshBasicMaterial)part.castShadow=true;});
    return {group,body,shadow:makeShadow(),aura,fell:null};
  }

  const ballMat=new THREE.MeshPhysicalMaterial({color:0x487d72,roughness:.36,metalness:.12,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:1.15});
  const rollingBall=new THREE.Mesh(new THREE.SphereGeometry(1,56,40),ballMat);
  rollingBall.castShadow=true;rollingBall.layers.enable(1);rollingBall.rotation.order="YXZ";
  rollingBall.scale.setScalar(.185);scene.add(rollingBall);
  const ballShade=makeShadow();
  // The moving light makes the polished ball feel part of the lane, including its reflection.
  ballMat.emissive=new THREE.Color(0x487d72);ballMat.emissiveIntensity=.18;
  const ballLight=new THREE.PointLight(0x87ffd5,.85,3.2,1.7);
  ballLight.layers.enable(1);scene.add(ballLight);
  // A radial sprite fades to nothing at its edges, unlike a solid halo sphere which reads as an orb.
  const ballGlowMap=makeTexture(128,128,c=>{
    const glow=c.createRadialGradient(64,64,0,64,64,64);
    glow.addColorStop(0,"#ffffff");glow.addColorStop(.28,"#ffffffb0");glow.addColorStop(.62,"#ffffff30");glow.addColorStop(1,"#ffffff00");
    c.fillStyle=glow;c.fillRect(0,0,128,128);
  });
  const ballHalo=new THREE.Sprite(new THREE.SpriteMaterial({
    map:ballGlowMap,color:0x87ffd5,transparent:true,opacity:.075,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,
  }));
  ballHalo.scale.set(.78,.78,1);
  ballHalo.visible=false;scene.add(ballHalo);
  // A short, soft trail makes the shot direction readable against every lane surface.
  const trailGeo=new THREE.SphereGeometry(.055,8,6), trailSparks=[], trailPoints=[];
  for(let i=0;i<9;i++){
    const material=new THREE.MeshBasicMaterial({color:0x9ae8fa,transparent:true,opacity:.3*(1-i/10)});
    const spark=new THREE.Mesh(trailGeo,material);spark.visible=false;scene.add(spark);trailSparks.push(spark);
  }
  let lastTrailPoint=null;
  const ballMap=makeTexture(512,256,c=>{ // swirled resin with three finger holes
    const image=c.createImageData(512,256);
    for(let y=0;y<256;y++)for(let x=0;x<512;x++){
      const t=x/512*Math.PI*2,v=y/256*Math.PI,px=Math.sin(v)*Math.cos(t),py=Math.cos(v),pz=Math.sin(v)*Math.sin(t);
      const warp=Math.sin(px*3.1+1.7*Math.sin(pz*2.7+py*2))+Math.sin(py*4.3+1.5*Math.sin(px*3.6-pz*2));
      const vein=Math.pow(.5+.5*Math.sin(warp*3.2+pz*2.5),2.2),fleck=(Math.sin(x*12.9+y*78.2)*43758.5%1+1)%1>.992?70:0;
      const index=(y*512+x)*4,value=Math.min(255,92+vein*150+fleck);
      image.data[index]=image.data[index+1]=image.data[index+2]=value;image.data[index+3]=255;
    }
    c.putImageData(image,0,0);
    for(const [x,y,size] of [[236,112,8],[262,113,8],[249,142,9.5]]){
      const hole=c.createRadialGradient(x,y,size*.55,x,y,size);hole.addColorStop(0,"#05060a");hole.addColorStop(.85,"#0b0d14");hole.addColorStop(1,"#0b0d1400");
      c.fillStyle=hole;c.beginPath();c.arc(x,y,size,0,Math.PI*2);c.fill();
    }
  });
  ballMat.map=ballMap;ballMat.needsUpdate=true;

  const obstacles=[];
  const crystalGeo=new THREE.OctahedronGeometry(1);
  for(let index=0;index<2;index++){
    const crystal=new THREE.Group();scene.add(crystal);
    for(let j=-1;j<=1;j++)piece(crystal,crystalGeo,0xf0a578,j*.083,.19-Math.abs(j)*.055,0,.098,.28-Math.abs(j)*.09,.12).rotation.z=j*.37;
    const saucer=new THREE.Group();scene.add(saucer);
    oval(saucer,0x59bebd,0,.19,0,.23,.072,.21);
    oval(saucer,0xbacacc,0,.244,0,.102,.073,.10);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;
      oval(saucer,0xffd281,Math.cos(a)*.19,.195,Math.sin(a)*.17,.021,.015,.021,true);
    }
    obstacles.push({crystal,saucer});
  }

  for(const {crystal,saucer} of obstacles)for(const group of [crystal,saucer])group.traverse(part=>{if(part.isMesh)part.castShadow=true;});
  // sparks thrown up where the pins get hit
  const SPARKS=90,sparkAt=new Float32Array(SPARKS*3),sparkMove=Array.from({length:SPARKS},()=>({x:0,y:0,z:0,life:0}));
  sparkAt.fill(-99);
  const sparkGeo=new THREE.BufferGeometry();sparkGeo.setAttribute("position",new THREE.BufferAttribute(sparkAt,3));
  const sparkMat=new THREE.PointsMaterial({color:0xffe2a8,size:.045,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false});
  const sparkCloud=new THREE.Points(sparkGeo,sparkMat);sparkCloud.frustumCulled=false;scene.add(sparkCloud);
  let nextSpark=0;
  function burst(x,y,z,count,power){
    for(let i=0;i<count;i++){
      const n=nextSpark=(nextSpark+1)%SPARKS,a=Math.random()*Math.PI*2,out=(.4+Math.random())*power;
      sparkAt.set([x,y,z],n*3);
      Object.assign(sparkMove[n],{x:Math.cos(a)*out,y:1.1+Math.random()*1.9,z:Math.sin(a)*out-.5,life:.45+Math.random()*.4});
    }
  }
  function moveSparks(dt){
    for(let n=0;n<SPARKS;n++){
      const m=sparkMove[n];if(m.life<=0)continue;
      m.life-=dt;m.y-=6.5*dt;
      if(m.life<=0){sparkAt[n*3+1]=-99;continue;}
      sparkAt[n*3]+=m.x*dt;sparkAt[n*3+2]+=m.z*dt;
      sparkAt[n*3+1]+=m.y*dt;if(sparkAt[n*3+1]<.03){sparkAt[n*3+1]=.03;m.y*=-.4;}
    }
    sparkGeo.attributes.position.needsUpdate=true;
  }
  const isFloor=object=>{for(let o=object;o;o=o.parent)if(o.userData.floor)return true;return false;};
  scene.traverse(object=>{if(!isFloor(object)&&!guideMarks.includes(object)&&!guideBorders.includes(object))object.layers.enable(1);});
  // Slow phones: drop the reflection first, then sharpness, then real shadows.
  let slowest=0,lastFrame=null,frameSum=0,frameCount=0,wantedRatio=1,viewSize=[1,1];
  function watchSpeed(){
    const now=performance.now(),gap=lastFrame===null?0:now-lastFrame;lastFrame=now;
    if(gap<=0||gap>250||document.hidden)return;
    frameSum+=gap;if(++frameCount<75)return;
    const average=frameSum/frameCount;frameSum=frameCount=0;
    if(average<25||slowest>2)return;
    slowest++;
    if(slowest===1){mirrorOn=false;mirrorUniforms.mirrorMix.value=0;}
    else if(slowest===2){renderer.setPixelRatio(Math.min(1.25,wantedRatio));renderer.setSize(...viewSize);}
    else key.castShadow=false;
  }
  const tipAxis=new THREE.Vector3(),tipTurn=new THREE.Quaternion(),yawTurn=new THREE.Quaternion(),upAxis=new THREE.Vector3(0,1,0);
  // A hit alien tips the way it was shoved, hops, and flips right over if it was hit hard.
  function topple(pin,model,time){
    if(!model.fell){
      const speed=Math.hypot(pin.vx,pin.vy);
      let dx=pin.vx,dz=-pin.vy;if(speed<.05){dx=pin.homeX<0?-1:1;dz=-.6;}
      const flat=Math.hypot(dx,dz)||1;
      model.fell={at:time,x:dx/flat,z:dz/flat,high:Math.min(.62,.10+speed*.085),flip:speed>5.2?1:0,long:speed>5.2?.62:.42};
      burst(pin.x,.28,-pin.y,Math.min(9,3+Math.round(speed)),.7+speed*.1);
      shake=Math.min(1,shake+.16);
    }
    const f=model.fell,t=(time-f.at)/f.long,k=Math.min(1,t),hop=k<1?4*k*(1-k)*f.high:0;
    const again=t>1&&t<1.5?4*(t-1)*2*(1-(t-1)*2)*f.high*.18:0; // one small bounce
    const angle=(k*k*(3-2*k))*(1.5+f.flip*Math.PI*2);
    tipAxis.set(f.z,0,-f.x);tipTurn.setFromAxisAngle(tipAxis,angle);yawTurn.setFromAxisAngle(upAxis,pin.angle*.55);
    model.group.quaternion.copy(yawTurn).multiply(tipTurn);
    model.group.position.set(pin.x,hop+again+.13*Math.min(1,k*1.4),-pin.y);
    return hop+again;
  }
  let pinCameraClose=0;
  function moveCamera(ball,live,time){
    const dt=viewTime===null||time<viewTime?0:Math.min(.1,time-viewTime);viewTime=time;
    let k=0;
    if(live&&!calmMotion.matches){k=ball?Math.min(1,Math.max(0,(ball.y-1.6)/11.2)):1;k=k*k*(3-2*k);}
    const follow=1-Math.exp(-dt*(live?7:4.2));
    for(const axis in AIM_VIEW)view[axis]+=(AIM_VIEW[axis]+(PIN_VIEW[axis]-AIM_VIEW[axis])*k-view[axis])*follow;
    // Fade most of the blue-blacklight treatment as the camera reaches the rack.
    const cameraClose=Math.max(0,Math.min(1,(camera.position.z-3.65)/(-7.9-3.65)));
    pinCameraClose+=(cameraClose-pinCameraClose)*(1-Math.exp(-dt*5));
    shake*=Math.exp(-dt*6);
    const jolt=calmMotion.matches?0:shake*.022;
    camera.position.set(Math.sin(time*71)*jolt,view.y+Math.sin(time*93)*jolt,view.z);
    camera.lookAt(0,view.lookY,view.lookZ);camera.updateMatrixWorld();
    return dt;
  }

  const clip=new THREE.Vector3();
  function project(x,y,width,height){
    clip.set(x,0,-y).project(camera);
    return {x:(clip.x+1)*width*.5,y:(1-clip.y)*height*.5,scale:3.7/(y+3.7)};
  }
  function resize(w,h,ratio){
    wantedRatio=ratio;viewSize=[w,h];
    renderer.setPixelRatio(slowest>1?Math.min(1.25,ratio):ratio);
    renderer.setSize(w,h);
    mirror.setSize(Math.max(64,Math.round(w*.75)),Math.max(64,Math.round(h*.75)));
    camera.aspect=w/h;
    const half=Math.tan(21*Math.PI/180)*Math.max(1,.72/camera.aspect); // 42 degrees tall, more on narrow screens
    camera.fov=Math.atan(half)*360/Math.PI;camera.updateProjectionMatrix();
  }
  // Glow Bowl keeps the full, open five-lane alley. The only walls are at the far outer edges,
  // so the neighboring lanes remain visible just like a real bowling alley.
  const glowRoom=new THREE.Group();scene.add(glowRoom);
  const glowFixtures=[],glowTubes=[],glowWallNeon=[];
  const glowNeonMaterial=(color,opacity=1)=>{
    const mat=new THREE.MeshBasicMaterial({color,transparent:opacity<1,opacity,blending:opacity<1?THREE.AdditiveBlending:THREE.NormalBlending,depthWrite:opacity===1,toneMapped:false});
    return mat;
  };
  const glowTube=(parent,color,x,y,z,w,h,d,neon=color)=>{
    const tube=new THREE.Mesh(unit,glowNeonMaterial(color));tube.position.set(x,y,z);tube.scale.set(w,h,d);tube.userData.neon=neon;parent.add(tube);glowTubes.push(tube);return tube;
  };
  box(glowRoom,0x080b18,0,4.7,-8,17,.22,23);
  for(const side of [-1,1]){
    box(glowRoom,0x090d1d,side*7.9,1.94,-8,.21,4.12,23);
    for(const [y,color] of [[1.14,0x9d5cff],[2.85,0x42a8ff],[3.55,0xb56cff]]){
      const strip=glowTube(glowRoom,color,side*7.77,y,-7.8,.035,.045,20.6);
      const aura=new THREE.Mesh(unit,glowNeonMaterial(color,.13));aura.position.set(side*7.72,y,-7.8);aura.scale.set(.025,.3,20.6);aura.userData.neon=color;glowRoom.add(aura);glowWallNeon.push(aura);
    }
  }
  // A ceiling grid of suspended UV lamps, with bright downlight cones and broad spotlights.
  // Repeating the fixtures down the alley keeps the whole room reading as a glow bowling hall,
  // rather than leaving a few continuous glowing strips overhead.
  const glowLampHalos=[];
  const lampGlowMap=makeTexture(128,128,c=>{
    const glow=c.createRadialGradient(64,64,0,64,64,64);
    glow.addColorStop(0,"#ffffff");glow.addColorStop(.25,"#dce8ffcc");glow.addColorStop(.58,"#7695ff45");glow.addColorStop(1,"#7695ff00");
    c.fillStyle=glow;c.fillRect(0,0,128,128);
  });
  for(const x of [-6.04,-3.02,0,3.02,6.04]){
    // Dark rails make the repeated light housings visible against the near-black ceiling.
    box(glowRoom,0x11162b,x,4.31,-8,.56,.12,21.2);
    for(const z of [-16.8,-11.8,-6.8,-1.8,3.2]){
      box(glowRoom,0x050711,x,4.2,z,.72,.18,.82);
      box(glowRoom,0x26324d,x,4.105,z,.58,.045,.68);
      glowTube(glowRoom,0xb9cbff,x,4.072,z,.44,.045,.52,0x91aaff);
      const halo=new THREE.Mesh(new THREE.PlaneGeometry(1.65,1.65),new THREE.MeshBasicMaterial({map:lampGlowMap,color:0x91aaff,transparent:true,opacity:.48,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));
      halo.rotation.x=-Math.PI/2;halo.position.set(x,4.045,z);glowRoom.add(halo);glowLampHalos.push(halo);
      // One broad source lights the whole alley; the emissive ceiling grid supplies the visible detail.
      // Every additional real light is evaluated by each lit material in every scene pass.
      if(z===-6.8&&x===0){
        const light=new THREE.SpotLight(0x82a2ff,3.2,32,1.18,.72,1.1);
        light.position.set(x,4.02,z);light.target.position.set(x,0,z-5);light.layers.enable(1);
        glowRoom.add(light,light.target);glowFixtures.push(light);
      }
      // A soft additive cone makes each lamp's downward light visible in the dark air.
      const cone=new THREE.Mesh(new THREE.ConeGeometry(1.35,3.65,24,1,true),new THREE.MeshBasicMaterial({color:0x668cff,transparent:true,opacity:.035,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));
      cone.position.set(x,2.16,z-.55);glowRoom.add(cone);
    }
  }
  // Every lane gets a pair of neon gutter edges and a deep-black outer surround.
  for(let laneIndex=-2;laneIndex<=2;laneIndex++){
    const laneX=laneIndex*3.02;
    for(const side of [-1,1]){
      box(glowRoom,0x01030a,laneX+side*1.53,-.005,-7.47,.16,.3,20.9);
      const outerColor=side<0?0x42e8ff:0xb56cff;
      const innerColor=side<0?0xb56cff:0x42e8ff;
      glowTube(glowRoom,outerColor,laneX+side*1.445,.105,-7.47,.038,.038,20.55,outerColor);
      glowTube(glowRoom,innerColor,laneX+side*1.135,.055,-7.47,.026,.026,20.55,innerColor);
      for(const [color,x,y,w] of [[outerColor,laneX+side*1.445,.105,.15],[innerColor,laneX+side*1.135,.055,.1]]){
        const aura=new THREE.Mesh(unit,glowNeonMaterial(color,.18));
        aura.position.set(x,y,-7.47);aura.scale.set(w,.12,20.55);aura.userData.neon=color;
        glowRoom.add(aura);glowWallNeon.push(aura);
      }
    }
  }
  // Exposed ceiling beams and distant wall neon preserve the bowling-alley architecture.
  for(let i=0;i<6;i++)box(glowRoom,0x171b2c,0,4.42,-17.5+i*3.8,17,.18,.28);
  for(const [x,y,color] of [[-5.14,2.7,0xb56cff],[5.14,2.7,0x42a8ff]]){
    glowTube(glowRoom,color,x,y,-18.72,.055,2.25,.055);
  }
  glowTube(glowRoom,0xb56cff,0,4.02,-18.72,15.2,.055,.055);
  // Keep the open neon room in the main and pin-camera views, but not in the lane-reflection pass.
  // The mirror still renders the lanes, aliens, ball, and colored light that its shader needs.
  glowRoom.traverse(part=>part.layers.disable(1));
  glowRoom.visible=false;

  const cosmicGlow=new THREE.Group();scene.add(cosmicGlow);
  const cosmicNeon=[];
  // Emissive tubes with no expensive bloom pass: bright cores sit inside soft, additive halos.
  const neonTube=(color,x,y,z,length,vertical=false)=>{
    const group=new THREE.Group(),geo=vertical?new THREE.BoxGeometry(.035,length,.035):new THREE.BoxGeometry(.035,.035,length);
    const core=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color, toneMapped:false}));
    const halo=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color,transparent:true,opacity:.2,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));
    core.add(halo);halo.scale.set(5,5,1.01);group.add(core);group.position.set(x,y,z);cosmicGlow.add(group);
    cosmicNeon.push({core,halo,color});return group;
  };
  for(const side of [-1,1]){
    neonTube(0x62f5ff,side*1.18,.145,-7.5,19.7);
    neonTube(0xff72d0,side*.91,.024,-7.5,19.7);
    for(let i=0;i<6;i++)neonTube(i%2?0x9c7bff:0x62f5ff,side*2.05,4.08,-1.8-i*3.05,1.65,true);
  }
  neonTube(0xff72d0,0,.08,-17.65,2.12).rotation.y=Math.PI/2;
  const cosmicLights=[0x72f7ff,0xff72d0,0x9c7bff].map((color,i)=>{
    const light=new THREE.PointLight(color,0,7,1.6);light.position.set(i===1?1.8:-1.8,2.3,-3-i*5.5);cosmicGlow.add(light);return light;
  });
  const cosmicMarks=[];
  for(let i=0;i<24;i++){
    const star=new THREE.Mesh(new THREE.OctahedronGeometry(.025),new THREE.MeshBasicMaterial({color:i%3?0x72f7ff:0xe6a4ff}));
    star.position.set((i%2?-.42:.42)+(i%4)*.12,.018,-1.2-i*.67);
    star.rotation.y=i*.7;star.scale.set(1,.12,1);cosmicGlow.add(star);cosmicMarks.push(star);
  }
  // Layer 1 is the mirrored lane view, so the neon and its colored light reflect too.
  cosmicGlow.traverse(part=>part.layers.enable(1));
  function draw({pins,ball,position,aim,live,reaction,shotResult,time,kind,events,world,guide,drift,gravityX,dialogue,frameNumber,scoreNow,shot,streak}){
    if(contextLost)throw new Error("WebGL context lost");
    watchSpeed();
    const dt=moveCamera(ball,live,time);
    for(const [pin,model] of pinModels)if(!pins.includes(pin)){
      scene.remove(model.group,model.shadow);pinModels.delete(pin);
    }
    const pinLightFade=1-pinCameraClose*.55;
    for(const pin of pins){
      if(!pinModels.has(pin))pinModels.set(pin,pinModel(pin.id));
      const model=pinModels.get(pin),{group,shadow,aura}=model;
      aura.visible=glowLane;
      if(glowLane){
        aura.material.color.setHex(0x4d8fff);aura.material.opacity=.24*pinLightFade;
        aura.scale.set(.68,.86,1);
      }
      let lift=0;
      if(pin.down)lift=topple(pin,model,time);
      else{
        model.fell=null;
        lift=Math.abs(Math.sin((time+pin.seed)*(pin.walk?12:3)))*(pin.walk?.045:pin.act==="hop"?.13:.016);
        const lean=Math.min(.42,Math.hypot(pin.vx,pin.vy)*.12); // shoved but still up: it rocks
        group.position.set(pin.x,lift,-pin.y);
        group.rotation.set(Math.sin(time*19+pin.seed)*lean,pin.angle*.26,Math.sin(time*4+pin.seed)*.055+Math.sin(time*23+pin.seed)*lean);
        const squash=1.13+Math.sin(time*3+pin.seed)*.012; // breathing
        model.body.scale.set(1,squash,1);
      }
      const spread=1+lift*.9;
      shadow.position.set(pin.x,.017,-pin.y);
      shadow.scale.set(.46*spread,1,(pin.down?.5:.36)*spread);
    }
    moveSparks(dt);sparkMat.color.set(world.trim);
    const active=ball|| (aim ? {x:position,y:.52,spin:0,gutter:false} : null);
    rollingBall.visible=ballShade.visible=Boolean(active);
    ballHalo.visible=Boolean(active)&&(glowLane||cosmicLane);
    if(active){
      rollingBall.position.set(active.x,active.gutter?.06:.185,-active.y);
      rollingBall.rotation.set(-active.spin,ball?-Math.atan2(ball.vx,ball.vy):0,.34);
      ballShade.position.set(active.x,active.gutter?-.11:.018,-active.y);
      ballShade.scale.set(.5,1,.46);
      ballLight.position.set(active.x,.24,-active.y);ballLight.visible=true;
      ballHalo.position.copy(rollingBall.position);
    }else ballLight.visible=false;
    applyTheme(world,kind==="cosmic",kind==="glow");
    for(const [id,mat] of shellMaterials){
      if(mat.userData.baseColor===undefined){
        mat.userData.baseColor=mat.color.clone();
        mat.userData.baseEmissive=mat.emissive.getHex();
      }
      // The blacklight wash recedes as the camera arrives, revealing each alien's natural color.
      if(glowLane){
        mat.color.copy(mat.userData.baseColor).lerp(pinBlacklightColor,.38*pinLightFade);
        mat.emissive.setHex(mat.userData.baseEmissive).lerp(pinBlacklightEmissive,.48*pinLightFade);
        // Blacklight should make the pins glow, not turn their shaded bodies black.
        mat.emissiveIntensity=.28+.32*pinLightFade;
        mat.envMapIntensity=.22+.18*pinLightFade;
      }else{
        mat.color.copy(mat.userData.baseColor);
        mat.emissive.setHex(mat.userData.baseEmissive);
        mat.emissiveIntensity=cosmicLane?.22:.10;
        mat.envMapIntensity=.85;
      }
    }
    for(const light of glowFixtures)light.intensity=3.2*pinLightFade;
    deckSpot.color.setHex(glowLane?0x668cff:0xfff0d8);
    deckSpot.intensity=(glowLane?1.05:1.7)*(glowLane?pinLightFade:1);
    if(glowLane)ballMat.emissive.copy(ballMat.color).multiplyScalar(.55);
    ballMat.emissiveIntensity=glowLane?.7:cosmicLane?.3:.16;
    ballHalo.material.opacity=glowLane?.14:cosmicLane?.12:0;
    ballLight.intensity=glowLane?1.05:cosmicLane?.85:.85;
    cosmicGlow.visible=kind==="cosmic";
    glowLight.visible=glowLane;
    for(const [i,star] of cosmicMarks.entries())star.rotation.y=time*.7+i;
    cosmicNeon.forEach(({core,halo,color},i)=>{
      const pulse=.82+.18*Math.sin(time*2.4+i*.7);halo.material.opacity=.16*pulse;halo.scale.set(5+pulse,5+pulse,1.01);
      core.material.color.setHex(color).multiplyScalar(1.15*pulse);
    });
    cosmicLights.forEach((light,i)=>light.intensity=kind==="cosmic"?.7+.12*Math.sin(time*2+i):0);
    if(ball&&!ball.gutter){
      if(!lastTrailPoint||Math.hypot(ball.x-lastTrailPoint.x,ball.y-lastTrailPoint.y)>.12){
        trailPoints.unshift({x:ball.x,y:ball.y});trailPoints.length=Math.min(trailPoints.length,9);lastTrailPoint=trailPoints[0];
      }
    }else{trailPoints.length=0;lastTrailPoint=null;}
    for(let i=0;i<trailPoints.length;i++){
      const spark=trailSparks[i];spark.visible=true;spark.position.set(trailPoints[i].x,.052,-trailPoints[i].y);
      spark.material.color.set(world.trim);spark.material.opacity=i<3?0:.22*(1-i/9);
      const size=1.3-i*.09;spark.position.y=.02;spark.scale.set(size,.08,size);
    }
    for(let i=trailPoints.length;i<9;i++)trailSparks[i].visible=false;
    updatePinMonitors(pins,frameNumber,scoreNow,shot,world);
    const rails=kind==="rails";
    for(let i=0;i<rimLights.length;i++){
      if(!glowLane)rimLights[i].material.color.set(kind==="cosmic"?0x72f7ff:world.trim).convertSRGBToLinear();
      rimLights[i].position.x=(i===0?-1:1)*(rails?1.13:1.45);
      rimLights[i].scale.y=rails?.26:.016;
      rimLights[i].position.y=rails?.13:.071;
    }
    for(const [i,model] of obstacles.entries()){
      const event=events[i];
      model.crystal.visible=Boolean(event&&kind==="crystal");
      model.saucer.visible=Boolean(event&&kind==="saucer");
      if(event){
        model.crystal.position.set(event.x,0,-event.y);
        model.saucer.position.set(event.x,Math.sin(time*6)*.035,-event.y);
        model.saucer.rotation.y=time*1.4;
      }
    }
    const onIce=world.name==="Oort Gate";
    for(const [i,dot] of guideMarks.entries()){
      const point=guide[i];
      const border=guideBorders[i];
      dot.visible=Boolean(point);
      border.visible=dot.visible;
      if(point){
        dot.position.x=point.x;
        dot.position.z=-point.y;
        border.position.x=dot.position.x;
        border.position.z=dot.position.z;
        dot.material=material(point.hook?0xffd196:onIce?0xe1fff5:0xeaffab,true);
      }
    }
    driftArea.visible=Boolean(drift)||kind==="gravity";
    driftArea.material.color.setHex(kind==="gravity"?0xb46ee7:kind==="ice"?0x8bedff:0xf6cd92);
    for(const [i,arrow] of driftArrows.entries()){
      arrow.visible=Boolean(drift);
      if(drift){
        arrow.position.x=((time*.65+i*.32)%1.85-.925)*drift;
        arrow.position.z=-(5.5+i*.66);
        arrow.rotation.y=drift<0?Math.PI:0;
        arrow.material=material(onIce?0x18445c:0xe9faff,true);
      }
    }
    for(const mark of gravityRings){
      mark.visible=kind==="gravity";
      mark.position.x=gravityX;
    }
    if(live){
      const comment=reaction?dialogue.find(line=>!line.pin.down)||dialogue[0]:null;
      const closeUp=reaction&&frameReaction(pins,comment?.pin);
      showCaption(reaction?(comment?.name||""):"",reaction?(comment?.text||shotResult):"");
      if(lastFeed===-Infinity||time<lastFeed||time-lastFeed>=1/30){
        const hidden=[];
        screenGroup.visible=false;
        if(closeUp){
          if(rollingBall.visible)hidden.push(rollingBall,ballShade,ballHalo,ballLight,...trailSparks);
          // Fallen pins stay in the lane view. The TV frames the aliens still in play.
          for(const [pin,model] of pinModels)if(pin.down)hidden.push(model.group,model.shadow);
          for(const object of hidden)object.visible=false;
        }
        renderer.setRenderTarget(pinFeed);
        renderer.render(scene,closeUp?reactionCamera:pinCamera);
        renderer.setRenderTarget(null);
        for(const object of hidden)object.visible=true;
        screenGroup.visible=true;
        lastFeed=time;
      }
    }else{
      lastFeed=-Infinity;
      showCaption("","");
    }
    const screenMap=streak?(drawStreakCard(streak,time),streakTexture):live?pinFeed.texture:signArt;
    if(screenMaterial.map!==screenMap){screenMaterial.map=screenMap;screenMaterial.needsUpdate=true;}
    if(mirrorOn)drawMirror();
    renderer.render(scene,camera);
  }
  function setBall(color){
    ballMat.color.set(color).convertSRGBToLinear().multiplyScalar(1.15);
    ballMat.emissive.set(color).convertSRGBToLinear();
    ballMat.emissiveIntensity=.16;
    ballLight.color.set(color).convertSRGBToLinear();
    ballHalo.material.color.copy(ballLight.color);
    ballLight.intensity=glowLane?1.05:.85;
  }
  return {resize,draw,project,setBall};
}
