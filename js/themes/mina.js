'use strict';
/* TURBO KARTS 3D · themes/mina.js — lotes 1-5
   cueva, estalactitas, lago (lámina sobre la calzada + disco), poste,
   lámparas + luz horneada, cristales, madera, caballetes, barandas,
   rieles, UNA vagoneta que cruza la pista a velocidad constante.
   Ganchos: updMina(dt,tn) (hud.js), minaInLake(k) y minaHit(k) (physics.js).
   Contrato: todo lo que use vcMat debe crearse ANTES de minaFinish() para recibir luz horneada. */
var MINA={FLOOR:-.2,CEIL:72,OPEN:120,CS:24,MARG:340,
  lamps:[],src:[],hp:[],hc:[],
  crA:null,crB:null,nA:0,nB:0,capA:340,capB:220,crH:null,lampMat:null,ml:null,
  RAILS:[[31,33,1]],      /* rieles fijos de adorno [cp inicial, cp final, lado] */
  CPATH:[55,64],          /* tramo por donde va y viene la vagoneta */
  CSPEED:24,              /* velocidad constante de la vagoneta (unidades/s) */
  lk:null,wm:null,wf:null,wz:null,sp:null,X:[],cart:null,cars:null,cg2:null,xg:null,cm:null,cg:null,ci:null};
var minaBuilt=false,minaBaked=false;

var mD=new THREE.Object3D(),mC=new THREE.Color();

function mHash(i,j){var s=Math.sin(i*127.1+j*311.7)*43758.5453;return s-Math.floor(s);}
function mNoise(x,z){
  var i=Math.floor(x),j=Math.floor(z),fx=x-i,fz=z-j;
  fx=fx*fx*(3-2*fx);fz=fz*fz*(3-2*fz);
  var a=mHash(i,j),b=mHash(i+1,j),c=mHash(i,j+1),d=mHash(i+1,j+1);
  return a+(b-a)*fx+(c-a)*fz+(a-b-c+d)*fx*fz;
}
function mSm(t){t=t<0?0:(t>1?1:t);return t*t*(3-2*t);}
function mTex(){
  var c=document.createElement('canvas');c.width=c.height=64;
  var g=c.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.35,'rgba(255,255,255,.35)');gr.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=gr;g.fillRect(0,0,64,64);
  return new THREE.CanvasTexture(c);
}
function mSrc(x,y,z,r,c,g){MINA.src.push({x:x,y:y,z:z,r:r,r2:r*r,c:c,g:g});}
function minaCross(i,L){return Math.floor(i*DS/L)!==Math.floor((i-1)*DS/L);}

/* ---- ganchos de física (existen siempre; en otras pistas no hacen nada) ---- */
function minaInLake(k){
  var Z=MINA.wz;if(!Z||k.air)return false;
  var i=k.idx;
  return Z[i]===1&&k.y<RY[i]+.7;
}
function minaHit(k){
  var C=MINA.cars;if(!C||k.air)return;
  var t=performance.now()*.001;
  if(k.mt&&t<k.mt)return;
  var q,c,dx,dz;
  for(q=0;q<C.length;q++){
    c=C[q];dx=k.x-c.x;dz=k.z-c.z;
    if(dx*dx+dz*dz>11.5)continue;
    if(Math.abs(k.y-c.y)>2.4)continue;
    k.vx=k.vx*.3+c.dx*12;k.vz=k.vz*.3+c.dz*12;
    k.hit=.4;k.mt=t+1.2;
    if(k.isP&&typeof showMsg==='function')showMsg('¡VAGONETA!',.9);
    return;
  }
}

/* ================= CUEVA ================= */
function buildMina(){
  if(minaBuilt)return;
  if(!(CT.id==='mina'||curTrkKey==='mina'))return;
  minaBuilt=true;
  var D=CT.deco||{},i,j,k;
  MINA.ci=minaCpIdx();

  /* lago: tramo de calzada que pasa por el agua (lámina encima de la pista) */
  var wa=-1,wb=-1;
  if(D.water){
    var c0=MINA.ci;
    for(i=c0[34];i<=c0[41];i++){
      if(Math.hypot(PX[i]-D.water[0],PZ[i]-D.water[1])<D.water[2]*1.05){if(wa<0)wa=i;wb=i;}
    }
    if(wa<0||wb-wa<12){wa=c0[36];wb=c0[39];}
    var wy=1e9;
    for(i=wa;i<=wb;i++)if(RY[i]<wy)wy=RY[i];
    wy+=.1;
    MINA.lk={x:D.water[0],z:D.water[1],r:D.water[2],r2:D.water[2]*D.water[2],y:wy};
    MINA.wz=new Uint8Array(N);
    for(i=wa+4;i<=wb-4;i++)MINA.wz[i]=1;
  }

  var sx=[],sz=[];
  for(i=0;i<N;i+=3){sx.push(PX[i]);sz.push(PZ[i]);}
  var ns=sx.length,opens=[];
  if(D.water)opens.push(D.water);
  if(D.crystals)opens.push(D.crystals);
  if(D.pole)opens.push([D.pole[0],D.pole[1],60]);
  function tdist(x,z){
    var best=1e18,dx,dz,q,m;
    for(m=0;m<ns;m++){dx=x-sx[m];dz=z-sz[m];q=dx*dx+dz*dz;if(q<best)best=q;}
    return Math.sqrt(best);
  }
  function dist(x,z){
    var best=tdist(x,z),m,o,dd;
    for(m=0;m<opens.length;m++){o=opens[m];dd=Math.hypot(x-o[0],z-o[1])-o[2];if(dd<best)best=dd;}
    return best;
  }
  function sOf(x,z){
    var d=dist(x,z),R=MINA.OPEN+70*mNoise(x*.004+7,z*.004+3)+25*(mNoise(x*.02,z*.02)-.5);
    return mSm((d-R)/44);
  }
  function ceilBase(x,z){
    return MINA.CEIL+7*(mNoise(x*.01+11,z*.01+5)-.5)*2+3*(mNoise(x*.05,z*.05)-.5)*2;
  }
  function ceilAt(x,z,s){return ceilBase(x,z)-5*mNoise(x*.04+3,z*.04+9)*(1-s);}
  /* abismo bajo el puente (cps 33→35): el suelo baja hasta 34 */
  var cb=MINA.ci,bxs=[],bzs=[],oxs=[],ozs=[];
  for(i=0;i<N;i+=3){
    if(i>=cb[33]&&i<=cb[35]){bxs.push(PX[i]);bzs.push(PZ[i]);}
    else{oxs.push(PX[i]);ozs.push(PZ[i]);}
  }
  function chasm(x,z){
    var db=1e18,dO=1e18,m,dx,dz,q;
    for(m=0;m<bxs.length;m++){dx=x-bxs[m];dz=z-bzs[m];q=dx*dx+dz*dz;if(q<db)db=q;}
    if(db>4900)return 0;
    for(m=0;m<oxs.length;m++){dx=x-oxs[m];dz=z-ozs[m];q=dx*dx+dz*dz;if(q<dO)dO=q;}
    return (1-mSm((Math.sqrt(db)-28)/42))*mSm((Math.sqrt(dO)-34)/26);
  }
  /* cubeta del lago: el suelo sube hasta casi el nivel del agua, salvo cerca de la pista */
  function lakeAdj(x,z,f){
    var L=MINA.lk;if(!L)return f;
    var d=Math.hypot(x-L.x,z-L.z),R=L.r,t,w;
    if(d>=R+34)return f;
    if(d<R-34)t=L.y-1.5;
    else if(d<R-4)t=L.y-1.5+1.4*(d-R+34)/30;
    else{w=(d-R+4)/38;t=(L.y-.1)*(1-w)+MINA.FLOOR*w;}
    if(t<=f)return f;
    w=mSm((tdist(x,z)-16)/20);
    return f+(t-f)*w;
  }
  function fAt(x,z){
    var d=dist(x,z),R=MINA.OPEN+70*mNoise(x*.004+7,z*.004+3)+25*(mNoise(x*.02,z*.02)-.5);
    var s=mSm((d-R)/44),hb=ceilBase(x,z),amp=1.4*cl((d-30)/60,0,1);
    var f=MINA.FLOOR+s*(hb-MINA.FLOOR)+amp*(mNoise(x*.03,z*.03)-.5)*2*(1-s)+16*s*(1-s)*(mNoise(x*.06+5,z*.06+1)-.5)*2;
    f=lakeAdj(x,z,f);
    return f-34*chasm(x,z);
  }
  MINA.tdist=tdist;MINA.dist=dist;MINA.sOf=sOf;MINA.ceilAt=ceilAt;MINA.floorAt=fAt;

  var minX=1e9,maxX=-1e9,minZ=1e9,maxZ=-1e9;
  for(i=0;i<N;i++){
    if(PX[i]<minX)minX=PX[i];if(PX[i]>maxX)maxX=PX[i];
    if(PZ[i]<minZ)minZ=PZ[i];if(PZ[i]>maxZ)maxZ=PZ[i];
  }
  for(k=0;k<opens.length;k++){
    var oo=opens[k];
    minX=Math.min(minX,oo[0]-oo[2]);maxX=Math.max(maxX,oo[0]+oo[2]);
    minZ=Math.min(minZ,oo[1]-oo[2]);maxZ=Math.max(maxZ,oo[1]+oo[2]);
  }
  var CS=MINA.CS,x0=minX-MINA.MARG,z0=minZ-MINA.MARG;
  var nx=Math.ceil((maxX-minX+2*MINA.MARG)/CS)+1,nz=Math.ceil((maxZ-minZ+2*MINA.MARG)/CS)+1,V=nx*nz;
  var pos=new Float32Array(V*6),col=new Float32Array(V*6);
  var c0v=[.26,.20,.22],c1v=[.44,.34,.30],c2v=[.18,.13,.22];
  var idx,x,z,d,R,s,hb,amp,f,c,w,jit,shade,p,cw;
  for(j=0;j<nz;j++)for(i=0;i<nx;i++){
    idx=j*nx+i;x=x0+i*CS;z=z0+j*CS;
    d=dist(x,z);
    R=MINA.OPEN+70*mNoise(x*.004+7,z*.004+3)+25*(mNoise(x*.02,z*.02)-.5);
    s=mSm((d-R)/44);
    hb=ceilBase(x,z);
    amp=1.4*cl((d-30)/60,0,1);
    f=MINA.FLOOR+s*(hb-MINA.FLOOR)+amp*(mNoise(x*.03,z*.03)-.5)*2*(1-s)+16*s*(1-s)*(mNoise(x*.06+5,z*.06+1)-.5)*2;
    f=lakeAdj(x,z,f);
    cw=chasm(x,z);f-=34*cw;
    c=hb-5*mNoise(x*.04+3,z*.04+9)*(1-s);if(c<f)c=f;
    p=idx*3;pos[p]=x;pos[p+1]=f;pos[p+2]=z;
    w=mSm(s*2);jit=.75+.5*mNoise(x*.08,z*.08)+.12*mHash(i,j);shade=(1-.35*s)*(1-.5*cw);
    for(k=0;k<3;k++)col[p+k]=(c0v[k]+(c1v[k]-c0v[k])*w)*jit*shade;
    p=(idx+V)*3;pos[p]=x;pos[p+1]=c;pos[p+2]=z;
    jit=.7+.6*mNoise(x*.05+2,z*.05+8);
    for(k=0;k<3;k++)col[p+k]=c2v[k]*jit;
  }
  var ind=[],a,b,cc2,dd2;
  for(j=0;j<nz-1;j++)for(i=0;i<nx-1;i++){
    a=j*nx+i;b=a+1;cc2=a+nx;dd2=cc2+1;
    ind.push(a,cc2,b,b,cc2,dd2);
    ind.push(a+V,b+V,cc2+V,b+V,dd2+V,cc2+V);
  }
  var g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.BufferAttribute(col,3));
  g.setIndex(ind);g.computeVertexNormals();
  var cave=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));
  cave.frustumCulled=false;scene.add(cave);MINA.cave=cave;
  if(typeof gnd!=='undefined'&&gnd)gnd.visible=false;

  /* estalactitas instanciadas */
  var NS=260,pal=[0x3a2c2c,0x4a3a34,0x2e2430];
  var sg=new THREE.ConeGeometry(1,1,5).rotateX(Math.PI).translate(0,-.5,0);
  var st=new THREE.InstancedMesh(sg,new THREE.MeshLambertMaterial({color:0xffffff}),NS);
  var o4=new THREE.Object3D(),col4=new THREE.Color(),n=0,tries=0;
  while(n<NS&&tries<4000){
    tries++;
    var ii=(Math.random()*N)|0,off=(Math.random()<.5?-1:1)*(18+Math.random()*130);
    var px=PX[ii]+RX[ii]*off,pz=PZ[ii]+RZ[ii]*off,ss=sOf(px,pz);
    if(ss>.6)continue;
    var h=5+Math.random()*Math.random()*20,r=1+Math.random()*2.2;
    o4.position.set(px,ceilAt(px,pz,ss)+.5,pz);
    o4.rotation.set(0,Math.random()*TAU,0);o4.scale.set(r,h,r);o4.updateMatrix();
    st.setMatrixAt(n,o4.matrix);
    col4.setHex(pal[(Math.random()*3)|0]);st.setColorAt(n,col4);
    n++;
  }
  st.count=n;st.instanceMatrix.needsUpdate=true;
  if(st.instanceColor)st.instanceColor.needsUpdate=true;
  st.frustumCulled=false;scene.add(st);

  /* lago: disco de alrededor + lámina sobre la calzada */
  if(MINA.lk){
    var wm=new THREE.Mesh(new THREE.CircleGeometry(MINA.lk.r,56).rotateX(-Math.PI/2),
      new THREE.MeshBasicMaterial({color:0x2aa8d8,transparent:true,opacity:.78,depthWrite:false}));
    wm.position.set(MINA.lk.x,MINA.lk.y,MINA.lk.z);wm.renderOrder=2;scene.add(wm);MINA.wm=wm;
    MINA.wf=minaFilm(wa,wb);
    minaSplashInit();
  }

  /* poste de la torre */
  if(D.pole){
    var ph=ceilAt(D.pole[0],D.pole[1],0);
    var pm=new THREE.Mesh(new THREE.CylinderGeometry(5,7,ph,10),new THREE.MeshLambertMaterial({color:0x4a3a34}));
    pm.position.set(D.pole[0],ph/2,D.pole[1]);scene.add(pm);
  }

  minaLamps();
  minaCrystals(D);
  minaWood(D);
  minaFinish();
}

/* lámina de agua que sigue la calzada (+.1), con extremos afinados */
function minaFilm(wa,wb){
  var pos=[],ind=[],i,t,w,hw=HW+1.8,k=0,y;
  for(i=wa;i<=wb;i++){
    t=Math.min((i-wa)/8,(wb-i)/8);w=hw*mSm(t);y=RY[i]+.1;
    pos.push(PX[i]-RX[i]*w,y,PZ[i]-RZ[i]*w,PX[i]+RX[i]*w,y,PZ[i]+RZ[i]*w);
    if(i<wb){ind.push(k,k+1,k+2,k+1,k+3,k+2);k+=2;}
  }
  var g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setIndex(ind);
  var m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0x2aa8d8,transparent:true,opacity:.68,depthWrite:false,side:THREE.DoubleSide}));
  m.renderOrder=3;m.frustumCulled=false;scene.add(m);
  return m;
}

/* ================= LÁMPARAS (registro) ================= */
function minaLamps(){
  var i,s,tun,o,y,cnt=0;
  for(i=1;i<N;i++){
    if(GAPS[i])continue;
    if(NOS[i]){
      if(minaCross(i,44))mSrc(PX[i],RY[i]+9,PZ[i],52,[1,.78,.45],1);
      continue;
    }
    tun=INTUN[i]===1;
    if(!minaCross(i,tun?40:64))continue;
    s=(cnt++%2)?1:-1;
    o=tun?HW-.2:HW+5.3;
    y=RY[i]+(tun?7.3:9.2);
    MINA.lamps.push({x:PX[i]+RX[i]*s*o,y:y,z:PZ[i]+RZ[i]*s*o,a:TA[i],y0:RY[i],post:!tun});
    mSrc(PX[i]+RX[i]*s*o,y,PZ[i]+RZ[i]*s*o,52,[1,.78,.45],1);
  }
}

/* ================= CRISTALES ================= */
var MCA=[0x9b4dff,0xb36bff,0x7a35e0,0xc77dff],MCB=[0x34e6ff,0xff5fd0,0x4a7bff,0x5affc8];
function mCluster(x,z,n,hMin,hMax,spread,type){
  var pal=type?MCB:MCA,cc=new THREE.Color(pal[(Math.random()*pal.length)|0]);
  var y=MINA.floorAt(x,z),k,a,rr,h,r,hm=0;
  for(k=0;k<n;k++){
    if(type?MINA.nB>=MINA.capB:MINA.nA>=MINA.capA)break;
    a=Math.random()*TAU;rr=Math.random()*spread;
    h=hMin+Math.random()*(hMax-hMin)*(k===0?1:.7);
    r=Math.max(.9,h*(.08+.07*Math.random()));
    mD.position.set(x+Math.cos(a)*rr,y-.5,z+Math.sin(a)*rr);
    mD.rotation.set((Math.random()-.5)*.6,Math.random()*TAU,(Math.random()-.5)*.6);
    mD.scale.set(r,h,r);mD.updateMatrix();
    mC.copy(cc).multiplyScalar(.7+.3*Math.random());
    if(type){MINA.crB.setMatrixAt(MINA.nB,mD.matrix);MINA.crB.setColorAt(MINA.nB,mC);MINA.nB++;}
    else{MINA.crA.setMatrixAt(MINA.nA,mD.matrix);MINA.crA.setColorAt(MINA.nA,mC);MINA.nA++;}
    if(h>hm)hm=h;
  }
  if(hm>0){
    MINA.hp.push(x,y+hm*.45,z);MINA.hc.push(cc.r,cc.g,cc.b);
    mSrc(x,y+hm*.5,z,hm>20?62:44,[cc.r,cc.g,cc.b],hm>20?1.1:.8);
  }
}
function minaCrystals(D){
  var pts=[new THREE.Vector2(.001,0),new THREE.Vector2(1,0),new THREE.Vector2(.94,.72),new THREE.Vector2(.001,1)];
  var cg=new THREE.LatheGeometry(pts,6),P=cg.attributes.position,cl2=new Float32Array(P.count*3),q,t;
  for(q=0;q<P.count;q++){t=.5+.5*cl(P.getY(q),0,1);cl2[q*3]=cl2[q*3+1]=cl2[q*3+2]=t;}
  cg.setAttribute('color',new THREE.BufferAttribute(cl2,3));
  var mat=function(){return new THREE.MeshBasicMaterial({vertexColors:true,fog:false,side:THREE.DoubleSide});};
  MINA.crA=new THREE.InstancedMesh(cg,mat(),MINA.capA);
  MINA.crB=new THREE.InstancedMesh(cg,mat(),MINA.capB);
  var i,x,z,an,rr,tries,placed;

  if(D.crystals){
    var cx=D.crystals[0],cz=D.crystals[1];
    for(i=0;i<6;i++){an=Math.random()*TAU;rr=Math.random()*40;mCluster(cx+Math.cos(an)*rr,cz+Math.sin(an)*rr,5+((Math.random()*4)|0),12,34,6,0);}
    for(i=0;i<16;i++){
      an=i*TAU/16+(Math.random()-.5)*.2;rr=165+Math.random()*20;
      x=cx+Math.cos(an)*rr;z=cz+Math.sin(an)*rr;
      if(MINA.tdist(x,z)<30)continue;
      mCluster(x,z,6,14,38,9,Math.random()<.2?1:0);
    }
  }
  placed=0;tries=0;
  while(placed<62&&tries<1500){
    tries++;
    i=(Math.random()*N)|0;rr=(Math.random()<.5?-1:1)*(45+Math.random()*190);
    x=PX[i]+RX[i]*rr;z=PZ[i]+RZ[i]*rr;
    if(MINA.dist(x,z)<30)continue;
    if(MINA.sOf(x,z)>.85)continue;
    mCluster(x,z,3+((Math.random()*3)|0),6,18,5,Math.random()<.55?0:1);
    placed++;
  }
  if(D.water){
    for(i=0;i<9;i++){
      an=i*TAU/9+(Math.random()-.5)*.3;rr=D.water[2]+10+Math.random()*20;
      x=D.water[0]+Math.cos(an)*rr;z=D.water[1]+Math.sin(an)*rr;
      if(MINA.tdist(x,z)<30)continue;
      mCluster(x,z,4,8,20,4,1);
    }
  }
  MINA.crA.count=MINA.nA;MINA.crB.count=MINA.nB;
  [MINA.crA,MINA.crB].forEach(function(m){
    m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;
    m.frustumCulled=false;scene.add(m);
  });
  var hg=new THREE.BufferGeometry();
  hg.setAttribute('position',new THREE.Float32BufferAttribute(MINA.hp,3));
  hg.setAttribute('color',new THREE.Float32BufferAttribute(MINA.hc,3));
  MINA.crH=new THREE.Points(hg,new THREE.PointsMaterial({size:34,map:mTex(),vertexColors:true,transparent:true,opacity:.6,
    depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true,fog:false}));
  MINA.crH.frustumCulled=false;scene.add(MINA.crH);
}

/* ================= SALPICADURAS ================= */
function minaSplashInit(){
  var n=360,pos=new Float32Array(n*3),i;
  for(i=0;i<n;i++)pos[i*3+1]=-999;
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  var pt=new THREE.Points(g,new THREE.PointsMaterial({size:2.6,map:mTex(),color:0xbfe9ff,transparent:true,opacity:.85,
    depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true}));
  pt.frustumCulled=false;scene.add(pt);
  MINA.sp={n:n,pos:pos,vel:new Float32Array(n*3),life:new Float32Array(n),fl:new Float32Array(n),g:g,k:0,acc:[]};
}
function minaEmit(x,y,z,vx,vy,vz,life){
  var S=MINA.sp,k=S.k;S.k=(k+1)%S.n;
  S.pos[k*3]=x;S.pos[k*3+1]=y;S.pos[k*3+2]=z;
  S.vel[k*3]=vx;S.vel[k*3+1]=vy;S.vel[k*3+2]=vz;S.life[k]=life;S.fl[k]=y-.05;
}
function minaSplash(dt){
  var S=MINA.sp,i,q,k,sa,ca,sd,spd,wx,wz,yw;
  if(!S)return;
  if(typeof K!=='undefined')for(q=0;q<K.length;q++){
    k=K[q];
    if(!k.inW){k.wasW=false;continue;}
    yw=RY[k.idx]+.12;
    spd=Math.abs(k.vf||0);sa=Math.sin(k.a);ca=Math.cos(k.a);
    if(!k.wasW){
      k.wasW=true;
      for(i=0;i<(k.isP?16:8);i++){
        sd=Math.random()<.5?-1:1;
        minaEmit(k.x+ca*sd*1.1,yw,k.z-sa*sd*1.1,ca*sd*(2+Math.random()*4),6+Math.random()*5,-sa*sd*(2+Math.random()*4),.6+Math.random()*.4);
      }
    }
    if(spd>6){
      S.acc[q]=(S.acc[q]||0)+spd*(k.isP?1.1:.55)*dt;
      while(S.acc[q]>=1){
        S.acc[q]-=1;sd=Math.random()<.5?-1:1;
        wx=k.x-sa*1.4+ca*sd*1.1;wz=k.z-ca*1.4-sa*sd*1.1;
        minaEmit(wx,yw,wz,
          k.vx*.35+ca*sd*(1.5+Math.random()*3)+(Math.random()-.5)*2,
          3.5+Math.random()*4+spd*.06,
          k.vz*.35-sa*sd*(1.5+Math.random()*3)+(Math.random()-.5)*2,
          .5+Math.random()*.5);
      }
    }
  }
  for(i=0;i<S.n;i++){
    if(S.life[i]<=0)continue;
    S.life[i]-=dt;S.vel[i*3+1]-=24*dt;
    S.pos[i*3]+=S.vel[i*3]*dt;S.pos[i*3+1]+=S.vel[i*3+1]*dt;S.pos[i*3+2]+=S.vel[i*3+2]*dt;
    if(S.life[i]<=0||S.pos[i*3+1]<S.fl[i]){S.life[i]=0;S.pos[i*3+1]=-999;}
  }
  S.g.attributes.position.needsUpdate=true;
}

/* ================= MADERA, CABALLETES, BARANDAS, RIELES ================= */
var mWd={pos:[],col:[],ind:[],v:0},mBG=null,mBO=null,mBV=null,mBV2=null;
var MW1=[.42,.27,.13],MW2=[.30,.19,.10],MSL=[.36,.23,.11],MRL=[.62,.64,.7];
function mBoxInit(){
  mBG=new THREE.BoxGeometry(1,1,1);mBO=new THREE.Object3D();mBO.rotation.order='YXZ';
  mBV=new THREE.Vector3();mBV2=new THREE.Vector3();
}
/* vuelca la caja con la matriz actual de mBO a la malla de madera */
function mPush(c){
  var P=mBG.attributes.position,Nn=mBG.attributes.normal,I=mBG.index.array,k,sh,v0=mWd.v;
  for(k=0;k<P.count;k++){
    mBV.set(P.getX(k),P.getY(k),P.getZ(k)).applyMatrix4(mBO.matrix);
    sh=.82+.18*Nn.getY(k)-.06*Math.abs(Nn.getX(k));
    mWd.pos.push(mBV.x,mBV.y,mBV.z);mWd.col.push(c[0]*sh,c[1]*sh,c[2]*sh);
  }
  for(k=0;k<I.length;k++)mWd.ind.push(I[k]+v0);
  mWd.v+=P.count;
}
/* caja orientada: x local = lateral, z local = a lo largo de la pista; ry = giro, rz = inclinación lateral */
function mBox(x,y,z,sx,sy,sz,ry,rz,c){
  mBO.position.set(x,y,z);mBO.rotation.set(0,ry,rz);mBO.scale.set(sx,sy,sz);mBO.updateMatrix();
  mPush(c);
}
/* viga entre dos puntos del mundo (sección w x w) */
function mBeam(x0,y0,z0,x1,y1,z1,w,c){
  var dx=x1-x0,dy=y1-y0,dz=z1-z0,L=Math.sqrt(dx*dx+dy*dy+dz*dz);
  if(L<.01)return;
  mBO.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);
  mBV2.set(x1,y1,z1);mBO.lookAt(mBV2);
  mBO.scale.set(w,w,L);mBO.updateMatrix();
  mPush(c);
}
function minaCpIdx(){
  var sc=CT.scale,nc=CT.cps.length,ci=[],c,jj,pj,bj,bd,dd,cx,cz,Wn=Math.round(N/CT.hts.length*3.2)+10;
  for(c=0;c<nc;c++){
    cx=CT.cps[c][0]*sc;cz=CT.cps[c][1]*sc;bd=1e18;
    if(c===0){bj=0;for(jj=0;jj<N;jj++){dd=Math.hypot(PX[jj]-cx,PZ[jj]-cz);if(dd<bd){bd=dd;bj=jj;}}}
    else{pj=ci[c-1];bj=pj+1;for(jj=pj+1;jj<=Math.min(pj+Wn,N-1);jj++){dd=Math.hypot(PX[jj]-cx,PZ[jj]-cz);if(dd<bd){bd=dd;bj=jj;}}}
    ci.push(bj);
  }
  return ci;
}
function mArch(i){
  var h=17,Wp=HW+5.6,px=PX[i],pz=PZ[i],rx=RX[i],rz=RZ[i],a=TA[i],y=RY[i],s,lat;
  for(s=-1;s<=1;s+=2){
    mBox(px+rx*s*Wp,y+(h-2.5)/2,pz+rz*s*Wp,1.5,h+2.5,1.5,a,0,MW1);
    lat=Wp-2.4;
    mBox(px+rx*s*lat,y+h-2.6,pz+rz*s*lat,7.1,.9,.9,a,Math.atan2(5.2,s*4.8),MW2);
  }
  mBox(px,y+h+.1,pz,2*Wp+2.4,1.3,1.3,a,0,MW1);
}
function mTunFrame(i){
  var y=RY[i],a=TA[i],t=HW+1.05,s;
  for(s=-1;s<=1;s+=2)mBox(PX[i]+RX[i]*s*t,y+4.4,PZ[i]+RZ[i]*s*t,1.5,8.8,1.6,a,0,MW1);
  mBox(PX[i],y+8.75,PZ[i],2*t+1.5,1.1,1.6,a,0,MW2);
}
/* ¿cae el punto (x,z) sobre otro tramo de pista más bajo? (i<0: no excluir vecinos) */
function mConflict(x,z,yTop,i){
  var j,dx,dz,g,q=(HW+5.6)*(HW+5.6);
  for(j=0;j<N;j+=2){
    if(i>=0){g=j-i;if(g<0)g=-g;if(g>N/2)g=N-g;if(g<40)continue;}
    if(RY[j]>=yTop-.5)continue;
    dx=x-PX[j];dz=z-PZ[j];
    if(dx*dx+dz*dz<q)return true;
  }
  return false;
}
/* caballete: dos postes en el borde, viga bajo la calzada, travesaños y diagonales por tramos */
function mBent(i){
  var y=RY[i],px=PX[i],pz=PZ[i],rx=RX[i],rz=RZ[i],a=TA[i],U=HW+4.2,top=y-.25,s,t,n,yA,yB;
  var B=Math.min(MINA.floorAt(px+rx*U,pz+rz*U),MINA.floorAt(px-rx*U,pz-rz*U))-.3,H=top-B;
  var ox=Math.sin(a)*.25,oz=Math.cos(a)*.25;
  for(s=-1;s<=1;s+=2)mBox(px+rx*s*U,(top+B)/2,pz+rz*s*U,1.3,H,1.3,a,0,MW1);
  mBox(px,y-.6,pz,2*U+1.6,.7,1.1,a,0,MW2);
  n=Math.max(1,Math.ceil(H/11));
  for(t=0;t<n;t++){
    yA=B+t*H/n;yB=B+(t+1)*H/n;
    if(t>0)mBox(px,yA,pz,2*U,.55,.8,a,0,MW2);
    mBeam(px-rx*U,yA,pz-rz*U,px+rx*U,yB,pz+rz*U,.5,MW2);
    mBeam(px+rx*U+ox,yA,pz+rz*U+oz,px-rx*U+ox,yB,pz-rz*U+oz,.5,MW2);
  }
}
function minaTrestles(ci){
  var i,acc=0,dense,U=HW+4.2,y;
  for(i=2;i<N-2;i++){
    acc+=DS;
    dense=(i>=ci[33]&&i<=ci[35]);
    if(acc<(dense?36:88))continue;
    y=RY[i];
    if(y<1.6||GAPS[i]||INTUN[i]||MINA.xg[i])continue;
    if(mConflict(PX[i]+RX[i]*U,PZ[i]+RZ[i]*U,y,i)||mConflict(PX[i]-RX[i]*U,PZ[i]-RZ[i]*U,y,i))continue;
    acc=0;mBent(i);
  }
}
/* brazos de madera del poste central de la torre hasta cada losa */
function minaArms(D,ci){
  if(!D.pole)return;
  var a=ci[4],b=ci[28],st=Math.max(1,Math.round(26/DS)),i,x0=D.pole[0],z0=D.pole[1],dx,dz,r,y,ux,uz;
  for(i=a;i<=b;i+=st){
    if(GAPS[i]||INTUN[i])continue;
    dx=PX[i]-x0;dz=PZ[i]-z0;r=Math.hypot(dx,dz);if(r<12)continue;
    ux=dx/r;uz=dz/r;y=RY[i]-.55;
    mBeam(x0+ux*3,y,z0+uz*3,PX[i],y,PZ[i],.95,MW1);
    mBeam(x0+ux*3,y-7,z0+uz*3,x0+ux*r*.55,y-.2,z0+uz*r*.55,.6,MW2);
  }
}
/* rieles fijos de adorno (sin tráfico) */
function mRails(a,b,s,c){
  var sk=function(i){return i<a||i>=b||GAPS[i]===1;};
  var yd=function(i){return RY[i]-.18;},yr=function(i){return RY[i]+.16;};
  var DECK=[.14,.1,.07];
  scene.add(new THREE.Mesh(strip(s*(c-3.2),s*(c+3.2),yd,yd,function(){return DECK;},sk),vcMat));
  scene.add(new THREE.Mesh(strip(s*(c-1.3),s*(c-.85),yr,yr,function(){return MRL;},sk),vcMat));
  scene.add(new THREE.Mesh(strip(s*(c+.85),s*(c+1.3),yr,yr,function(){return MRL;},sk),vcMat));
  var i,j,t,f,m=Math.max(1,Math.round(DS/2.2)),x,z,y,o=s*c,top,bot;
  for(i=a;i<b;i++){
    j=(i+1)%N;
    for(t=0;t<m;t++){
      f=t/m;
      x=PX[i]+(PX[j]-PX[i])*f+RX[i]*o;z=PZ[i]+(PZ[j]-PZ[i])*f+RZ[i]*o;y=RY[i]+(RY[j]-RY[i])*f-.03;
      mBox(x,y,z,3.6,.3,.75,TA[i],0,MSL);
    }
    if((i-a)%4===0&&RY[i]>1.2){
      top=RY[i]-.3;bot=-.2;
      mBox(PX[i]+RX[i]*(o-2.6),(top+bot)/2,PZ[i]+RZ[i]*(o-2.6),1.1,top-bot,1.1,TA[i],0,MW2);
      mBox(PX[i]+RX[i]*(o+2.6),(top+bot)/2,PZ[i]+RZ[i]*(o+2.6),1.1,top-bot,1.1,TA[i],0,MW2);
    }
  }
}
/* vagoneta (simétrica: linterna en ambos extremos) */
function minaCart(){
  var g=new THREE.Group(),cm=MINA.cm,bg=MINA.cg,i,j,m;
  function bx(x,y,z,sx,sy,sz,mat){m=new THREE.Mesh(bg,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);g.add(m);}
  bx(0,1.0,0,2.1,1.2,3.0,cm.body);
  bx(0,1.7,0,1.8,.5,2.6,cm.ore);
  for(i=-1;i<=1;i+=2)for(j=-1;j<=1;j+=2)bx(i*1.02,.5,j*1.0,.25,.8,.8,cm.dark);
  bx(0,1.55,1.62,.5,.5,.3,cm.lamp);bx(0,1.55,-1.62,.5,.5,.3,cm.lamp);
  return g;
}

/* ---- camino de la vagoneta: serpentea por el tramo, cruzando la pista ---- */
function minaPathPlan(ci){
  var CP=MINA.CPATH,a=ci[CP[0]]+3,b=Math.min(ci[CP[1]],N-80),RC=HW+11.5,RR=9,ST=2;
  if(b-a<60)return;
  var nxn=Math.max(2,Math.min(5,Math.floor((b-a)*DS/170))),xs=[],q,i,t,tr;
  for(q=0;q<nxn;q++){
    i=a+Math.round((q+1)*(b-a)/(nxn+1));tr=0;
    while(tr<40&&(NOS[i]||INTUN[i]||GAPS[i])){i++;tr++;}
    xs.push(i);
  }
  function at(f,l){
    var i0=Math.floor(f),t=f-i0,j0=i0+1;
    i0=((i0%N)+N)%N;j0=((j0%N)+N)%N;
    return {x:PX[i0]+(PX[j0]-PX[i0])*t+RX[i0]*l,y:RY[i0]+(RY[j0]-RY[i0])*t,z:PZ[i0]+(PZ[j0]-PZ[i0])*t+RZ[i0]*l,l:Math.abs(l)};
  }
  var raw=[],mk=[];
  function bez(P0,C,P1){
    var m,u,w0,w1,w2;
    for(m=1;m<=6;m++){
      u=m/6;w0=(1-u)*(1-u);w1=2*u*(1-u);w2=u*u;
      raw.push({x:w0*P0.x+w1*C.x+w2*P1.x,y:w0*P0.y+w1*C.y+w2*P1.y,z:w0*P0.z+w1*C.z+w2*P1.z,l:w0*P0.l+w1*C.l+w2*P1.l});
    }
  }
  var side=1,cur=a,f0,f1,C,P0,P1,P2,P3,iS,iE;
  for(q=0;q<nxn;q++){
    i=xs[q];f0=i-RR/DS;f1=i+RR/DS;
    for(t=cur;t<f0;t++)raw.push(at(t,side*RC));
    P0=at(f0,side*RC);raw.push(P0);
    C=at(i,side*RC);P1=at(i,side*(RC-RR));
    bez(P0,C,P1);iS=raw.length-1;
    P2=at(i,-side*(RC-RR));raw.push(P2);iE=raw.length-1;
    C=at(i,-side*RC);P3=at(f1,-side*RC);
    bez(P2,C,P3);
    mk.push([iS,iE]);
    side=-side;cur=Math.ceil(f1+.001);
  }
  for(t=cur;t<=b;t++)raw.push(at(t,side*RC));

  var n=raw.length,cum=new Float32Array(n),k,s,u,r;
  for(k=1;k<n;k++)cum[k]=cum[k-1]+Math.sqrt(Math.pow(raw[k].x-raw[k-1].x,2)+Math.pow(raw[k].y-raw[k-1].y,2)+Math.pow(raw[k].z-raw[k-1].z,2));
  var M=Math.floor(cum[n-1]/ST)+1;
  var px=new Float32Array(M),py=new Float32Array(M),pz=new Float32Array(M),pl=new Float32Array(M),tx=new Float32Array(M),tz=new Float32Array(M);
  r=0;
  for(k=0;k<M;k++){
    s=k*ST;while(r<n-2&&cum[r+1]<s)r++;
    u=(s-cum[r])/Math.max(1e-6,cum[r+1]-cum[r]);u=u<0?0:(u>1?1:u);
    px[k]=raw[r].x+(raw[r+1].x-raw[r].x)*u;py[k]=raw[r].y+(raw[r+1].y-raw[r].y)*u;
    pz[k]=raw[r].z+(raw[r+1].z-raw[r].z)*u;pl[k]=raw[r].l+(raw[r+1].l-raw[r].l)*u;
  }
  var k0,k1,dx,dz,dl;
  for(k=0;k<M;k++){
    k0=Math.max(0,k-1);k1=Math.min(M-1,k+1);dx=px[k1]-px[k0];dz=pz[k1]-pz[k0];dl=Math.hypot(dx,dz)||1;
    tx[k]=dx/dl;tz[k]=dz/dl;
  }
  var L=(M-1)*ST;
  MINA.cart={M:M,ST:ST,L:L,L2:L-6,px:px,py:py,pz:pz,pl:pl,tx:tx,tz:tz,v:MINA.CSPEED};
  MINA.X=[];
  for(q=0;q<nxn;q++){
    i=xs[q];
    MINA.X.push({i:i,cx:PX[i],cz:PZ[i],sa:Math.sin(TA[i]),ca:Math.cos(TA[i]),rx:RX[i],rz:RZ[i],y:RY[i],a:TA[i],lm:null,
      sm:(cum[mk[q][0]]+cum[mk[q][1]])/2,hf:(cum[mk[q][1]]-cum[mk[q][0]])/2+RR});
  }
}
/* postes con luces de aviso a ambos lados del cruce */
function mCrossing(X){
  var a=X.a,sa=X.sa,ca=X.ca,y=X.y,s,zo,lx,lz;
  X.lm=new THREE.MeshBasicMaterial({color:0x6a4a14});
  for(s=-1;s<=1;s+=2)for(zo=-1;zo<=1;zo+=2){
    lx=X.cx+X.rx*s*(HW+4.3)+sa*zo*3.4;lz=X.cz+X.rz*s*(HW+4.3)+ca*zo*3.4;
    mBox(lx,y+1.5,lz,.5,3.0,.5,a,0,MW2);
    var lamp=new THREE.Mesh(MINA.cg,X.lm);lamp.position.set(lx,y+3.3,lz);lamp.scale.set(.9,.9,.9);scene.add(lamp);
  }
}
function minaPathBuild(){
  var C=MINA.cart;if(!C)return;
  var M=C.M,k,nx,nz,y,DECK=[.14,.1,.07];
  function ribbon(o0,o1,dy,col){
    var pos=[],cl2=[],ind=[],q;
    for(q=0;q<M;q++){
      nx=C.tz[q];nz=-C.tx[q];
      pos.push(C.px[q]+nx*o0,C.py[q]+dy,C.pz[q]+nz*o0,C.px[q]+nx*o1,C.py[q]+dy,C.pz[q]+nz*o1);
      cl2.push(col[0],col[1],col[2],col[0],col[1],col[2]);
      if(q<M-1)ind.push(q*2,q*2+1,q*2+2,q*2+1,q*2+3,q*2+2);
    }
    var g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(cl2,3));
    g.setIndex(ind);
    var m=new THREE.Mesh(g,vcMat);m.frustumCulled=false;scene.add(m);
  }
  ribbon(-3.2,3.2,-.18,DECK);ribbon(-1.3,-.85,.16,MRL);ribbon(.85,1.3,.16,MRL);

  /* traviesas instanciadas */
  var tm=new THREE.InstancedMesh(MINA.cg,new THREE.MeshLambertMaterial({color:0x4a2f16}),M);
  for(k=0;k<M;k++){
    mD.position.set(C.px[k],C.py[k]+.02,C.pz[k]);mD.rotation.set(0,Math.atan2(C.tx[k],C.tz[k]),0);
    mD.scale.set(3.6,.2,.75);mD.updateMatrix();tm.setMatrixAt(k,mD.matrix);
  }
  tm.instanceMatrix.needsUpdate=true;tm.frustumCulled=false;scene.add(tm);

  /* apoyos bajo los tramos laterales elevados */
  var x1,z1,x2,z2,top,n,t,yA,yB;
  for(k=3;k<M;k+=28){
    y=C.py[k];if(y<1.4||C.pl[k]<HW+7)continue;
    nx=C.tz[k];nz=-C.tx[k];
    x1=C.px[k]+nx*2.4;z1=C.pz[k]+nz*2.4;x2=C.px[k]-nx*2.4;z2=C.pz[k]-nz*2.4;top=y-.3;
    if(mConflict(x1,z1,y,-1)||mConflict(x2,z2,y,-1))continue;
    mBox(x1,(top-.2)/2,z1,1,top+.2,1,0,0,MW1);
    mBox(x2,(top-.2)/2,z2,1,top+.2,1,0,0,MW1);
    n=Math.max(1,Math.ceil((top+.2)/12));
    for(t=0;t<n;t++){
      yA=-.2+t*(top+.2)/n;yB=-.2+(t+1)*(top+.2)/n;
      if(t>0)mBeam(x1,yA,z1,x2,yA,z2,.5,MW2);
      mBeam(x1,yA,z1,x2,yB,z2,.45,MW2);
    }
    mBeam(x1,top-.1,z1,x2,top-.1,z2,.7,MW2);
  }
  /* topes en los dos extremos */
  [0,M-1].forEach(function(e){
    mBox(C.px[e],C.py[e]+.7,C.pz[e],3.2,1.4,.8,Math.atan2(C.tx[e],C.tz[e]),0,MW1);
  });
}

function minaWood(D){
  mBoxInit();
  MINA.cg=new THREE.BoxGeometry(1,1,1);
  MINA.cm={
    body:new THREE.MeshLambertMaterial({color:0x6b3a24}),
    ore:new THREE.MeshLambertMaterial({color:0xd9a23a,emissive:0x4a2d00}),
    dark:new THREE.MeshLambertMaterial({color:0x1e1a1c}),
    lamp:new THREE.MeshBasicMaterial({color:0xffc060})
  };
  var i,k,ci=MINA.ci,RC=HW+11.5;

  /* camino de la vagoneta y huecos de baranda en los cruces */
  minaPathPlan(ci);
  var gw=Math.ceil(6/DS);
  MINA.xg=new Uint8Array(N);
  MINA.X.forEach(function(X){for(var d=-gw;d<=gw;d++)MINA.xg[(X.i+d+N)%N]=1;});

  /* borde de tablas donde no hay arcén (en Mina: en todo el recorrido salvo el túnel) */
  var DK1=[.2,.13,.08],DK2=[.17,.11,.07];
  var skD=function(i){return !skSh(i)||INTUN[i]===1||GAPS[i]===1;};
  [-1,1].forEach(function(s){
    scene.add(new THREE.Mesh(strip(s*(HW+1.8),s*(HW+5),fy5,fy5,function(i){return (i%4<2)?DK1:DK2;},skD),vcMat));
  });

  /* barandas: dos tablas + postes, con hueco en los cruces */
  var RO=HW+4.3,skp=function(i){
    var j=(i+1)%N;
    return GAPS[i]===1||GAPS[j]===1||INTUN[i]===1||INTUN[j]===1||MINA.xg[i]===1;
  };
  var yT=function(i){return RY[i]+1.25;},yM=function(i){return RY[i]+.65;};
  [-1,1].forEach(function(s){
    scene.add(new THREE.Mesh(strip(s*(RO-.32),s*(RO+.32),yT,yT,function(i){return (i%4<2)?MW1:MW2;},skp),vcMat));
    scene.add(new THREE.Mesh(strip(s*(RO-.25),s*(RO+.25),yM,yM,function(){return MW2;},skp),vcMat));
  });
  var stp=Math.max(1,Math.round(6/DS));
  for(i=0;i<N;i+=stp){
    if(skp(i))continue;
    for(k=-1;k<=1;k+=2)mBox(PX[i]+RX[i]*k*RO,RY[i]+.7,PZ[i]+RZ[i]*k*RO,.7,1.5,.7,TA[i],0,MW1);
  }

  /* postes de las lámparas */
  MINA.lamps.forEach(function(L){
    if(!L.post)return;
    mBox(L.x,L.y0+4.1,L.z,.7,8.6,.7,L.a,0,MW2);
    mBox(L.x,L.y-.95,L.z,1.9,.3,1.9,L.a,0,MW1);
  });
  /* arcos de madera */
  for(i=6;i<N-6;i++){
    if(NOS[i]||INTUN[i]||GAPS[i]||MINA.xg[i])continue;
    if(Math.floor((i*DS+96)/128)===Math.floor(((i-1)*DS+96)/128))continue;
    mArch(i);
  }

  /* caballetes bajo la pista elevada + brazos de la torre */
  minaTrestles(ci);
  minaArms(D,ci);

  /* rieles fijos de adorno con dos vagonetas aparcadas */
  MINA.RAILS.forEach(function(r){
    var a=ci[r[0]]+2,b=ci[r[1]]-2;
    if(b-a<6)return;
    mRails(a,b,r[2],RC);
    var q=Math.floor((a+b)/2),e,g;
    for(e=0;e<2;e++){
      g=minaCart();g.position.set(PX[q+e*2]+RX[q+e*2]*r[2]*RC,RY[q+e*2],PZ[q+e*2]+RZ[q+e*2]*r[2]*RC);
      g.rotation.y=TA[q+e*2];scene.add(g);
    }
  });

  /* camino de la vagoneta móvil */
  MINA.X.forEach(function(X){mCrossing(X);});
  minaPathBuild();
  MINA.cg2=[];MINA.cars=[];
  if(MINA.cart){
    for(k=0;k<2;k++){
      var gg=minaCart();gg.scale.setScalar(1.2);scene.add(gg);
      MINA.cg2.push(gg);MINA.cars.push({x:0,y:-999,z:0,dx:0,dz:0});
    }
  }
}

/* ================= CIERRE: lámparas, luz real, horneado ================= */
function minaFlushWood(){
  if(!mWd.v)return;
  var g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(mWd.pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(mWd.col,3));
  g.setIndex(new THREE.BufferAttribute(mWd.v>65000?new Uint32Array(mWd.ind):new Uint16Array(mWd.ind),1));
  var m=new THREE.Mesh(g,vcMat);m.frustumCulled=false;scene.add(m);
}
function minaBake(geo,amb,gain){
  var P=geo.attributes.position,C=geo.attributes.color,S=MINA.src,ns=S.length,n=P.count;
  var i,j,x,y,z,r,g,b,s,dx,dy,dz,q,t;
  for(i=0;i<n;i++){
    x=P.getX(i);y=P.getY(i);z=P.getZ(i);r=g=b=amb;
    for(j=0;j<ns;j++){
      s=S[j];dx=x-s.x;if(dx>s.r||dx<-s.r)continue;
      dz=z-s.z;if(dz>s.r||dz<-s.r)continue;
      dy=y-s.y;q=dx*dx+dy*dy+dz*dz;if(q>=s.r2)continue;
      t=1-Math.sqrt(q)/s.r;t=t*t*gain*s.g;
      r+=s.c[0]*t;g+=s.c[1]*t;b+=s.c[2]*t;
    }
    C.setXYZ(i,Math.min(C.getX(i)*r,1),Math.min(C.getY(i)*g,1),Math.min(C.getZ(i)*b,1));
  }
  C.needsUpdate=true;
}
function minaBakeAll(){
  if(minaBaked)return;minaBaked=true;
  minaBake(MINA.cave.geometry,.75,1.9);
  var ch=scene.children,m,o;
  for(m=0;m<ch.length;m++){
    o=ch[m];
    if(o.isMesh&&!o.isInstancedMesh&&o.material===vcMat&&o.geometry.attributes.color)minaBake(o.geometry,.55,1.7);
  }
}
function minaHideGeneric(){   /* postes de borde y pilares azules genéricos: se sustituyen por barandas */
  var ch=scene.children,m,o,p;
  for(m=0;m<ch.length;m++){
    o=ch[m];
    if(o.isInstancedMesh&&o.geometry&&o.geometry.type==='BoxGeometry'){
      p=o.geometry.parameters;
      if(p.height===2.4||(p.height===8&&p.width===1.2))o.visible=false;
    }
  }
}
function minaFinish(){
  var L=MINA.lamps,n=L.length,i;
  minaFlushWood();
  if(n){
    MINA.lampMat=new THREE.MeshBasicMaterial({color:0xffd27a});
    var lm=new THREE.InstancedMesh(new THREE.BoxGeometry(1.4,1.8,1.4),MINA.lampMat,n),hp=[];
    for(i=0;i<n;i++){
      mD.position.set(L[i].x,L[i].y,L[i].z);mD.rotation.set(0,L[i].a,0);mD.scale.set(1,1,1);mD.updateMatrix();
      lm.setMatrixAt(i,mD.matrix);hp.push(L[i].x,L[i].y,L[i].z);
    }
    lm.instanceMatrix.needsUpdate=true;lm.frustumCulled=false;scene.add(lm);
    var hg=new THREE.BufferGeometry();hg.setAttribute('position',new THREE.Float32BufferAttribute(hp,3));
    var hl=new THREE.Points(hg,new THREE.PointsMaterial({size:18,map:mTex(),color:0xffc57a,transparent:true,opacity:.6,
      depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true,fog:false}));
    hl.frustumCulled=false;scene.add(hl);
  }
  MINA.ml=new THREE.PointLight(0xffd9a0,1,85,1.2);scene.add(MINA.ml);
  minaHideGeneric();
  minaBakeAll();
}

/* ================= POR FRAME ================= */
function minaAnim(dt,tn){
  var C=MINA.cart,q,k,raw,u,sg,sc,s,f,i0,t,x,y,z,tx,tz,dl,g,c,X,d;
  if(C){
    /* vaivén a velocidad constante: al llegar al extremo invierte sin frenar */
    raw=(tn*C.v/C.L2)%2;u=raw>1?2-raw:raw;sg=raw>1?-1:1;
    sc=3+C.L2*u;
    for(k=0;k<2;k++){
      s=sc+(k-.5)*4.4;f=s/C.ST;i0=Math.floor(f);
      if(i0<0)i0=0;if(i0>C.M-2)i0=C.M-2;
      t=cl(f-i0,0,1);
      x=C.px[i0]+(C.px[i0+1]-C.px[i0])*t;y=C.py[i0]+(C.py[i0+1]-C.py[i0])*t;z=C.pz[i0]+(C.pz[i0+1]-C.pz[i0])*t;
      tx=C.tx[i0]+(C.tx[i0+1]-C.tx[i0])*t;tz=C.tz[i0]+(C.tz[i0+1]-C.tz[i0])*t;dl=Math.hypot(tx,tz)||1;tx/=dl;tz/=dl;
      g=MINA.cg2[k];g.position.set(x,y,z);g.rotation.y=Math.atan2(tx,tz);
      c=MINA.cars[k];c.x=x;c.y=y;c.z=z;c.dx=tx*sg;c.dz=tz*sg;
    }
    /* luces de aviso: parpadean cuando la vagoneta está cerca del cruce */
    for(q=0;q<MINA.X.length;q++){
      X=MINA.X[q];d=Math.abs(sc-X.sm);
      if(X.lm)X.lm.color.setHex(d<X.hf+55?((((tn*5)|0)%2)?0xff2a1a:0xffa020):0x6a4a14);
    }
  }
  /* agua */
  if(MINA.wm)MINA.wm.material.opacity=.74+.05*Math.sin(tn*1.3);
  if(MINA.wf)MINA.wf.material.opacity=.64+.05*Math.sin(tn*1.7+1);
  minaSplash(dt);
}
function updMina(dt,tn){
  if(!minaBuilt)return;
  if(MINA.crA)MINA.crA.material.color.setScalar(.8+.2*Math.sin(tn*1.7));
  if(MINA.crB)MINA.crB.material.color.setScalar(.8+.2*Math.sin(tn*2.3+1.5));
  if(MINA.crH)MINA.crH.material.opacity=.5+.15*Math.sin(tn*1.9);
  if(MINA.lampMat){var k=.92+.08*Math.sin(tn*7.3)*Math.sin(tn*3.1);MINA.lampMat.color.setRGB(k,k*.82,k*.48);}
  if(MINA.ml&&typeof pl!=='undefined'&&pl)MINA.ml.position.set(pl.x,pl.y+8,pl.z);
  minaAnim(dt,tn);
}

buildMina();