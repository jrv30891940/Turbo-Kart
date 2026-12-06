'use strict';
/* TURBO KARTS 3D · core.js — utilidades y parámetros globales */
var TK_VER='0.12';
var $=function(id){return document.getElementById(id)};
var TAU=Math.PI*2;
function wa(x){return Math.atan2(Math.sin(x),Math.cos(x))}
function cl(x,a,b){return x<a?a:x>b?b:x}
function ld(k,d){try{var v=localStorage.getItem(k);return v===null?d:v}catch(e){return d}}
function sv(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function li(k,d,mn,mx){var v=parseInt(ld(k,d),10);return isNaN(v)?d:cl(v,mn,mx)}
function fmt(t){
  t=Math.round(t*100)/100;
  const m=Math.floor(t/60), s=t-m*60;
  return m+':'+(s<10?'0':'')+s.toFixed(2);
}

var TUNE={MAXS:40,KMH:3.4,ACC:1.1,STEER:1.8,STEER_FALL:.3,SM_IN:8,SM_OUT:14,GRIP:30,BRAKE:60,SCRUB:.5,FOV_MAX:18,
  GRAV:20,COAST:.26,YAWSM:12,SLOPE:.55};
var NK=8;
var RESL=[144,240,360,480,540,720,1080],resI=li('tk3_res',1,0,RESL.length-1);
var LAPOPT=[1,2,3,5],lapI=li('tk3_lapi',0,0,LAPOPT.length-1);
var DIF=[['Fácil',.8],['Normal',.9],['Difícil',1]];
var CLS=[{s:.94,a:1.15,h:1.12},{s:1,a:1,h:1},{s:1.06,a:.88,h:.9}];
var CLN=['Ligero','Medio','Pesado'];
/* [nombre, clase, color, kit] · kit 1 = Kart Tormenta de Huesos */
var PIL=[['Max Vortex',0,'#ef6c00'],['Luna Rivas',0,'#43a047'],['Diesel Kane',2,'#1e88e5'],['Kira Solano',1,'#26c6da'],['Rex Ferrer',1,'#90a4ae'],['Nova Sterling',0,'#e53935'],['Iván Trueno',2,'#fdd835'],['Sasha Volkov',1,'#ec407a'],['Calavera',2,'#8e24aa',1]];