'use strict';
/* TURBO KARTS 3D · karts.js — kart genérico y Kart Tormenta de Huesos (Calavera) */

/* ====== kart genérico (mallas fundidas) ====== */
function bake(parts){
  var nv=0,ni=0,gs=[],k;
  for(k=0;k<parts.length;k++){var g=parts[k][0].clone();g.translate(parts[k][2],parts[k][3],parts[k][4]);gs.push(g);nv+=g.attributes.position.count;ni+=g.index.count;}
  var pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),col=new Float32Array(nv*3),ind=new Uint16Array(ni);
  var vo=0,io=0,c=new THREE.Color();
  for(k=0;k<gs.length;k++){
    var g2=gs[k];c.set(parts[k][1]);
    var pa=g2.attributes.position,na=g2.attributes.normal;
    pos.set(pa.array,vo*3);nor.set(na.array,vo*3);
    for(var q=0;q<pa.count;q++){col[(vo+q)*3]=c.r;col[(vo+q)*3+1]=c.g;col[(vo+q)*3+2]=c.b;}
    var ia=g2.index.array;for(var u=0;u<ia.length;u++)ind[io+u]=ia[u]+vo;
    vo+=pa.count;io+=ia.length;
  }
  var out=new THREE.BufferGeometry();
  out.setAttribute('position',new THREE.BufferAttribute(pos,3));
  out.setAttribute('normal',new THREE.BufferAttribute(nor,3));
  out.setAttribute('color',new THREE.BufferAttribute(col,3));
  out.setIndex(new THREE.BufferAttribute(ind,1));
  return out;
}
var bx=function(w,h,d){return new THREE.BoxGeometry(w,h,d)};
var lamV=new THREE.MeshLambertMaterial({vertexColors:true});
var GW=bake([[new THREE.CylinderGeometry(.6,.6,.55,10).rotateZ(Math.PI/2),0x1b1b1b,0,0,0],[bx(.6,.22,1.0),0xc0c0c0,0,0,0]]);
var GL=bake([[bx(.5,.28,.1),0xffffff,-.8,1.0,-1.93],[bx(.5,.28,.1),0xffffff,.8,1.0,-1.93]]);
var GF=new THREE.ConeGeometry(.4,1.8,6).rotateX(-Math.PI/2).translate(0,0,-.9);
var flM=new THREE.MeshBasicMaterial({color:0xffa000});
var GS=new THREE.CircleGeometry(2.3,10).rotateX(-Math.PI/2);
var shM=new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.35,depthWrite:false});
var GC=[bx(2.2,.55,3.8),bx(1.5,.4,1.2),bx(.5,.5,1.8),bx(1.5,.9,.4),bx(2.6,.15,.7),bx(.15,.9,.15),bx(1,.9,.6),new THREE.SphereGeometry(.55,8,6),bx(.7,.25,.2)];
function makeKart(color){
  var g=new THREE.Group(),t=new THREE.Group();g.add(t);
  var dk=0x2a2a2a;
  var body=bake([
    [GC[0],color,0,.75,0],[GC[1],color,0,.65,2.2],
    [GC[2],dk,-1.25,.8,-.3],[GC[2],dk,1.25,.8,-.3],
    [GC[3],dk,0,1.45,-.9],
    [GC[4],color,0,1.95,-2.1],[GC[5],dk,-.9,1.4,-2.1],[GC[5],dk,.9,1.4,-2.1],
    [GC[6],0xf2f2f2,0,1.5,-.3],[GC[7],color,0,2.3,-.3],[GC[8],0x111111,0,2.3,.2]
  ]);
  t.add(new THREE.Mesh(body,lamV));
  var ws=[],fw=[];
  for(var i=0;i<4;i++){
    var x=(i&1)?1.35:-1.35,z=(i<2)?1.4:-1.4;
    var w=new THREE.Mesh(GW,lamV);
    if(i<2){var pv=new THREE.Group();pv.position.set(x,.6,z);pv.add(w);t.add(pv);fw.push(pv);}
    else{w.position.set(x,.6,z);t.add(w);}
    ws.push(w);
  }
  var blm=new THREE.MeshBasicMaterial({color:0x551111});
  t.add(new THREE.Mesh(GL,blm));
  var fl=new THREE.Mesh(GF,flM);fl.position.set(0,.8,-2.0);fl.visible=false;t.add(fl);
  var sh=new THREE.Mesh(GS,shM);sh.position.y=.09;g.add(sh);
  return {g:g,t:t,ws:ws,fw:fw,blm:blm,fl:fl,sh:sh};
}

/* ====== Calavera (piloto) + Kart Tormenta de Huesos ====== */
var PI=Math.PI;
var BONE=0xe8dcb0,BSH=0xb9a67a,TOOTH=0xf4ecd0,RUST=0x7a4a2a,RUSD=0x4f3220,RUSL=0x6b4a36,BRZ=0xa8742f,HEL=0x7d7a78,BLK=0x1a1614,SEAT=0x241b18;
var bdm=new THREE.Object3D(),bcc=new THREE.Color(),bv1=new THREE.Vector3(),bv2=new THREE.Vector3(),bq=new THREE.Quaternion(),bm4=new THREE.Matrix4(),bsc=new THREE.Vector3(1,1,1),bYA=new THREE.Vector3(0,1,0);
function bList(){return {p:[],c:[]}}
function bPush(L,g,col){
  var a=g.attributes.position.array,i,n;
  for(i=0;i<a.length;i++)L.p.push(a[i]);
  if(col!=null){bcc.setHex(col);n=a.length/3;for(i=0;i<n;i++)L.c.push(bcc.r,bcc.g,bcc.b);}
}
function bA(L,geo,col,p,r,s,o){
  var g=geo.index?geo.toNonIndexed():geo.clone();
  bdm.position.set(p[0],p[1],p[2]);
  bdm.rotation.order=o||'XYZ';
  r=r||[0,0,0];bdm.rotation.set(r[0],r[1],r[2]);
  s=s||[1,1,1];bdm.scale.set(s[0],s[1],s[2]);
  bdm.updateMatrix();g.applyMatrix4(bdm.matrix);bPush(L,g,col);
}
function bbox(L,col,w,h,d,p,r,s){bA(L,new THREE.BoxGeometry(w,h,d),col,p,r,s)}
function bsph(L,col,rad,p,s,ws,hs){bA(L,new THREE.SphereGeometry(rad,ws||6,hs||4),col,p,null,s)}
function bcyl(L,col,rt,rb,h,n,p,r,s){bA(L,new THREE.CylinderGeometry(rt,rb,h,n),col,p,r,s)}
function bseg(L,col,a,b,r,n){
  bv1.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);var len=bv1.length();bv1.divideScalar(len);
  bq.setFromUnitVectors(bYA,bv1);
  var g=new THREE.CylinderGeometry(r,r,len,n||5,1).toNonIndexed();
  bv2.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);
  bm4.compose(bv2,bq,bsc);g.applyMatrix4(bm4);bPush(L,g,col);
}
function bfin(L,vc){
  var g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(L.p,3));
  if(vc)g.setAttribute('color',new THREE.Float32BufferAttribute(L.c,3));
  g.computeVertexNormals();return g;
}
var BFL=(function(){
  var pts=[[0,-.14],[.4,-.14],[.62,-.06],[.5,0],[.82,.1],[.45,.12],[.58,.22],[.2,.14],[0,.14]];
  var s=new THREE.Shape();s.moveTo(pts[0][0],pts[0][1]);
  for(var i=1;i<pts.length;i++)s.lineTo(pts[i][0],pts[i][1]);
  return new THREE.ShapeGeometry(s);
})();
function bflame(L,x,y,z,ry,sc){bA(L,BFL,null,[x,y,z],[-PI/2,ry,0],[sc,sc,sc],'YXZ')}
function bboneP(L,a,b,r){
  bseg(L,BONE,a,b,r,5);
  [a,b].forEach(function(e){bsph(L,BONE,r*1.7,[e[0],e[1],e[2]-r*1.1]);bsph(L,BONE,r*1.7,[e[0],e[1],e[2]+r*1.1]);});
}
function buildBoneKart(){
  var KL=bList(),PLs=bList(),SG=[-1,1];
  bbox(KL,RUSD,1.5,.14,3.2,[0,.38,-.1]);
  SG.forEach(function(sx){
    bbox(KL,RUST,.12,.16,3.5,[sx*.68,.45,-.1]);
    for(var i=0;i<3;i++){var z=.95-i*.35;bseg(KL,BONE,[sx*.8,.4,z],[sx*.8,.95,z-.16],.055,5);}
    bseg(KL,BONE,[sx*.8,.47,1.4],[sx*.8,.47,-.9],.07,5);
    bbox(PLs,null,.08,.5,.8,[sx*.82,.78,-.55]);
    bsph(KL,BONE,.1,[sx*.88,.8,-.55],[.4,1,1]);
    bseg(KL,BONE,[sx*.42,.72,1.75],[sx*.85,.5,2.12],.07,5);
    bseg(KL,RUST,[sx*.55,.45,1.0],[sx*1.0,.5,1.3],.045,5);
    bseg(KL,RUST,[sx*.6,.45,-1.5],[sx*.6,.5,-2.05],.05,5);
  });
  /* calavera de proa */
  bsph(KL,BONE,.52,[0,.8,1.5],[1,.85,1.05],7,5);
  bbox(KL,BONE,.5,.2,.4,[0,.5,1.78]);
  SG.forEach(function(sx){bbox(KL,BLK,.2,.2,.1,[sx*.2,.88,1.98],[0,0,sx*.35]);});
  bA(KL,new THREE.ConeGeometry(.08,.16,3),BLK,[0,.74,2.03],[0,0,PI],[1,1,.5]);
  bbox(KL,BLK,.44,.1,.04,[0,.52,1.985]);
  for(var d=0;d<5;d++)bbox(KL,TOOTH,.07,.1,.04,[-.18+d*.09,.52,2.005]);
  bbox(KL,BONE,.5,.16,1.2,[0,.68,.65]);
  /* parachoques de hueso */
  bcyl(KL,BONE,.11,.11,2.9,6,[0,.5,2.15],[0,0,PI/2]);
  SG.forEach(function(sx){bsph(KL,BONE,.18,[sx*1.45,.5,2.07]);bsph(KL,BONE,.18,[sx*1.45,.5,2.23]);});
  bcyl(KL,RUST,.05,.05,2.4,5,[0,.34,2.22],[0,0,PI/2]);
  bseg(KL,RUST,[0,.36,2.2],[0,.45,1.6],.05,5);
  bflame(PLs,.35,.625,2.15,0,.95);bflame(PLs,-.35,.625,2.15,PI,.95);
  bflame(PLs,-.11,.775,1.3,PI/2,.8);bflame(PLs,.11,.775,1.3,PI/2,.8);
  /* asiento y volante */
  bbox(KL,SEAT,1.0,.14,.9,[0,.62,-.3]);
  bbox(KL,SEAT,1.0,.9,.16,[0,1.08,-.85],[-.2,0,0]);
  SG.forEach(function(sx){bbox(KL,SEAT,.14,.5,.55,[sx*.55,.88,-.55]);});
  bseg(KL,RUST,[0,.72,1.0],[0,1.1,.58],.035,5);
  bA(KL,new THREE.TorusGeometry(.26,.04,4,8),RUSD,[0,1.14,.52],[-.65,0,0]);
  /* motor */
  bbox(KL,RUST,1.0,.55,.7,[0,.85,-1.35]);
  SG.forEach(function(sx){
    bbox(KL,RUSL,.4,.2,.6,[sx*.27,1.22,-1.35]);
    for(var j=0;j<2;j++)bcyl(KL,BRZ,.07,.07,.3,6,[sx*.27,1.42,-1.2-j*.3]);
    var a=[sx*.32,1.0,-1.6],b=[sx*.8,1.05,-2.25],dd=[sx*.59,.06,-.8];
    bseg(KL,RUST,a,b,.17,6);
    bseg(KL,BLK,[b[0]-dd[0]*.02,b[1]-dd[1]*.02,b[2]-dd[2]*.02],[b[0]+dd[0]*.04,b[1]+dd[1]*.04,b[2]+dd[2]*.04],.14,6);
    bseg(KL,BRZ,[a[0]+dd[0]*.12,a[1]+dd[1]*.12,a[2]+dd[2]*.12],[a[0]+dd[0]*.2,a[1]+dd[1]*.2,a[2]+dd[2]*.2],.19,6);
    /* alerón */
    bseg(KL,RUST,[sx*.95,.55,-1.9],[sx*.95,1.88,-2.0],.05,5);
    bbox(PLs,null,.1,.5,.55,[sx*1.4,1.88,-2.05]);
    bsph(KL,BONE,.11,[sx*1.47,1.9,-2.05],[.4,1,1]);
  });
  bcyl(KL,BRZ,.2,.2,.08,8,[0,.88,-1.72],[PI/2,0,0]);
  bcyl(KL,BRZ,.11,.11,.08,6,[.22,.68,-1.73],[PI/2,0,0]);
  bcyl(KL,BRZ,.09,.09,.08,6,[-.2,1.02,-1.73],[PI/2,0,0]);
  bbox(KL,RUST,1.9,.1,.1,[0,.5,-2.05]);
  bbox(KL,RUSL,2.8,.1,.5,[0,1.9,-2.05]);
  bflame(PLs,.25,1.96,-2.05,0,.7);bflame(PLs,-.25,1.96,-2.05,PI,.7);
  bboneP(KL,[-.45,2.02,-2.08],[.45,2.62,-2.08],.06);
  bboneP(KL,[.45,2.02,-2.08],[-.45,2.62,-2.08],.06);
  /* ejes */
  bcyl(KL,RUST,.06,.06,2.4,5,[0,.5,1.3],[0,0,PI/2]);
  bcyl(KL,RUST,.07,.07,2.6,5,[0,.65,-1.2],[0,0,PI/2]);
  return {body:bfin(KL,true),paint:bfin(PLs,false)};
}
function buildBoneWheel(R,W){
  var L=bList(),rz=[0,0,PI/2];
  bA(L,new THREE.CylinderGeometry(R,R,W,12),0x151515,[0,0,0],rz);
  bA(L,new THREE.CylinderGeometry(R*.62,R*.62,W+.05,6),RUST,[0,0,0],rz);
  for(var k=0;k<3;k++)bA(L,new THREE.BoxGeometry(W+.08,R*1.05,R*.1),RUSD,[0,0,0],[k*PI/3,0,0]);
  bA(L,new THREE.CylinderGeometry(R*.2,R*.2,W+.1,6),BRZ,[0,0,0],rz);
  return bfin(L,true);
}
function buildBonePilot(){
  var P=bList(),SG=[-1,1],i;
  bbox(P,BSH,.5,.2,.34,[0,.8,-.4]);
  [-.16,0,.16].forEach(function(x){bbox(P,0x2a2220,.15,x===0?.42:.34,.03,[x,.64,-.2],[-.5,0,0]);});
  for(i=0;i<3;i++){bbox(P,BONE,.12,.1,.1,[0,.98+i*.13,-.7]);bbox(P,BSH,.52,.045,.09,[0,1.0+i*.14,-.64]);}
  /* peto */
  bA(P,new THREE.CylinderGeometry(.34,.3,.62,6,1,false,-PI/2,PI),RUST,[0,1.15,-.45],null,[1,1,.75]);
  bA(P,new THREE.CylinderGeometry(.35,.35,.05,6,1,false,-PI/2,PI),BRZ,[0,1.46,-.45],null,[1,1,.75]);
  bA(P,new THREE.CylinderGeometry(.31,.31,.05,6,1,false,-PI/2,PI),BRZ,[0,.85,-.45],null,[1,1,.75]);
  bcyl(P,BONE,.07,.08,.2,5,[0,1.58,-.4]);
  /* cráneo */
  bsph(P,BONE,.42,[0,1.88,-.38],[1,.95,1.05],7,5);
  SG.forEach(function(sx){bbox(P,BLK,.17,.15,.08,[sx*.16,1.84,.05],[0,0,sx*.4]);});
  bA(P,new THREE.ConeGeometry(.06,.12,3),BLK,[0,1.72,.06],[0,0,PI],[1,1,.5]);
  bbox(P,BONE,.34,.18,.3,[0,1.62,-.2]);
  bbox(P,BLK,.3,.08,.03,[0,1.62,-.045]);
  for(i=0;i<5;i++)bbox(P,TOOTH,.055,.07,.03,[-.12+i*.06,1.62,-.025]);
  /* casco */
  bA(P,new THREE.SphereGeometry(.58,8,5,0,TAU,0,PI/2),HEL,[0,1.98,-.38],null,[1,.95,1.1]);
  bA(P,new THREE.TorusGeometry(.58,.04,3,10),BRZ,[0,1.98,-.38],[PI/2,0,0],[1,1.1,1]);
  bA(P,new THREE.CylinderGeometry(.6,.62,.3,8,1,false,PI*.55,PI*.9),HEL,[0,1.83,-.38],null,[1,1,1.1]);
  bbox(P,BRZ,.07,.13,.56,[0,2.55,-.38]);
  bbox(P,BRZ,.07,.12,.34,[0,2.47,.12],[.55,0,0]);
  bbox(P,BRZ,.07,.12,.34,[0,2.38,-.85],[-.55,0,0]);
  SG.forEach(function(sx){
    bbox(P,HEL,.07,.42,.42,[sx*.46,1.74,-.3]);
    bA(P,new THREE.ConeGeometry(.1,.5,5),BSH,[sx*.5,2.28,-.38],[0,0,-sx*.9]);
    bA(P,new THREE.TorusGeometry(.14,.028,3,8,PI*1.5),BRZ,[sx*.585,2.15,-.25],[0,sx*PI/2,0]);
    /* brazos */
    var sh=[sx*.42,1.38,-.45],el=[sx*.52,1.05,.02],hd=[sx*.27,1.16,.5];
    bsph(P,BONE,.11,sh);
    bseg(P,BONE,sh,el,.06,5);bseg(P,BONE,el,hd,.055,5);
    bsph(P,BONE,.075,el);bbox(P,BONE,.14,.1,.16,hd);
    /* piernas */
    var hp=[sx*.18,.8,-.38],kn=[sx*.38,.9,.4],an=[sx*.4,.55,.82];
    bseg(P,BONE,hp,kn,.075,5);bseg(P,BONE,kn,an,.065,5);
    bsph(P,BONE,.09,kn);bbox(P,BONE,.16,.08,.3,[sx*.4,.5,.95]);
  });
  return bfin(P,true);
}
var BKA=null,bpMats={};
var lamD=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
function boneAssets(){
  if(BKA)return BKA;
  var kb=buildBoneKart(),LL2=bList();
  SG2().forEach(function(sx){bbox(LL2,null,.32,.16,.1,[sx*.62,.62,-2.13]);});
  BKA={body:kb.body,paint:kb.paint,pilot:buildBonePilot(),wf:buildBoneWheel(.5,.45),wr:buildBoneWheel(.65,.7),lights:bfin(LL2,false)};
  return BKA;
}
function SG2(){return [-1,1]}
function paintMat(col){
  var m=bpMats[col];
  if(!m){m=new THREE.MeshLambertMaterial({color:col,side:THREE.DoubleSide});m.emissive.setHex(col).multiplyScalar(.18);bpMats[col]=m;}
  return m;
}
function makeBoneKart(color){
  var S=boneAssets(),g=new THREE.Group(),t=new THREE.Group();g.add(t);
  t.add(new THREE.Mesh(S.body,lamD));
  t.add(new THREE.Mesh(S.paint,paintMat(color)));
  t.add(new THREE.Mesh(S.pilot,lamD));
  var spec=[[-1.22,.5,1.3,S.wf,1],[1.22,.5,1.3,S.wf,1],[-1.3,.65,-1.2,S.wr,0],[1.3,.65,-1.2,S.wr,0]];
  var ws=[],fw=[],i;
  for(i=0;i<4;i++){
    var sp=spec[i],w=new THREE.Mesh(sp[3],lamD);
    if(sp[4]){var pv=new THREE.Group();pv.position.set(sp[0],sp[1],sp[2]);pv.add(w);t.add(pv);fw.push(pv);}
    else{w.position.set(sp[0],sp[1],sp[2]);t.add(w);}
    ws.push(w);
  }
  var blm=new THREE.MeshBasicMaterial({color:0x551111});
  t.add(new THREE.Mesh(S.lights,blm));
  var fl=new THREE.Group();
  [-1,1].forEach(function(sx){var m=new THREE.Mesh(GF,flM);m.position.set(sx*.8,1.05,-2.3);m.scale.set(.7,.7,1);fl.add(m);});
  fl.visible=false;t.add(fl);
  var sh=new THREE.Mesh(GS,shM);sh.position.y=.09;g.add(sh);
  return {g:g,t:t,ws:ws,fw:fw,blm:blm,fl:fl,sh:sh};
}