'use strict';
/* TURBO KARTS 3D · main.js — bucle principal */
var last=0,acc=0;
function loop(t){
  requestAnimationFrame(loop);
  var dt=Math.min(.1,(t-last)/1000||0);last=t;
  if(K.length&&(state==='count'||state==='race'||state==='done')){
    acc+=dt;
    var n=0;
    while(acc>=1/60&&n<6){sim(1/60);acc-=1/60;n++;}
    if(n>=6)acc=0;
  }
  if(K.length&&state!=='menu'){
    if(state!=='pause'){vis(dt);updCam(dt);hud(dt);dbgUpd();}
    renderFrame();
  }
}
requestAnimationFrame(loop);