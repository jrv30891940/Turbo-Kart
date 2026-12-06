'use strict';
/* TURBO KARTS 3D · physics.js — reaparición, física, colisiones, aspiración, IA y bucle de simulación */

/* ====== reaparición al caer en lava ====== */
function respawnLava(k){
  var si=GI[k.lastCp]||0;
  var d=(si-(JA-RL-3)+N)%N;
  if(HASJ&&d<=RL+GN+LL+6)si=(JA-RL-14+N)%N;
  if(!k.started)si=N-3;
  k.idx=si;k.prog=(k.started?(k.lap-1)*N+si:si-N);
  k.x=PX[si]+RX[si]*k.lane*.4;
  k.z=PZ[si]+RZ[si]*k.lane*.4;
  k.y=RY[si];k.gy=k.y;k.a=TA[si];
  k.vx=k.vy=k.vz=k.vf=0;k.air=false;k.bo=0;k.bp=0;k.st=0;k.yr=0;k.slip=0;k.pit=0;
  if(k.isP){tRace+=3.0;showMsg('+3s LAVA',1.6);}
}

/* ====== física ====== */
function near(k){
  var bj=0,bd=1e18,j;
  for(j=-6;j<=22;j++){
    var q=(k.idx+j+N)%N,dx=k.x-PX[q],dz=k.z-PZ[q],d=dx*dx+dz*dz;
    if(d<bd){bd=d;bj=j;}
  }
  var old=k.idx,ni=(old+bj+N)%N;k.idx=ni;k.prog+=bj;
  if(bj>0&&old>N*.5&&ni<N*.5){
    if(!k.started){k.started=true;k.gate=0;}
    else if(k.gate>=GI.length-1&&!k.fin){
      k.lap++;k.gate=0;k.lastCp=0;
      if(k.lap>LAPS){k.lap=LAPS;finish(k);}
      else if(k.isP)showMsg(k.lap===LAPS?'ÚLTIMA VUELTA':'VUELTA '+k.lap,1.4);
    }
  }
  var g=k.gate+1;
  if(g<GI.length&&!k.fin){
    var d2=(ni-GI[g]+N)%N;
    if(d2<25){k.gate=g;k.lastCp=g;}
  }
  k.lat=(k.x-PX[ni])*RX[ni]+(k.z-PZ[ni])*RZ[ni];
  var al=Math.abs(k.lat);
  k.off=al>HW+2.5;
  k.rum=al>HW-.3&&al<HW+2.5;
  k.inW=minaInLake(k);
  /* pared (postes / paredes del túnel) */
  var WALL=INTUN[ni]?HW-.8:HW+WOFF;
  if(al>WALL){
    var s=k.lat>0?1:-1,ex=al-WALL;
    k.x-=RX[ni]*s*ex;k.z-=RZ[ni]*s*ex;
    var vo=(k.vx*RX[ni]+k.vz*RZ[ni])*s;
    if(vo>0){
      k.vx-=RX[ni]*s*vo*1.3;k.vz-=RZ[ni]*s*vo*1.3;
      var lf=cl(.02*vo,0,.5)+.003;
      k.vx*=1-lf;k.vz*=1-lf;
      if(vo>4)k.hit=.3;
    }
    k.lat=s*WALL;
  }
  /* turbos (media anchura, cortos) */
  if(!k.air)for(var p=0;p<PADS.length;p++){
    var dd=(ni-PADS[p]+N)%N;
    if(dd<PADL&&al<HW*.5+1&&k.bo<1){k.bo=1.2;if(k.isP&&!k.fin)showMsg('¡TURBO!',.7);}
  }
}

function step(k,dt){
  var T=TUNE,c=k.cls;
  var sa=Math.sin(k.a),ca=Math.cos(k.a);
  var vf=k.vx*sa+k.vz*ca;
  if(k.hit>0)k.hit-=dt;
  if(k.bo>0)k.bo-=dt;

  /* suelo o aire */
  if(!k.air){
    var gr=gY(k);
    if(gr<-900)k.air=true;
    else{k.y=gr;k.vy=GSL*vf;k.gy=gr;}
  }
  if(k.air){
    k.vy-=T.GRAV*dt;k.y+=k.vy*dt;
    var g2=gY(k);
    k.gy=g2>-900?g2:-.05;
    if(g2>-900&&k.y<=g2){
      if(g2-k.y>1.6){respawnLava(k);return;}
      k.y=g2;k.air=false;k.vy=GSL*vf;
    }else if(k.y<-.9){respawnLava(k);return;}
    if(k.air){
      k.bp+=(0-k.bp)*Math.min(1,dt*10);
      k.st+=(0-k.st)*Math.min(1,dt*4);
      k.yr+=(0-k.yr)*Math.min(1,dt*4);
      k.vf=vf;
      k.x+=k.vx*dt;k.z+=k.vz*dt;
      near(k);return;
    }
  }

  var top=T.MAXS*c.s*(k.bo>0?1.3:1)*(1+.05*k.dr);
  /* pendiente: cuesta arriba frena, cuesta abajo acelera */
  vf-=T.SLOPE*T.GRAV*SLP[k.idx]*dt;
  if(k.inW)vf-=vf*.08*dt;   /* agua del lago: frenado mínimo */
  /* dirección suavizada */
  var raw=k.iS,rate=(Math.abs(raw)>Math.abs(k.st)&&raw*k.st>=0)?T.SM_IN:T.SM_OUT;
  k.st+=(raw-k.st)*Math.min(1,dt*rate);
  /* acelerador y freno */
  k.bp+=((k.iB?1:0)-k.bp)*Math.min(1,dt*10);
  var gas=k.iG&&!k.iB;
  if(gas){vf+=(top-vf)*.5*T.ACC*c.a*(k.bo>0?3:1)*(1+.5*k.dr)*dt;k.rt=0;}
  else if(k.iB){
    if(vf>1){vf=Math.max(0,vf-T.BRAKE*k.bp*dt);k.rt=0;}
    else{k.rt+=dt;if(k.rt>.25)vf=Math.max(-10,vf-18*dt);else vf*=Math.max(0,1-8*dt);}
  }else{
    vf-=vf*T.COAST*dt;k.rt=0;
    if(vf<0)vf=Math.min(0,vf+15*dt);
  }
  if(k.off){var lm=T.MAXS*c.s*.5;if(vf>lm)vf+=(lm-vf)*2.5*dt;}

  /* giro con subviraje e inercia */
  var sf=1-T.STEER_FALL*cl(Math.abs(vf)/T.MAXS,0,1);
  var yawT=-k.st*T.STEER*c.h*sf*cl(Math.abs(vf)/6,0,1)*(vf<-.5?-1:1)*(1+.15*k.bp);
  if(!gas&&!k.iB&&vf>12)yawT*=1.08;
  var grip=T.GRIP*c.h*(k.off?.65:1)*(1-.12*k.bp)*(1-.07*(gas?Math.abs(k.st):0));
  var need=Math.abs(yawT)*Math.abs(vf),slipT=0;
  if(need>grip){var ex=cl(need/grip-1,0,1);yawT*=(grip/need)*(1-.3*ex);slipT=ex;}
  k.slip+=(slipT-k.slip)*Math.min(1,dt*6);
  vf-=vf*T.SCRUB*k.slip*dt;
  k.yr+=(yawT-k.yr)*Math.min(1,dt*T.YAWSM*c.h);
  k.a+=k.yr*dt;
  var sa2=Math.sin(k.a),ca2=Math.cos(k.a);
  var vl=-k.vx*ca2+k.vz*sa2;
  vl*=Math.exp(-(k.off?6:9)*(1-.6*k.slip)*dt);
  k.vx=sa2*vf-ca2*vl;k.vz=ca2*vf+sa2*vl;
  k.vf=vf;
  k.x+=k.vx*dt;k.z+=k.vz*dt;
  near(k);
}

var CR=3.4,CR2=CR*CR;
function collide(){
  for(var i=0;i<K.length;i++)for(var j=i+1;j<K.length;j++){
    var a=K[i],b=K[j],dx=b.x-a.x,dz=b.z-a.z,d2=dx*dx+dz*dz;
    if(d2<CR2&&d2>1e-6&&Math.abs(a.y-b.y)<2.5){
      var d=Math.sqrt(d2),nx=dx/d,nz=dz/d,ov=(CR-d)*.5;
      a.x-=nx*ov;a.z-=nz*ov;b.x+=nx*ov;b.z+=nz*ov;
      var vn=(b.vx-a.vx)*nx+(b.vz-a.vz)*nz;
      if(vn<0){var jn=-1.3*vn*.5;a.vx-=nx*jn;a.vz-=nz*jn;b.vx+=nx*jn;b.vz+=nz*jn;}
    }
  }
}
/* aspiración: detrás de otro kart se gana velocidad */
function draft(){
  for(var i=0;i<K.length;i++){
    var a=K[i],best=0,sa=Math.sin(a.a),ca=Math.cos(a.a);
    for(var j=0;j<K.length;j++){
      if(i===j)continue;
      var b=K[j],dx=b.x-a.x,dz=b.z-a.z,f=dx*sa+dz*ca;
      if(f>3&&f<30){
        var l=Math.abs(-dx*ca+dz*sa);
        if(l<3.2){var q=1-f/30;if(q>best)best=q;}
      }
    }
    if(a.vf<15||a.air)best=0;
    a.dr+=(best-a.dr)*.1;
  }
}

/* ====== IA ====== */
function ai(k,dt){
  var idx=k.idx,vf=k.vf;
  var dj=(idx-(JA-RL-22)+N)%N,nearRamp=HASJ&&dj<=RL+GN+LL+24;   /* FIX: solo si la pista tiene salto */
  var lane=k.lane,edgeSlow=1;
  if(nearRamp){
    k.lane+=(0-k.lane)*Math.min(1,dt*4);lane=k.lane;
  }else{
    var edge=HW-2.5;
    if(k.lat>edge){lane=-2;edgeSlow=.85;}
    else if(k.lat<-edge){lane=2;edgeSlow=.85;}
  }
  var ah=4+Math.floor(Math.max(vf,0)*.07),j=(idx+ah)%N;
  var tx=PX[j]+RX[j]*lane,tz=PZ[j]+RZ[j]*lane;
  var err=wa(Math.atan2(tx-k.x,tz-k.z)-k.a);
  k.iS=cl(-err*2.2,-1,1);
  var dif=DIF[difI][1];
  var gap=cl((pl.prog-k.prog)/60,-1,1),rb=1+.05*gap;
  var vt=Math.min(TUNE.MAXS*k.cls.s*dif*rb,VB[(idx+3)%N]*Math.sqrt(k.cls.h)*(.6+.4*k.sk)*rb)*edgeSlow;
  if(nearRamp)vt=TUNE.MAXS*1.1;
  k.iG=vf<vt;k.iB=nearRamp?false:(vf>vt*1.05+1.5);
  if(state==='race'&&!k.isP&&Math.abs(vf)<2&&!k.air){
    k.stuck+=dt;
    if(k.stuck>2.5){var q=(k.idx+3)%N;k.x=PX[q]+RX[q]*k.lane*.3;k.z=PZ[q]+RZ[q]*k.lane*.3;k.a=TA[q];k.vx=k.vz=0;k.yr=0;k.stuck=0;}
  }else k.stuck=0;
}

/* ====== bucle de física ====== */
function sim(dt){
  if(state==='count'){
    cd-=dt;
    if(cd<=0){setS('race');tRace=0;showMsg('¡YA!',.8);}
    return;
  }
  tRace+=dt;
  var i,k;
  draft();
  for(i=0;i<K.length;i++){
    k=K[i];
    if(k.isP&&!k.fin){
      k.iG=!!(KEY.a||TI.a||MI.a||AUTO);
      k.iB=!!(KEY.b||TI.b||MI.b);
      k.iS=((KEY.r||TI.r||MI.r)?1:0)-((KEY.l||TI.l||MI.l)?1:0);
    }else ai(k,dt);
    step(k,dt);
  }
  collide();
  for(i=0;i<K.length;i++)minaHit(K[i]);
  if(state==='done'){doneT-=dt;if(doneT<=0)showRes();}
}