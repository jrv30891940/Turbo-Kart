'use strict';
/* TURBO KARTS 3D · input.js — teclado, táctil y ratón */
var KEY={},TI={l:0,r:0,a:0,b:0},MI={l:0,r:0,a:0,b:0};
var AUTO=ld('tk3_auto','0')==='1',DBG=ld('tk3_dbg','0')==='1',tcount=0;
var BT=[['l',$('bl')],['r',$('br')],['a',$('ba')],['b',$('bb')],['m',$('bm')]];
function hit(x,y){
  var best=null,bd=1e9;
  for(var i=0;i<BT.length;i++){
    var r=BT[i][1].getBoundingClientRect();
    if(r.width<1)continue;
    var dx=Math.max(r.left-x,0,x-r.right),dy=Math.max(r.top-y,0,y-r.bottom),d=Math.sqrt(dx*dx+dy*dy);
    if(d<=12&&d<bd){bd=d;best=BT[i][0];}
  }
  return best;
}
var state='menu',prevState='';
function playing(){return state==='race'||state==='count'}
function onT(e){
  if(!playing()){TI.l=TI.r=TI.a=TI.b=0;tcount=0;return;}
  var l=0,r=0,a=0,b=0,ts=e.touches;
  tcount=ts.length;
  for(var i=0;i<ts.length;i++){
    var k=hit(ts[i].clientX,ts[i].clientY);
    if(k==='l')l=1;else if(k==='r')r=1;else if(k==='a')a=1;else if(k==='b')b=1;
  }
  TI.l=l;TI.r=r;TI.a=a;TI.b=b;
  if(e.type==='touchstart'){
    var cs=e.changedTouches;
    for(var j=0;j<cs.length;j++)if(hit(cs[j].clientX,cs[j].clientY)==='m'){pauseG();break;}
  }
  if(e.cancelable)e.preventDefault();
}
['touchstart','touchmove','touchend','touchcancel'].forEach(function(n){window.addEventListener(n,onT,{passive:false})});
addEventListener('pointerdown',function(e){
  if(e.pointerType!=='mouse'||!playing())return;
  var k=hit(e.clientX,e.clientY);
  if(k==='m'){pauseG();return;}
  if(k)MI[k]=1;
});
addEventListener('pointerup',function(e){if(e.pointerType==='mouse'){MI.l=MI.r=MI.a=MI.b=0;}});
var KM={ArrowLeft:'l',a:'l',A:'l',ArrowRight:'r',d:'r',D:'r',ArrowUp:'a',w:'a',W:'a',x:'a',X:'a',ArrowDown:'b',s:'b',S:'b',' ':'b'};
addEventListener('keydown',function(e){
  if(e.key==='Escape'||e.key==='p'||e.key==='P'){if(state==='pause')resumeG();else pauseG();return;}
  var k=KM[e.key];if(k){KEY[k]=1;if(playing())e.preventDefault();}
});
addEventListener('keyup',function(e){var k=KM[e.key];if(k)KEY[k]=0;});
function clearIn(){TI.l=TI.r=TI.a=TI.b=0;MI.l=MI.r=MI.a=MI.b=0;KEY={};tcount=0;}
addEventListener('blur',function(){clearIn();pauseG();});
document.addEventListener('visibilitychange',function(){if(document.hidden){clearIn();pauseG();}});