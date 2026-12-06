'use strict';
/* TURBO KARTS 3D · hud.js — visual por frame, cámara, HUD y menú */

/* ====== visual por frame ====== */
function vis(dt){
  for(var i=0;i<K.length;i++){
    var k=K[i],sp=cl(k.vf/TUNE.MAXS,0,1);
    k.g.position.set(k.x,k.y,k.z);k.g.rotation.y=k.a;
    var tp=cl(-Math.atan2(k.vy,Math.max(k.vf,8)),-.6,.6);
    k.pit+=(tp-k.pit)*Math.min(1,dt*10);
    k.t.rotation.z=.07*k.st*sp;k.t.rotation.x=k.pit+.05*k.bp;
    k.sh.position.y=.09+k.gy-k.y;
    k.wsp+=k.vf*dt/.6;
    for(var w=0;w<4;w++)k.wh[w].rotation.x=k.wsp;
    k.fw[0].rotation.y=k.fw[1].rotation.y=-k.st*.4;
    var on=k.bp>.15;
    if(on!==k.brOn){k.brOn=on;k.blm.color.setHex(on?0xff2a2a:0x551111);}
    k.fl.visible=k.bo>0;
    if(k.bo>0)k.fl.scale.z=.8+Math.random()*.5;
  }
  var tn=performance.now()*.001;
  themeUpd(dt,tn);
  updMina(dt,tn);
}
function updCam(dt){
  var P=pl,sp=cl(P.vf/TUNE.MAXS,0,1);
  camA+=wa(P.a-camA)*Math.min(1,dt*5);
  camY+=(P.y-camY)*Math.min(1,dt*(P.air?2.2:7));
  tb+=((P.bo>0?1:0)-tb)*Math.min(1,dt*6);
  var d=11+3*sp,h=5.2-.7*sp+camY,sa=Math.sin(camA),ca=Math.cos(camA);
  var sh=((sp>.85||P.bo>0)?.12:0)+((P.off||P.rum)?.18:0)+(P.hit>0?.5*P.hit/.3:0);
  cam.position.set(P.x-sa*d+(Math.random()-.5)*sh,h+(Math.random()-.5)*sh,P.z-ca*d+(Math.random()-.5)*sh);
  cam.lookAt(P.x+sa*7,camY+(P.y-camY)*.5+1.8,P.z+ca*7);
  cam.rotateZ(P.st*.03*sp);
  var fov=62+TUNE.FOV_MAX*Math.pow(sp,1.4)+8*tb;
  if(Math.abs(fov-cam.fov)>.05){cam.fov=fov;cam.updateProjectionMatrix();}
  envUpd(dt,P);
  themeCam(dt,P);
}

/* ====== HUD ====== */
var hc={pos:'',lap:'',tim:'',kmh:'',msg:'',bw:'',bc:''},msgT=0;
var bOn={l:0,r:0,a:0,b:0};
function showMsg(t,s){$('msg').textContent=t;hc.msg=t;msgT=s;}
function setT(id,v){if(hc[id]!==v){hc[id]=v;$(id).textContent=v;}}
function hud(dt){
  var P=pl;
  setT('pos',rankOf(P)+'/'+K.length);
  setT('lap','Vuelta '+Math.min(P.lap,LAPS)+'/'+LAPS);
  setT('tim',fmt(P.fin?P.fin:Math.max(0,tRace)));
  setT('kmh',Math.max(0,Math.round(P.vf*TUNE.KMH))+' km/h');
  if(state==='count'){var n=Math.ceil(cd);setT('msg',String(n));msgT=0;}
  else if(msgT>0){msgT-=dt;if(msgT<=0){$('msg').textContent='';hc.msg='';}}
  var bw=Math.round(cl(P.vf/(TUNE.MAXS*1.3),0,1)*100)+'%';
  if(hc.bw!==bw){hc.bw=bw;$('barf').style.width=bw;}
  var bc=P.bo>0?'#ff9800':(P.slip>.3?'#e53935':(P.dr>.25?'#4dd0e1':'#42a5f5'));
  if(hc.bc!==bc){hc.bc=bc;$('barf').style.background=bc;}
  var cur={l:KEY.l||TI.l||MI.l?1:0,r:KEY.r||TI.r||MI.r?1:0,a:(KEY.a||TI.a||MI.a||AUTO)?1:0,b:KEY.b||TI.b||MI.b?1:0};
  for(var k in cur)if(cur[k]!==bOn[k]){bOn[k]=cur[k];$('b'+k).classList.toggle('on',!!cur[k]);}
  padM.color.setScalar(.75+.25*Math.sin(tRace*8+performance.now()*.004));
  mmDraw();
}
function dbgUpd(){
  if(!DBG)return;
  $('dbg').textContent='T'+tcount+' L'+(TI.l|0)+' R'+(TI.r|0)+' A'+(TI.a|0)+' B'+(TI.b|0)+'  '+state;
}

/* ====== menú ====== */
function mkOpts(el,list,txt,pick){
  list.forEach(function(v,i){
    var b=document.createElement('button');b.className='bt bs';b.textContent=txt(v);
    b.onclick=function(){pick(i);};el.appendChild(b);
  });
}
(function(){
  var pg=$('pg');
  PIL.forEach(function(p,i){
    var b=document.createElement('button');b.className='bt';
    b.innerHTML='<i style="background:'+p[2]+'"></i>'+p[0]+'<small>'+CLN[p[1]]+(p[3]?' · Tormenta de Huesos':'')+'</small>';
    b.onclick=function(){selP=i;sv('tk3_pil',i);refresh();};pg.appendChild(b);
  });
  var tkr=$('tkr');
  Object.keys(TRACKS).forEach(function(key){
    var b=document.createElement('button');b.className='bt';b.textContent=TRACKS[key].name;
    b.onclick=function(){if(key===curTrkKey)return;sv('tk3_trk',key);sv('tk3_lapi',LAPOPT.indexOf(TRACKS[key].laps));location.reload();};tkr.appendChild(b);
  });
  var dr=$('dr');
  DIF.forEach(function(d,i){
    var b=document.createElement('button');b.className='bt';b.textContent=d[0];
    b.onclick=function(){difI=i;sv('tk3_dif',i);refresh();};dr.appendChild(b);
  });
  mkOpts($('lp'),LAPOPT,function(v){return String(v)},function(i){lapI=i;LAPS=LAPOPT[i];sv('tk3_lapi',i);refresh();});
  ['rsm','rsp'].forEach(function(id){
    mkOpts($(id),RESL,function(v){return v+'p'},function(i){resI=i;sv('tk3_res',i);resize();refresh();});
  });
  $('tauto').onclick=function(){AUTO=!AUTO;sv('tk3_auto',AUTO?'1':'0');refresh();};
  $('tdbg').onclick=function(){DBG=!DBG;sv('tk3_dbg',DBG?'1':'0');refresh();};
  $('go').onclick=startRace;
  $('pc').onclick=resumeG;
  $('pq').onclick=function(){$('pause').style.display='none';setS('menu');$('menu').style.display='flex';};
  $('ra').onclick=startRace;
  $('rm').onclick=function(){$('res').style.display='none';setS('menu');$('menu').style.display='flex';};
})();
function selIn(el,idx){var c=el.children;for(var i=0;i<c.length;i++)c[i].classList.toggle('sel',i===idx);}
function refresh(){
  selIn($('pg'),selP);selIn($('tkr'),Object.keys(TRACKS).indexOf(curTrkKey));selIn($('dr'),difI);selIn($('lp'),lapI);selIn($('rsm'),resI);selIn($('rsp'),resI);
  var w=document.querySelectorAll('.rw');
  for(var i=0;i<w.length;i++)w[i].style.display=resI>=5?'block':'none';
  $('mtrk').textContent='v'+TK_VER+' · '+CT.name+' · '+LAPS+(LAPS>1?' vueltas':' vuelta');
  $('tauto').textContent='Acelerar solo: '+(AUTO?'SÍ':'NO');
  $('tdbg').textContent='Diagnóstico: '+(DBG?'SÍ':'NO');
  document.body.classList.toggle('auto',AUTO);
  $('dbg').style.display=DBG?'block':'none';
}
refresh();