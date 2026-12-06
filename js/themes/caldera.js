'use strict';
/* TURBO KARTS 3D · themes/caldera.js
   volcán, lava, obsidiana, rocas, brasas. Solo se construye si la pista tiene volcán.
   Ganchos por frame (los reemplaza cada tema):
     themeUpd(dt,tn)  -> animaciones del decorado (lo llama vis())
     themeCam(dt,P)   -> partículas ligadas a la cámara (lo llama updCam()) */
var themeUpd=function(dt,tn){};
var themeCam=function(dt,P){};

function buildCaldera(){

/* ---- cintas de lava y charcos ---- */
function mkAcc(){return {pos:[],col:[],ind:[],v:0};}
function ribbonTo(a,pts,w0,w1){
  var n=pts.length,sx=0,sz=1,k;
  for(k=0;k<n;k++){
    var p=pts[k],q=pts[Math.min(n-1,k+1)],o=pts[Math.max(0,k-1)];
    var dx=q[0]-o[0],dz=q[2]-o[2],l=Math.hypot(dx,dz);
    if(l>1e-3){sx=-dz/l;sz=dx/l;}
    var w=(w0+(w1-w0)*k/(n-1))*.5,base=a.v;
    a.pos.push(p[0]+sx*w,p[1],p[2]+sz*w, p[0],p[1]+.04,p[2], p[0]-sx*w,p[1],p[2]-sz*w);
    a.col.push(.75,.2,0, 1,.65,.1, .75,.2,0);
    a.v+=3;
    if(k>0){var pb=base-3;a.ind.push(pb,pb+1,base, pb+1,base+1,base, pb+1,pb+2,base+1, pb+2,base+2,base+1);}
  }
}
function poolTo(a,x,y,z,r){
  var c=a.v,k;
  a.pos.push(x,y+.03,z);a.col.push(1,.62,.1);a.v++;
  for(k=0;k<10;k++){
    var an=k/10*TAU,rr=r*(.8+Math.random()*.35);
    a.pos.push(x+Math.cos(an)*rr,y,z+Math.sin(an)*rr);a.col.push(.75,.2,0);a.v++;
  }
  for(k=0;k<10;k++)a.ind.push(c,c+1+k,c+1+((k+1)%10));
}
function accMesh(a,mat,sc){
  var g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(a.pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(a.col,3));
  g.setIndex(a.ind);
  var m=new THREE.Mesh(g,mat);sc.add(m);return m;
}
function walk(x,z,ang0,maxLen){
  var pts=[[x,-.12,z]],step=14,ph=Math.random()*6,n=(maxLen/step)|0,k,ang;
  for(k=1;k<=n;k++){
    ang=ang0+.55*Math.sin(k*.11+ph)+.25*Math.sin(k*.29+ph*2);
    x+=Math.cos(ang)*step;z+=Math.sin(ang)*step;
    if(clr(x,z)<10)break;
    pts.push([x,-.12,z]);
  }
  return pts;
}

/* ---- estado del volcán ---- */
var fountMat=new THREE.MeshBasicMaterial({color:0xff5500,transparent:true,opacity:.85,depthWrite:false,side:THREE.DoubleSide,fog:false});
var flowMat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,fog:false});
var riverMat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
var fount=null,puffs=[],smokePuffs=[];
var BN=40,bP=new Float32Array(BN*3),bV=new Float32Array(BN*3),bAl=new Uint8Array(BN),bG=new THREE.BufferGeometry();
var eru={on:false,t:0,next:7,dur:10,sp:0};
var FLOWS=[0,3,5,8,10,13];
var ventPuffs=[];
var EN=120,AN=80,ER=55,emG=new THREE.BufferGeometry(),emP=new Float32Array(EN*3),emL=new Float32Array(EN);
var asG=new THREE.BufferGeometry(),asP=new Float32Array(AN*3),asL=new Float32Array(AN);

function hsh(n){var s=Math.sin(n*12.9898)*43758.5453;return s-Math.floor(s);}
function volPt(a,hi){
  var f=hi/VOL.HS,aa=((a%VOL.A)+VOL.A)%VOL.A;
  var r=(VOL.RT+(VOL.RB-VOL.RT)*Math.pow(f,1.5))*(1+(hsh(aa*7.31+hi*3.17)-.5)*.14),an=aa/VOL.A*TAU;
  return [VOL.x+Math.cos(an)*r,VOL.H*(1-f),VOL.z+Math.sin(an)*r];
}

/* ---- volcán de fondo, coladas, erupciones ---- */
function buildVolcano(){
  var pos=[],col=[],A=VOL.A,HS=VOL.HS,a,hi;
  function rc(h,sh){
    var f=h/HS,g=Math.pow(cl(1-f/.2,0,1),1.3),t=1-f;
    var r=(.34-.12*t)*sh,gg=(.21-.08*t)*sh,b=(.15-.04*t)*sh;
    col.push(r*(1-g)+g,gg*(1-g)+.42*g,b*(1-g)+.06*g);
  }
  function tri(p,q,r,hp,hq,hr){
    var ux=q[0]-p[0],uy=q[1]-p[1],uz=q[2]-p[2],vx=r[0]-p[0],vy=r[1]-p[1],vz=r[2]-p[2];
    var nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=Math.hypot(nx,ny,nz)||1;
    nx/=l;ny/=l;nz/=l;
    var cx=(p[0]+q[0]+r[0])/3-VOL.x,cz=(p[2]+q[2]+r[2])/3-VOL.z;
    if(nx*cx+nz*cz<0){nx=-nx;ny=-ny;nz=-nz;}
    var sh=.55+.65*Math.max(0,nx*.584+ny*.701+nz*.409);
    pos.push(p[0],p[1],p[2],q[0],q[1],q[2],r[0],r[1],r[2]);
    rc(hp,sh);rc(hq,sh);rc(hr,sh);
  }
  for(a=0;a<A;a++)for(hi=0;hi<HS;hi++){
    var p00=volPt(a,hi),p10=volPt(a+1,hi),p01=volPt(a,hi+1),p11=volPt(a+1,hi+1);
    tri(p00,p01,p10,hi,hi+1,hi);
    tri(p10,p01,p11,hi,hi+1,hi+1);
  }
  var cg=new THREE.BufferGeometry();
  cg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  cg.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  sceneBG.add(new THREE.Mesh(cg,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide})));

  /* coladas por la ladera */
  var fa=mkAcc(),fi;
  for(fi=0;fi<FLOWS.length;fi++){
    var pts=[];
    for(hi=0;hi<=HS;hi++){
      var p=volPt(FLOWS[fi],hi),dx=p[0]-VOL.x,dz=p[2]-VOL.z,l=Math.hypot(dx,dz)||1,o=3+hi*1.2;
      pts.push([p[0]+dx/l*o,p[1]+.5,p[2]+dz/l*o]);
    }
    ribbonTo(fa,pts,7,20);
  }
  accMesh(fa,flowMat,sceneBG);

  /* fuente de lava del cráter */
  fount=new THREE.Mesh(new THREE.ConeGeometry(34,80,8,1,true).translate(0,40,0),fountMat);
  fount.position.set(VOL.x,VOL.H-6,VOL.z);sceneBG.add(fount);

  var dg=new THREE.DodecahedronGeometry(1,0),k,m;
  /* humo permanente */
  var sm=new THREE.MeshBasicMaterial({color:0x2a2422,transparent:true,opacity:.55,depthWrite:false});
  for(k=0;k<3;k++){
    m=new THREE.Mesh(dg,sm);m.position.set(VOL.x+(Math.random()*16-8),VOL.H+10+k*34,VOL.z+(Math.random()*16-8));
    m.scale.set(14,12,14);sceneBG.add(m);smokePuffs.push(m);
  }
  /* ceniza de erupción */
  var am=new THREE.MeshBasicMaterial({color:0x3a302c,transparent:true,opacity:.7,depthWrite:false});
  for(k=0;k<14;k++){
    m=new THREE.Mesh(dg,am);m.visible=false;sceneBG.add(m);puffs.push({m:m,age:-1,r1:0,r2:0});
  }
  /* bombas de lava */
  for(k=0;k<BN;k++)bP[k*3+1]=-5000;
  bG.setAttribute('position',new THREE.BufferAttribute(bP,3));
  var bp=new THREE.Points(bG,new THREE.PointsMaterial({color:0xff9a30,size:16,sizeAttenuation:true,fog:false}));
  bp.frustumCulled=false;sceneBG.add(bp);
}

function launchBomb(){
  for(var i=0;i<BN;i++)if(!bAl[i]){
    var o=i*3,a=Math.random()*TAU,s=15+Math.random()*70;
    bAl[i]=1;
    bP[o]=VOL.x+(Math.random()-.5)*40;bP[o+1]=VOL.H;bP[o+2]=VOL.z+(Math.random()-.5)*40;
    bV[o]=Math.cos(a)*s;bV[o+1]=130+Math.random()*130;bV[o+2]=Math.sin(a)*s;
    return;
  }
}

function updVolc(dt){
  var i,p,m,s;
  if(!eru.on){
    eru.next-=dt;
    if(eru.next<=0){eru.on=true;eru.t=0;eru.sp=0;for(i=0;i<14;i++)launchBomb();}
  }else{
    eru.t+=dt;
    if(eru.t>eru.dur){eru.on=false;eru.next=26+Math.random()*24;}
  }
  var I=eru.on?Math.min(1,eru.t/1.2)*cl((eru.dur-eru.t)/3,0,1):0;
  volFlash=eru.on?Math.max(0,1-eru.t/.8):0;
  fount.scale.set(1+.5*I,1+3.4*I,1+.5*I);
  if(eru.on&&eru.t<eru.dur*.75){
    eru.sp-=dt;
    if(eru.sp<=0){
      eru.sp=.4;
      for(i=0;i<puffs.length;i++)if(puffs[i].age<0){puffs[i].age=0;puffs[i].r1=Math.random();puffs[i].r2=Math.random();break;}
    }
    if(Math.random()<dt*7)launchBomb();
  }
  for(i=0;i<puffs.length;i++){
    p=puffs[i];if(p.age<0)continue;
    p.age+=dt;m=p.m;
    if(p.age>7){p.age=-1;m.visible=false;continue;}
    m.visible=true;
    m.position.set(VOL.x+(p.r1-.5)*40+p.age*8+p.age*p.age*1.6,VOL.H+8+p.age*50,VOL.z+(p.r2-.5)*40+p.age*3);
    s=16+p.age*11;m.scale.set(s,s*.8,s);
  }
  var any=false;
  for(i=0;i<BN;i++){
    if(!bAl[i])continue;
    var o=i*3;
    bV[o+1]-=120*dt;bP[o]+=bV[o]*dt;bP[o+1]+=bV[o+1]*dt;bP[o+2]+=bV[o+2]*dt;
    if(bP[o+1]<0){bAl[i]=0;bP[o+1]=-5000;}
    any=true;
  }
  if(any)bG.attributes.position.needsUpdate=true;
  for(i=0;i<smokePuffs.length;i++){
    m=smokePuffs[i];m.position.y+=14*dt;
    var y0=VOL.H+10;
    s=12+(m.position.y-y0)*.12;m.scale.set(s,s*.85,s);
    if(m.position.y>y0+100){
      m.position.y=y0;m.position.x=VOL.x+(Math.random()*16-8);m.position.z=VOL.z+(Math.random()*16-8);
    }
  }
}

/* ---- ríos de lava y charcos ---- */
function buildRivers(){
  var a=mkAcc(),fi;
  for(fi=0;fi<FLOWS.length;fi++){
    var b=volPt(FLOWS[fi],VOL.HS),ang=FLOWS[fi]/VOL.A*TAU;
    var pts=walk(b[0],b[2],ang,900);
    if(pts.length<3)continue;
    ribbonTo(a,pts,18,28);
    var e=pts[pts.length-1];
    poolTo(a,e[0],-.12,e[2],Math.min(14+Math.random()*12,Math.max(8,clr(e[0],e[2]))));
  }
  var made=0,tr=0;
  while(made<6&&tr<500){
    tr++;
    var ii=(Math.random()*N)|0;
    if(INTUN[ii]||((ii-(JA-RL-4)+N)%N)<RL+GN+LL+60)continue;
    var vx=PX[ii]-VOL.x,vz=PZ[ii]-VOL.z,sd=(RX[ii]*vx+RZ[ii]*vz)>0?1:-1,off=HW+24+.6*RY[ii];
    var x=PX[ii]+RX[ii]*sd*off,z=PZ[ii]+RZ[ii]*sd*off;
    if(clr(x,z)<14)continue;
    var p2=walk(x,z,Math.atan2(vz,vx),90+Math.random()*260);
    if(p2.length<4)continue;
    ribbonTo(a,p2,10,16);
    var e2=p2[p2.length-1];
    poolTo(a,e2[0],-.12,e2[2],14+Math.random()*10);
    made++;
  }
  accMesh(a,riverMat,scene);
}

/* ---- rocas cercanas y lejanas ---- */
function buildRocks(){
  var nr=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1,0),new THREE.MeshLambertMaterial({color:0x3a2418}),260);
  nr.count=scatter(260,7,41,6000,function(x,z,k){
    var sc=1.5+Math.random()*3.5;
    dum.position.set(x,sc*.45,z);dum.rotation.set(Math.random()*3,Math.random()*3,0);dum.scale.set(sc,sc*(.6+Math.random()*.6),sc);dum.updateMatrix();
    nr.setMatrixAt(k,dum.matrix);
  });
  nr.instanceMatrix.needsUpdate=true;nr.frustumCulled=false;scene.add(nr);

  var rk=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1,0),new THREE.MeshLambertMaterial({color:0x332018}),120);
  var k=0,tries=0;
  while(k<120&&tries<5000){
    tries++;
    var x2=-1400+Math.random()*2800,z2=-1000+Math.random()*2000,md2=1e9;
    for(var j2=0;j2<N;j2+=4){var d2=Math.hypot(x2-PX[j2],z2-PZ[j2]);if(d2<md2)md2=d2;}
    if(md2<60||Math.hypot(x2-VOL.x,z2-VOL.z)<VOL.RB+40)continue;
    var sc2=4+Math.random()*8;
    dum.position.set(x2,sc2*.5,z2);dum.rotation.set(Math.random()*3,Math.random()*3,0);dum.scale.set(sc2,sc2*(.6+Math.random()*.6),sc2);dum.updateMatrix();
    rk.setMatrixAt(k++,dum.matrix);
  }
  dum.scale.set(1,1,1);dum.rotation.set(0,0,0);
  rk.count=k;rk.instanceMatrix.needsUpdate=true;rk.frustumCulled=false;scene.add(rk);
}

/* ---- obsidiana y chimeneas de vapor ---- */
function buildObsidian(){
  var pal=[0x15131e,0x1d1a2c,0x0e0e14,0x241c30],col=new THREE.Color();
  var mat=new THREE.MeshPhongMaterial({color:0xffffff,specular:0x9aa0ff,shininess:60,flatShading:true});
  var NS=36,sp=new THREE.InstancedMesh(new THREE.ConeGeometry(1,1,5).translate(0,.5,0),mat,NS*4);
  var ns=scatter(NS,10,60,4000,function(x,z,k){
    for(var t=0;t<4;t++){
      var h=t===0?9+Math.random()*7:3+Math.random()*7,r=.8+Math.random()*1.6;
      dum.position.set(x+(Math.random()-.5)*12,0,z+(Math.random()-.5)*12);
      dum.rotation.set((Math.random()-.5)*.4,Math.random()*TAU,(Math.random()-.5)*.4);
      dum.scale.set(r,h,r);dum.updateMatrix();
      sp.setMatrixAt(k*4+t,dum.matrix);
      col.setHex(pal[(Math.random()*4)|0]);sp.setColorAt(k*4+t,col);
    }
  });
  sp.count=ns*4;sp.instanceMatrix.needsUpdate=true;if(sp.instanceColor)sp.instanceColor.needsUpdate=true;sp.frustumCulled=false;scene.add(sp);
  var NB=90,bo=new THREE.InstancedMesh(new THREE.OctahedronGeometry(1,0),mat,NB);
  var nb=scatter(NB,8,70,4000,function(x,z,k){
    var s=1.2+Math.random()*2.6;
    dum.position.set(x,s*.35,z);dum.rotation.set(Math.random()*3,Math.random()*3,Math.random()*3);
    dum.scale.set(s,s*.7,s);dum.updateMatrix();
    bo.setMatrixAt(k,dum.matrix);
    col.setHex(pal[(Math.random()*4)|0]);bo.setColorAt(k,col);
  });
  bo.count=nb;bo.instanceMatrix.needsUpdate=true;if(bo.instanceColor)bo.instanceColor.needsUpdate=true;bo.frustumCulled=false;scene.add(bo);
  dum.scale.set(1,1,1);dum.rotation.set(0,0,0);
  var vb=new THREE.InstancedMesh(new THREE.ConeGeometry(2.6,1.6,7).translate(0,.8,0),new THREE.MeshLambertMaterial({color:0x1c120e}),6);
  var pg=new THREE.DodecahedronGeometry(1,0),pm=new THREE.MeshBasicMaterial({color:0xcfc6c0,transparent:true,opacity:.45,depthWrite:false});
  var nv=scatter(6,16,45,3000,function(x,z,k){
    dum.position.set(x,0,z);dum.updateMatrix();vb.setMatrixAt(k,dum.matrix);
    for(var t=0;t<2;t++){
      var m=new THREE.Mesh(pg,pm);scene.add(m);
      ventPuffs.push({m:m,x:x,z:z,o:t*.5+Math.random()*.2});
    }
  });
  vb.count=nv;vb.instanceMatrix.needsUpdate=true;vb.frustumCulled=false;scene.add(vb);
}

/* ---- brasas y ceniza flotantes ---- */
function buildEmbers(){
  var q;
  for(q=0;q<EN;q++){emP[q*3]=(Math.random()*2-1)*ER;emL[q]=.5+Math.random()*13;emP[q*3+1]=emL[q];emP[q*3+2]=(Math.random()*2-1)*ER;}
  emG.setAttribute('position',new THREE.BufferAttribute(emP,3));
  var em=new THREE.Points(emG,new THREE.PointsMaterial({color:0xffb25a,size:1.1,sizeAttenuation:true,transparent:true,opacity:.85,depthWrite:false,fog:false}));
  em.frustumCulled=false;scene.add(em);
  for(q=0;q<AN;q++){asP[q*3]=(Math.random()*2-1)*ER;asL[q]=.5+Math.random()*15;asP[q*3+1]=asL[q];asP[q*3+2]=(Math.random()*2-1)*ER;}
  asG.setAttribute('position',new THREE.BufferAttribute(asP,3));
  var as=new THREE.Points(asG,new THREE.PointsMaterial({color:0xb5a59a,size:.7,sizeAttenuation:true,transparent:true,opacity:.8,depthWrite:false,fog:false}));
  as.frustumCulled=false;scene.add(as);
}
function updEmb(dt,P){
  var D=ER*2,q,a,dx,dz,y,by=camY;
  for(q=0;q<EN;q++){
    a=q*3;dx=emP[a]-P.x;dz=emP[a+2]-P.z;
    dx-=Math.round(dx/D)*D;dz-=Math.round(dz/D)*D;
    emP[a]=P.x+dx;emP[a+2]=P.z+dz;
    y=emL[q]+dt*(.7+(q%5)*.15);if(y>14)y=.5;emL[q]=y;emP[a+1]=by+y;
  }
  emG.attributes.position.needsUpdate=true;
  for(q=0;q<AN;q++){
    a=q*3;dx=asP[a]-P.x;dz=asP[a+2]-P.z;
    dx-=Math.round(dx/D)*D;dz-=Math.round(dz/D)*D;
    asP[a]=P.x+dx+dt*1.5;asP[a+2]=P.z+dz;
    y=asL[q]-dt*(1.2+(q%4)*.3);if(y<.3)y=16;asL[q]=y;asP[a+1]=by+y-1;
  }
  asG.attributes.position.needsUpdate=true;
}

/* ---- construir ---- */
buildVolcano();
buildRivers();
buildRocks();
buildObsidian();
buildEmbers();

/* ---- ganchos ---- */
themeUpd=function(dt,tn){
  var lp=.75+.25*Math.sin(tRace*5);
  lavaMat.color.setRGB(1,.25*lp,0);
  fountMat.color.setRGB(1,.3*lp+.1,0);
  var lp2=.85+.15*Math.sin(tn*3);
  flowMat.color.setScalar(lp2);riverMat.color.setScalar(lp2);
  updVolc(dt);
  for(var q=0;q<ventPuffs.length;q++){
    var vp=ventPuffs[q],ph=(tn*.13+vp.o)%1,s=1+ph*3.2;
    vp.m.position.set(vp.x+ph*3,1.4+ph*14,vp.z);vp.m.scale.set(s,s,s);
  }
};
themeCam=updEmb;

}

if(HASVOL){buildCaldera();}