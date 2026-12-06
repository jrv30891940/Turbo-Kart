'use strict';
/* TURBO KARTS 3D · render.js — renderer, escenas, cámaras y luces */
var renderer;
try{renderer=new THREE.WebGLRenderer({canvas:$('c'),antialias:false,powerPreference:'high-performance'});}
catch(e){tkFatal('Tu navegador no pudo iniciar WebGL.');throw e;}
renderer.setPixelRatio(1);
renderer.autoClear=false;
renderer.setClearColor(CT.sky,1);
var scene=new THREE.Scene();
scene.fog=new THREE.Fog(CT.sky,CT.fogNear,CT.fogFar);
var cam=new THREE.PerspectiveCamera(62,1,1.5,800);
scene.add(cam);
/* escena de fondo (volcán): cámara propia con rango lejano */
var sceneBG=new THREE.Scene();
sceneBG.fog=new THREE.Fog(CT.sky,1800,5200);
var camBG=new THREE.PerspectiveCamera(62,1,20,6000);
function resize(){
  var W=innerWidth,H=innerHeight,sh=Math.min(W,H);
  var s=Math.min(RESL[resI]/sh,window.devicePixelRatio||1);
  var w=Math.max(2,Math.round(W*s)),h=Math.max(2,Math.round(H*s));
  renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();
}
addEventListener('resize',resize);addEventListener('orientationchange',function(){setTimeout(resize,200)});
resize();
function renderFrame(){
  if(camBG.fov!==cam.fov||camBG.aspect!==cam.aspect){camBG.fov=cam.fov;camBG.aspect=cam.aspect;camBG.updateProjectionMatrix();}
  camBG.position.copy(cam.position);camBG.quaternion.copy(cam.quaternion);
  renderer.clear();
  renderer.render(sceneBG,camBG);
  renderer.clearDepth();
  renderer.render(scene,cam);
}
var hemi=new THREE.HemisphereLight(0xffe2c4,0x442618,.95);scene.add(hemi);
var dl=new THREE.DirectionalLight(0xffffff,.7);dl.position.set(.5,1,.3);scene.add(dl);
var tl=new THREE.PointLight(0xff6a10,0,90);scene.add(tl);