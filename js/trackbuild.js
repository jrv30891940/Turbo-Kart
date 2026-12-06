'use strict';
/* TURBO KARTS 3D · trackbuild.js
   spline, relieve, carretera, salto, túnel, meta, ambiente, minimapa,
   ayudas de decorado (clr/scatter), postes y pilares genéricos.
   Todo lo temático (volcán, lava, obsidiana, rocas, cristales...) va en js/themes/ */

/* ====== datos de la pista activa ====== */
var PX=new Float32Array(N),PZ=new Float32Array(N),TA=new Float32Array(N),RX=new Float32Array(N),RZ=new Float32Array(N);
var RY=new Float32Array(N),HB=new Float32Array(N),SLP=new Float32Array(N),GAPS=new Uint8Array(N),INTUN=new Uint8Array(N),NOS=new Uint8Array(N);
var PADS=[],GI=[],TUN_S=0,TUN_E=0,JA=0,RL=5,GN=5,LL=6,JH=0,HASJ=!!CT.jump;
var LEN=0,DS=0;
var dum=new THREE.Object3D();   /* auxiliar compartido por los temas */

/* ====== construcción de pista activa ====== */
(function initTrack(){
  var sc=CT.scale;
  var pts=CT.cps.map(function(p){return new THREE.Vector3(p[0]*sc,0,p[1]*sc)});
  var cur=new THREE.CatmullRomCurve3(pts,true,'centripetal');
  var sp0=cur.getSpacedPoints(N);
  var i;
  for(i=0;i<N;i++){PX[i]=sp0[i].x;PZ[i]=sp0[i].z;}
  LEN=0;
  for(i=0;i<N;i++){
    var nn=(i+1)%N,pp=(i+N-1)%N,dx=PX[nn]-PX[pp],dz=PZ[nn]-PZ[pp],l=Math.hypot(dx,dz)||1;
    TA[i]=Math.atan2(dx/l,dz/l);RX[i]=-dz/l;RZ[i]=dx/l;
    LEN+=Math.hypot(PX[nn]-PX[i],PZ[nn]-PZ[i]);
  }
  DS=LEN/N;
  GI=[];for(i=0;i<12;i++)GI.push(Math.floor(i*N/12));
  function findNear(x,z){
    var bi=0,bd=1e9;
    for(var k=0;k<N;k++){var d=Math.hypot(PX[k]-x,PZ[k]-z);if(d<bd){bd=d;bi=k;}}
    return bi;
  }
  /* túnel */
  TUN_S=findNear(CT.cps[CT.tunCP[0]][0]*sc,CT.cps[CT.tunCP[0]][1]*sc);
  TUN_E=findNear(CT.cps[CT.tunCP[1]][0]*sc,CT.cps[CT.tunCP[1]][1]*sc);
  if(CT.id!=='mina')for(i=TUN_S;i!==TUN_E;i=(i+1)%N)INTUN[i]=1;
  /* salto */
  if(HASJ){JA=findNear(CT.cps[CT.jumpCP][0]*sc,CT.cps[CT.jumpCP][1]*sc);
  RL=CT.jump.rl;GN=CT.jump.gn;LL=CT.jump.ll;
  JH=.15*RL*DS;}else{JA=0;RL=0;GN=0;LL=0;JH=0;}

  /* ---- relieve: alturas por checkpoint (Hermite) + ondulaciones; plano en meta y en el salto ---- */
  var hts=CT.hts,nc=hts.length,ci=[],c;
  var Wn=Math.round(N/nc*3.2)+10;
  for(c=0;c<nc;c++){
    var cx=CT.cps[c][0]*sc,cz=CT.cps[c][1]*sc;
    if(CT.seq&&c){
      var pj=ci[c-1],bj=pj+1,bd2=1e18,jj;
      for(jj=pj+1;jj<=Math.min(pj+Wn,N-1);jj++){var dd=Math.hypot(PX[jj]-cx,PZ[jj]-cz);if(dd<bd2){bd2=dd;bj=jj;}}
      ci.push(bj);
    }else{ci.push(findNear(cx,cz));if(c&&ci[c]<=ci[c-1])ci[c]=ci[c-1]+1;}
  }
  if(CT.nos)CT.nos.forEach(function(r){for(var q=ci[r[0]];q!==ci[r[1]];q=(q+1)%N)NOS[q]=1;});
  var ex=[ci[nc-1]-N].concat(ci,[ci[0]+N,ci[1]+N]),ey=[hts[nc-1]].concat(hts,[hts[0],hts[1]]);
  for(c=0;c<nc;c++){
    var a0=ex[c+1],b0=ex[c+2],L=b0-a0,y1=ey[c+1],y2=ey[c+2];
    var m1=(ey[c+2]-ey[c])/(ex[c+2]-ex[c]),m2=(ey[c+3]-ey[c+1])/(ex[c+3]-ex[c+1]);
    for(i=a0;i<b0;i++){
      var t=(i-a0)/L,t2=t*t,t3=t2*t;
      HB[((i%N)+N)%N]=(2*t3-3*t2+1)*y1+(t3-2*t2+t)*L*m1+(-2*t3+3*t2)*y2+(t3-t2)*L*m2;
    }
  }
  function zd(ii,zs,zl){var dd=((ii-zs)%N+N)%N;if(dd<=zl)return 0;return Math.min(dd-zl,N-dd);}
  function flatW(ii){
    var d=Math.min(zd(ii,N-30,44),zd(ii,JA-RL-26,RL+26+GN+LL+14));
    var t=cl(d/26,0,1);return t*t*(3-2*t);
  }
  var hb0=CT.hbase?HB[0]*CT.hsc:0,wv=CT.wav==null?1:CT.wav;
  for(i=0;i<N;i++){
    var hv=HB[i]*CT.hsc+wv*(1.4*Math.sin(i*TAU*25/N)+.8*Math.sin(i*TAU*41/N+1.3));
    HB[i]=Math.max(0,hb0+(hv-hb0)*flatW(i));
  }
  for(i=0;i<N;i++){RY[i]=HB[i];SLP[i]=(HB[(i+1)%N]-HB[i])/DS;}

  /* rampa curva + hueco + plataforma de aterrizaje (HB vale 0 en toda esta zona) */
  var HL=JH-1.2,u,m;
  if(HASJ){
  for(u=0;u<=RL;u++){var q=((JA-RL+u)%N+N)%N;RY[q]=JH*(u/RL)*(u/RL);}
  for(u=1;u<GN;u++)RY[(JA+u)%N]=JH;
  RY[(JA+GN)%N]=HL;
  for(m=1;m<=LL;m++)RY[(JA+GN+m)%N]=HL*(1-m/LL);
  for(u=0;u<GN;u++)GAPS[(JA+u)%N]=1;
  }
  /* turbos */
  PADS=[];
  CT.padsCP.forEach(function(cpIdx){PADS.push(findNear(CT.cps[cpIdx][0]*sc,CT.cps[cpIdx][1]*sc));});
  if(HASJ)PADS.push(((JA-RL-10)%N+N)%N);
})();
var inJ=function(i){return HASJ&&((i-(JA-RL))%N+N)%N<=RL+GN+LL};

/* velocidad segura por curva para IA */
var VB=new Float32Array(N);
(function(){
  var W=6;
  for(var i=0;i<N;i++){
    var a0=TA[(i-W+N)%N],a1=TA[(i+W)%N],ang=Math.abs(wa(a1-a0)),arc=2*W*DS;
    var r=ang>1e-4?arc/ang:1e5;
    VB[i]=Math.min(Math.sqrt(TUNE.GRIP*.85*r),TUNE.MAXS*1.1);
  }
  for(var p=0;p<2;p++)for(var n=N-1;n>=0;n--){
    var nx=(n+1)%N,lim=Math.sqrt(VB[nx]*VB[nx]+2*TUNE.BRAKE*.7*DS);
    if(lim<VB[n])VB[n]=lim;
  }
})();

/* altura de la calzada bajo un kart (-999 = no hay carretera) */
var GSL=0;
function gY(k){
  var i=k.idx,s=(k.x-PX[i])*Math.sin(TA[i])+(k.z-PZ[i])*Math.cos(TA[i]),sg,f;
  if(s>=0){sg=i;f=s/DS;}else{sg=(i+N-1)%N;f=1+s/DS;}
  f=cl(f,0,1);
  if(GAPS[sg])return -999;
  var j=(sg+1)%N,a=RY[sg],b=RY[j];
  GSL=(b-a)/DS;
  return a+(b-a)*f;
}

/* ====== geometría de carretera ====== */
function strip(o0,o1,y0,y1,cf,skip){
  var pos=[],col=[],ind=[],v=0;
  for(var i=0;i<N;i++){
    if(skip&&skip(i))continue;
    var j=(i+1)%N,c=cf(i);
    var yi=typeof y0==='function'?y0(i):y0,yj=typeof y1==='function'?y1(j):y1;
    for(var s=0;s<4;s++){
      var ii=s<2?i:j,o=(s&1)?o1:o0,yy=s<2?yi:yj;
      pos.push(PX[ii]+RX[ii]*o,yy,PZ[ii]+RZ[ii]*o);col.push(c[0],c[1],c[2]);
    }
    ind.push(v,v+1,v+2,v+1,v+3,v+2);v+=4;
  }
  var g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  g.setIndex(ind);return g;
}
var fy=function(i){return RY[i]};
var fy3=function(i){return RY[i]+.03};
var fy4=function(i){return RY[i]+.04};
var fy5=function(i){return RY[i]-.02};
var fyp=function(i){return RY[i]+.06};
var isGap=function(i){return GAPS[i]===1};
var vcMat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
var A1=[.31,.30,.32],A2=[.22,.21,.23],WH=[.95,.95,.95],RD=[.85,.12,.1];

scene.add(new THREE.Mesh(strip(-HW,HW,fy,fy,function(i){return (i%4<2)?A1:A2},isGap),vcMat));
scene.add(new THREE.Mesh(strip(-.35,.35,fy3,fy3,function(){return WH},function(i){return GAPS[i]===1||((i%6)<3)}),vcMat));
scene.add(new THREE.Mesh(strip(HW,HW+1.8,fy4,fy4,function(i){return (i%4<2)?RD:WH},isGap),vcMat));
scene.add(new THREE.Mesh(strip(-HW-1.8,-HW,fy4,fy4,function(i){return (i%4<2)?RD:WH},isGap),vcMat));

/* turbos: media anchura, cortos */
var padM=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
scene.add(new THREE.Mesh(strip(-HW*.5,HW*.5,fyp,fyp,function(i){return (i%2)?[1,.55,0]:[1,.85,.1]},function(i){
  for(var p=0;p<PADS.length;p++){var d=(i-PADS[p]+N)%N;if(d<PADL)return false;}return true;}),padM));

/* arcén de roca y terraplén bajo la carretera elevada */
var SKO=HW+5.4;
var skSh=function(i){return CT.id==='mina'||INTUN[i]||NOS[i]||inJ(i)||(RY[i]<.25&&RY[(i+1)%N]<.25)};
scene.add(new THREE.Mesh(strip(HW+1.8,SKO,fy5,fy5,function(i){return (i%4<2)?[.2,.12,.09]:[.16,.1,.08]},skSh),vcMat));
scene.add(new THREE.Mesh(strip(-SKO,-HW-1.8,fy5,fy5,function(i){return (i%4<2)?[.2,.12,.09]:[.16,.1,.08]},skSh),vcMat));
(function buildSkirts(){
  var pos=[],col=[],ind=[],v=0,T1=[.27,.16,.11],B1=[.08,.05,.04],i,j,s;
  function vt(ii,sd,top,c){
    var o=top?sd*SKO:sd*(SKO+.55*RY[ii]);
    pos.push(PX[ii]+RX[ii]*o,top?RY[ii]-.02:-.2,PZ[ii]+RZ[ii]*o);col.push(c[0],c[1],c[2]);
  }
  for(i=0;i<N;i++){
    if(skSh(i))continue;
    j=(i+1)%N;
    var m=((i>>2)&1)?1:.78,c1=[T1[0]*m,T1[1]*m,T1[2]*m];
    for(s=-1;s<=1;s+=2){
      vt(i,s,1,c1);vt(i,s,0,B1);vt(j,s,1,c1);vt(j,s,0,B1);
      ind.push(v,v+1,v+2,v+1,v+3,v+2);v+=4;
    }
  }
  var g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  g.setIndex(ind);scene.add(new THREE.Mesh(g,vcMat));
})();

var gnd=new THREE.Mesh(new THREE.PlaneGeometry(8000,8000).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:CT.gndCol}));
gnd.position.y=-.2;scene.add(gnd);

/* ====== cuerpo sólido de rampa y aterrizaje + río de lava (solo pistas con salto) ====== */
var lavaMat=new THREE.MeshBasicMaterial({color:0xff4d00});
(function buildJump(){
  if(!HASJ)return;
  var pos=[],col=[],ind=[],v=0,C=[.22,.13,.1],C2=[.1,.06,.05];
  function vtx(i,o,y,c){pos.push(PX[i]+RX[i]*o,y,PZ[i]+RZ[i]*o);col.push(c[0],c[1],c[2]);}
  function qd(){ind.push(v,v+1,v+2,v+1,v+3,v+2);v+=4;}
  function side(i,s){var j=(i+1)%N,o=s*(HW+1.8);vtx(i,o,RY[i],C);vtx(i,o,-.2,C2);vtx(j,o,RY[j],C);vtx(j,o,-.2,C2);qd();}
  function face(i,y){vtx(i,-HW-1.8,y,C);vtx(i,-HW-1.8,-.2,C2);vtx(i,HW+1.8,y,C);vtx(i,HW+1.8,-.2,C2);qd();}
  var u,i;
  for(u=0;u<RL;u++){i=(JA-RL+u+N)%N;side(i,-1);side(i,1);}
  for(u=0;u<LL;u++){i=(JA+GN+u)%N;side(i,-1);side(i,1);}
  var JE=(JA+GN)%N;
  face(JA,RY[JA]);face(JE,RY[JE]);
  var g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  g.setIndex(ind);
  scene.add(new THREE.Mesh(g,vcMat));
  var mx=(PX[JA]+PX[JE])/2,mz=(PZ[JA]+PZ[JE])/2;
  var r=new THREE.Mesh(new THREE.PlaneGeometry(520,GN*DS+6).rotateX(-Math.PI/2),lavaMat);
  r.position.set(mx,-.05,mz);r.rotation.y=TA[JA];scene.add(r);
  var bg=new THREE.BoxGeometry(1,4.5,1),bm=new THREE.MeshBasicMaterial({color:0xff9800});
  [JA,JE].forEach(function(ii){
    for(var s=-1;s<=1;s+=2){
      var p=new THREE.Mesh(bg,bm);
      p.position.set(PX[ii]+RX[ii]*s*(HW+1),RY[ii]+2.2,PZ[ii]+RZ[ii]*s*(HW+1));scene.add(p);
    }
  });
})();

/* ====== túnel (sigue la altura) · paleta según pista ====== */
var TUNPAL=CT.id==='mina'
  ?{wall:[.30,.20,.11],dark:[.09,.06,.045],rib:[.50,.33,.16],ribTop:[.34,.22,.10],cork:[.08,.06,.05],glow:0xffb347}
  :{wall:[.5,.18,.05],dark:[.07,.05,.05],rib:[1,.45,.05],ribTop:[.7,.26,.04],cork:[.1,.06,.05],glow:0xff7a10};
(function buildTunnel(){
  if(CT.id==='mina')return;
  var pos=[],col=[],ind=[],v=0;
  var cnt=(TUN_E-TUN_S+N)%N;
  var CW=TUNPAL.wall,CD=TUNPAL.dark,RB=TUNPAL.rib,RT=TUNPAL.ribTop,CK=TUNPAL.cork;
  function prof(y,bot,top){
    return [[-HW-1,-.2,CK],[-HW-1,y,bot],[-HW-1,y+8.5,top],[HW+1,y+8.5,top],[HW+1,y,bot],[HW+1,-.2,CK]];
  }
  for(var q=0;q<cnt;q++){
    var i=(TUN_S+q)%N,j=(i+1)%N,rib=(q%6===0);
    var bot=rib?RB:CW,top=rib?RT:CD;
    var Pi=prof(RY[i],bot,top),Pj=prof(RY[j],bot,top);
    for(var seg=0;seg<5;seg++){
      var A=Pi[seg],B=Pi[seg+1],A2=Pj[seg],B2=Pj[seg+1];
      pos.push(PX[i]+RX[i]*A[0],A[1],PZ[i]+RZ[i]*A[0]);col.push(A[2][0],A[2][1],A[2][2]);
      pos.push(PX[i]+RX[i]*B[0],B[1],PZ[i]+RZ[i]*B[0]);col.push(B[2][0],B[2][1],B[2][2]);
      pos.push(PX[j]+RX[j]*A2[0],A2[1],PZ[j]+RZ[j]*A2[0]);col.push(A2[2][0],A2[2][1],A2[2][2]);
      pos.push(PX[j]+RX[j]*B2[0],B2[1],PZ[j]+RZ[j]*B2[0]);col.push(B2[2][0],B2[2][1],B2[2][2]);
      ind.push(v,v+1,v+2,v+1,v+3,v+2);v+=4;
    }
  }
  var g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  g.setIndex(ind);
  scene.add(new THREE.Mesh(g,vcMat));
  var rockM=new THREE.MeshLambertMaterial({color:0x2a1a14}),glowM=new THREE.MeshBasicMaterial({color:TUNPAL.glow});
  [TUN_S,(TUN_E+N-1)%N].forEach(function(ii){
    var g2=new THREE.Group();g2.position.set(PX[ii],0,PZ[ii]);g2.rotation.y=TA[ii];
    var ry=RY[ii],hp=ry+12.2;
    for(var s=-1;s<=1;s+=2){
      var p=new THREE.Mesh(new THREE.BoxGeometry(4,hp,4),rockM);p.position.set(s*(HW+2.2),hp/2-.2,0);g2.add(p);
    }
    var lt=new THREE.Mesh(new THREE.BoxGeometry(2*HW+9,3.2,4),rockM);lt.position.set(0,ry+10.4,0);g2.add(lt);
    var gl=new THREE.Mesh(new THREE.BoxGeometry(2*HW,.5,.6),glowM);gl.position.set(0,ry+8.6,-2.1);g2.add(gl);
    scene.add(g2);
  });
})();

/* ====== ayudas de colocación de decorado ====== */
/* distancia libre hasta la carretera (incluye el terraplén); <0 = demasiado cerca */
function clr(x,z){
  var m=1e9;
  for(var j=0;j<N;j+=3){var d=Math.hypot(x-PX[j],z-PZ[j])-(HW+8+.6*RY[j]);if(d<m)m=d;}
  return m;
}
function scatter(n,offA,offB,tries,fn){
  var k=0,t=0;
  while(k<n&&t<tries){
    t++;
    var ii=(Math.random()*N)|0;
    if(INTUN[ii]||((ii-(JA-RL-4)+N)%N)<RL+GN+LL+8)continue;
    var sd=Math.random()<.5?-1:1,off=HW+offA+.55*RY[ii]+Math.random()*(offB-offA);
    var x=PX[ii]+RX[ii]*sd*off,z=PZ[ii]+RZ[ii]*sd*off;
    if(clr(x,z)<0)continue;
    if(Math.hypot(x-VOL.x,z-VOL.z)<VOL.RB+30)continue;
    fn(x,z,k++);
  }
  return k;
}

/* ====== postes de borde y pilares de checkpoint (genéricos) ====== */
(function(){
  var cnt=0,i,s;
  for(i=0;i<N;i+=2)if(!GAPS[i]&&!GAPS[(i+1)%N]&&!INTUN[i])cnt+=2;
  var im=new THREE.InstancedMesh(new THREE.BoxGeometry(.9,2.4,.9),new THREE.MeshBasicMaterial({color:0xffffff}),cnt);
  var n=0,c=new THREE.Color();
  for(i=0;i<N;i+=2){
    if(GAPS[i]||GAPS[(i+1)%N]||INTUN[i])continue;
    var yb=RY[i];
    for(s=-1;s<=1;s+=2){
      dum.position.set(PX[i]+RX[i]*s*(HW+4),yb+1.2,PZ[i]+RZ[i]*s*(HW+4));dum.rotation.set(0,0,0);dum.scale.set(1,1,1);dum.updateMatrix();
      im.setMatrixAt(n,dum.matrix);c.setHex(((i/2)|0)%2?0xffffff:0xd32f2f);im.setColorAt(n,c);n++;
    }
  }
  im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;
  scene.add(im);

  /* pilares de checkpoint */
  var cp=new THREE.InstancedMesh(new THREE.BoxGeometry(1.2,8,1.2),new THREE.MeshBasicMaterial({color:0x2196f3}),GI.length*2);
  n=0;
  for(var g=1;g<GI.length;g++)for(var s2=-1;s2<=1;s2+=2){
    var gi=GI[g];dum.position.set(PX[gi]+RX[gi]*s2*(HW+2.8),RY[gi]+4,PZ[gi]+RZ[gi]*s2*(HW+2.8));dum.updateMatrix();cp.setMatrixAt(n++,dum.matrix);
  }
  cp.instanceMatrix.needsUpdate=true;scene.add(cp);
})();

/* ====== meta ====== */
function checker(){
  var c=document.createElement('canvas');c.width=64;c.height=16;var x=c.getContext('2d');
  for(var i=0;i<8;i++)for(var j=0;j<2;j++){x.fillStyle=((i+j)%2)?'#111':'#fff';x.fillRect(i*8,j*8,8,8);}
  var t=new THREE.CanvasTexture(c);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestFilter;return t;
}
(function(){
  var ln=new THREE.Mesh(new THREE.PlaneGeometry(2*HW,3).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:checker()}));
  ln.position.set(PX[0],RY[0]+.07,PZ[0]);ln.rotation.y=TA[0];scene.add(ln);
  var g=new THREE.Group();g.position.set(PX[0],RY[0],PZ[0]);g.rotation.y=TA[0];
  var pm=new THREE.MeshBasicMaterial({color:0xeeeeee});
  for(var s=-1;s<=1;s+=2){var p=new THREE.Mesh(new THREE.BoxGeometry(1.4,11,1.4),pm);p.position.set(s*(HW+2.5),5.5,0);g.add(p);}
  var b=new THREE.Mesh(new THREE.BoxGeometry(2*HW+5,3,.8),new THREE.MeshBasicMaterial({map:checker()}));
  b.position.set(0,10.5,0);g.add(b);scene.add(g);
})();

/* ====== ambiente (túnel y destello de erupción) ====== */
var volFlash=0;   /* lo escribe themes/caldera.js; vale 0 en pistas sin volcán */
var tf=0,cSky=new THREE.Color(CT.sky),cTun=new THREE.Color(0x0c0503),bgCol=new THREE.Color(CT.sky),cFlash=new THREE.Color(0xffd9a0);
var LT=CT.id==='mina'?{h:.55,d:.12}:{h:.95,d:.7};
var WOFF=CT.id==='mina'?2.4:4.4;   /* distancia de la pared invisible al borde */
function envUpd(dt,P){
  var tg=INTUN[P.idx]?1:0;
  tf+=(tg-tf)*Math.min(1,dt*(tg?6:4));
  bgCol.copy(cSky).lerp(cTun,tf);
  if(volFlash>.01)bgCol.lerp(cFlash,volFlash*.3*(1-tf));
  scene.fog.color.copy(bgCol);sceneBG.fog.color.copy(bgCol);
  renderer.setClearColor(bgCol,1);
  scene.fog.near=CT.fogNear+(16-CT.fogNear)*tf;
  scene.fog.far=CT.fogFar+(210-CT.fogFar)*tf;
  hemi.intensity=LT.h*(1-.65*tf);dl.intensity=LT.d*(1-.714*tf);
  tl.intensity=1.7*tf;tl.position.set(P.x,P.y+6,P.z);
}

/* ====== minimapa ====== */
var MM=$('mm'),mc=MM.getContext('2d'),mbg=document.createElement('canvas'),MS=1,minX0=0,minZ0=0,MPAD=12;
function mmx(x){return (x-minX0)*MS+MPAD}
function mmy(z){return (z-minZ0)*MS+MPAD}
(function initMinimap(){
  var minX=1e9,maxX=-1e9,minZ=1e9,maxZ=-1e9,i;
  for(i=0;i<N;i++){
    if(PX[i]<minX)minX=PX[i];if(PX[i]>maxX)maxX=PX[i];
    if(PZ[i]<minZ)minZ=PZ[i];if(PZ[i]>maxZ)maxZ=PZ[i];
  }
  minX0=minX;minZ0=minZ;
  var W=180,rx=maxX-minX,rz=maxZ-minZ;
  MS=(W-2*MPAD)/rx;
  var H=Math.round(rz*MS+2*MPAD);
  MM.width=mbg.width=W;MM.height=mbg.height=H;
  var g=mbg.getContext('2d');
  g.fillStyle='rgba(0,0,0,.5)';g.fillRect(0,0,W,H);
  g.lineJoin='round';g.lineCap='round';
  function path(a,b,st){
    g.beginPath();g.moveTo(mmx(PX[a%N]),mmy(PZ[a%N]));
    for(var q=a+st;q<=b;q+=st)g.lineTo(mmx(PX[q%N]),mmy(PZ[q%N]));
    g.lineTo(mmx(PX[b%N]),mmy(PZ[b%N]));g.stroke();
  }
  g.strokeStyle='#1a1a1a';g.lineWidth=7;path(0,N,2);
  g.strokeStyle='#b0b0b0';g.lineWidth=4.5;path(0,N,2);
  g.strokeStyle='#333333';g.lineWidth=4.5;
  if(CT.id!=='mina')path(TUN_S,TUN_S+((TUN_E-TUN_S+N)%N),2);
  if(HASJ){g.strokeStyle='#ff3d00';g.lineWidth=6;path(JA,JA+GN,1);}
  g.strokeStyle='#ff9800';g.lineWidth=4.5;
  for(var p=0;p<PADS.length;p++)path(PADS[p],PADS[p]+PADL,1);
  g.strokeStyle='#ffffff';g.lineWidth=3;g.lineCap='butt';
  var mw=HW+2;
  g.beginPath();g.moveTo(mmx(PX[0]+RX[0]*mw),mmy(PZ[0]+RZ[0]*mw));g.lineTo(mmx(PX[0]-RX[0]*mw),mmy(PZ[0]-RZ[0]*mw));g.stroke();
})();
function mmDot(k,r,lw){
  mc.beginPath();mc.arc(mmx(k.x),mmy(k.z),r,0,TAU);
  mc.fillStyle=k.col;mc.fill();mc.lineWidth=lw;mc.strokeStyle=k.isP?'#fff':'#000';mc.stroke();
}
function mmDraw(){
  mc.drawImage(mbg,0,0);
  for(var i=0;i<K.length;i++)if(!K[i].isP)mmDot(K[i],3.2,1.2);
  if(pl)mmDot(pl,5,2);
}