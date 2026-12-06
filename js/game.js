'use strict';
/* TURBO KARTS 3D · game.js — estado, pausa, creación de karts, carrera y resultados */
var K=[],pl=null,tRace=0,cd=3,doneT=0,camA=0,camY=0,tb=0;
var selP=li('tk3_pil',3,0,PIL.length-1),difI=li('tk3_dif',1,0,2);
function bestKey(){return 'tk3_best'+(curTrkKey==='caldera'?'':curTrkKey)+difI+(LAPS>1?'_'+LAPS:'')}
function setS(s){
  state=s;clearIn();
  document.body.classList.toggle('play',s==='race'||s==='count'||s==='done'||s==='pause');
}
function pauseG(){
  if(state!=='race'&&state!=='count')return;
  prevState=state;setS('pause');$('pause').style.display='flex';
}
function resumeG(){
  if(state!=='pause')return;
  $('pause').style.display='none';setS(prevState);
}

function mkKart(pi,slot,isP){
  var P=PIL[pi],col=parseInt(P[2].slice(1),16),m=P[3]?makeBoneKart(col):makeKart(col);
  var row=slot>>1,side=(slot&1)?5.5:-5.5,i0=N-3-row*2;
  var k={pi:pi,nm:P[0],col:P[2],cls:CLS[P[1]],g:m.g,t:m.t,wh:m.ws,fw:m.fw,blm:m.blm,fl:m.fl,sh:m.sh,isP:isP,
    x:PX[i0]+RX[i0]*side,y:RY[i0],gy:RY[i0],z:PZ[i0]+RZ[i0]*side,a:TA[i0],vx:0,vy:0,vz:0,vf:0,st:0,yr:0,iS:0,iG:false,iB:false,bp:0,bo:0,slip:0,dr:0,
    idx:i0,prog:i0-N,lap:1,gate:0,lastCp:0,started:false,fin:0,lat:0,off:false,rum:false,air:false,hit:0,pit:0,rt:0,wsp:0,
    lane:(Math.random()*2-1)*3.5,sk:.55+.45*Math.random(),stuck:0,brOn:false};
  scene.add(k.g);return k;
}
function startRace(){
  var i;
  LAPS=LAPOPT[lapI];
  for(i=0;i<K.length;i++)scene.remove(K[i].g);
  K.length=0;
  var others=[];for(i=0;i<PIL.length;i++)if(i!==selP)others.push(i);
  for(i=others.length-1;i>0;i--){var j=(Math.random()*(i+1))|0,t=others[i];others[i]=others[j];others[j]=t;}
  var slots=[0,1,2,3,4,5,7],n=0;
  pl=mkKart(selP,6,true);K.push(pl);
  for(i=0;i<NK-1;i++)K.push(mkKart(others[i],slots[n++],false));
  tRace=0;cd=3;doneT=0;camA=pl.a;camY=pl.y;tb=0;tf=0;
  $('res').style.display='none';$('pause').style.display='none';$('menu').style.display='none';
  setS('count');
  vis(0);updCam(.016);
}
function score(k){return k.fin?1e6-k.fin:k.prog}
function rankOf(k){var r=1,s=score(k);for(var i=0;i<K.length;i++)if(K[i]!==k&&score(K[i])>s)r++;return r}
function finish(k){
  k.fin=tRace;
  if(k.isP){state='done';doneT=2.2;clearIn();showMsg('¡META!',2);
    var kk=bestKey(),b=ld(kk,'');if(!b||tRace<parseFloat(b))sv(kk,tRace.toFixed(2));}
}
function showRes(){
  setS('over');
  var o=K.slice().sort(function(a,b){return score(b)-score(a)}),h='',pr=1;
  o.forEach(function(k,i){if(k.isP)pr=i+1;h+='<li'+(k.isP?' class="me"':'')+'><b>'+(i+1)+'</b>'+k.nm+'<span>'+(k.fin?fmt(k.fin):'—')+'</span></li>';});
  $('rl').innerHTML=h;
  $('rt').textContent=pr===1?'¡Ganaste!':'Terminaste '+pr+'º';
  var b=parseFloat(ld(bestKey(),''));
  $('rs').textContent='Tu tiempo: '+fmt(pl.fin)+(isNaN(b)?'':'  ·  Mejor ('+DIF[difI][0]+', '+LAPS+(LAPS>1?' vueltas':' vuelta')+'): '+fmt(b));
  $('res').style.display='flex';
}