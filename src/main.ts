import { Engine, Scene, Vector3, Color3, Color4, HemisphericLight, DirectionalLight, ShadowGenerator, MeshBuilder, StandardMaterial, UniversalCamera, TransformNode, AbstractMesh, Mesh, Ray, KeyboardEventTypes, GlowLayer, ParticleSystem, Texture, Scalar } from "@babylonjs/core";
import "./style.css";

const $ = <T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const canvas=$<HTMLCanvasElement>("game");
const engine=new Engine(canvas,true,{stencil:true,antialias:true});
engine.setHardwareScalingLevel(Math.min(2,Math.max(1,window.devicePixelRatio/1.5)));
const scene=new Scene(engine);
scene.clearColor=new Color4(.027,.055,.095,1);
scene.collisionsEnabled=false;
const sky=new HemisphericLight("sky",new Vector3(0,1,0),scene);
sky.intensity=.85;sky.diffuse=new Color3(.61,.78,1);sky.groundColor=new Color3(.16,.2,.24);
const sun=new DirectionalLight("sun",new Vector3(-.6,-1,.5),scene);
sun.position=new Vector3(20,35,-24);sun.intensity=1.5;
const shadows=new ShadowGenerator(1024,sun);
shadows.useBlurExponentialShadowMap=true;shadows.blurKernel=16;
const glow=new GlowLayer("emissive",scene);glow.intensity=.35;
const mat=(name:string,color:Color3,emissive?:Color3)=>{const m=new StandardMaterial(name,scene);m.diffuseColor=color;m.specularColor=new Color3(.16,.21,.28);if(emissive)m.emissiveColor=emissive;return m};
const concrete=mat("concrete",new Color3(.22,.28,.32)),road=mat("road",new Color3(.105,.135,.17)),metal=mat("metal",new Color3(.2,.27,.34)),armor=mat("soldier armor",new Color3(.13,.26,.31)),skin=mat("visor",new Color3(.12,.45,.65),new Color3(.02,.15,.24)),enemyMat=mat("enemy metal",new Color3(.32,.35,.4)),enemyDark=mat("enemy dark",new Color3(.13,.16,.22)),red=mat("red sensors",new Color3(.9,.06,.04),new Color3(1,.035,.015)),orange=mat("beacon",new Color3(.8,.23,.03),new Color3(.85,.17,.025));
const ground=MeshBuilder.CreateGround("ground",{width:125,height:125},scene);ground.material=concrete;ground.receiveShadows=true;
const centerRoad=MeshBuilder.CreateGround("main road",{width:18,height:125},scene);centerRoad.position.y=.012;centerRoad.material=road;
const crossRoad=MeshBuilder.CreateGround("cross road",{width:125,height:15},scene);crossRoad.position.y=.017;crossRoad.material=road;
const blockers:{x:number,z:number,w:number,d:number}[]=[];
function box(name:string,x:number,y:number,z:number,w:number,h:number,d:number,material:StandardMaterial,cast=true){const b=MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);b.position.set(x,y,z);b.material=material;if(cast)shadows.addShadowCaster(b);return b}
for(let i=-5;i<=5;i++){if(i===0)continue;
 for(const side of [-1,1]){
 const x=side*(17+Math.abs((i*7)%8));const z=i*11;
 const h=7+Math.abs((i*13)%17);
 box("ruined building",x,h/2,z,9,h,8,concrete);
 blockers.push({x,z,w:11,d:10});
 for(let j=1;j<Math.min(6,h/3);j++)for(let k=-1;k<=1;k++){
 const windowMesh=box("window",x+k*2.6,j*2.6,z-(side>0?4.05:-4.05),1.3,1.4,.08,enemyDark,false);
 windowMesh.material=j%3===0?orange:enemyDark;
 }
 }
}
for(let i=0;i<24;i++){const z=-58+i*5;box("road line",0,.027,z,.18,.02,2.2,concrete,false)}
for(let i=0;i<36;i++){const x=(Math.sin(i*17.13)*53),z=(Math.cos(i*9.71)*53);if(Math.abs(x)<11||Math.abs(z)<9)continue;
 const debris=box("debris",x,.3,z,1+(i%4),.6,1+(i%3),metal);debris.rotation.y=i*1.2}
const camera=new UniversalCamera("TPS",new Vector3(0,5,-10),scene);camera.minZ=.1;camera.fov=.93;
scene.activeCamera=camera;
const playerRoot=new TransformNode("soldier",scene);playerRoot.position.set(0,0,0);
const playerParts:Mesh[]=[];
function part(name:string,parent:TransformNode,x:number,y:number,z:number,w:number,h:number,d:number,m:StandardMaterial){const p=box(name,x,y,z,w,h,d,m);p.parent=parent;playerParts.push(p);return p}
part("torso",playerRoot,0,1.3,0,.8,1.05,.48,armor);
part("helmet",playerRoot,0,2.11,0,.49,.48,.49,metal);
part("visor",playerRoot,0,2.15,.265,.39,.17,.05,skin);
for(const s of [-1,1]){part("arm",playerRoot,s*.54,1.37,.23,.27,.83,.3,armor);part("leg",playerRoot,s*.22,.5,0,.31,1,.36,metal)}
part("rifle",playerRoot,.2,1.39,.64,.18,.19,1.2,enemyDark);
const enemies:{root:TransformNode;parts:Mesh[];hp:number;speed:number;attack:number;type:number;alive:boolean}[]=[];
function robot(x:number,z:number,type:number){const root=new TransformNode("combat robot",scene);root.position.set(x,0,z);const parts:Mesh[]=[];
const rb=(name:string,x:number,y:number,z:number,w:number,h:number,d:number,m:StandardMaterial)=>{const b=box(name,x,y,z,w,h,d,m);b.parent=root;parts.push(b);return b};
const scale=type===2?1.55:type===1?.83:1;root.scaling.setAll(scale);
rb("robot body",0,1.25,0,.93,.95,.6,enemyMat);rb("head",0,2,0,.68,.48,.55,enemyDark);
rb("robot eyes",0,2.04,.295,.47,.12,.06,red);
for(const side of [-1,1]){rb("robot arm",side*.67,1.25,.04,.31,.9,.34,enemyDark);rb("robot leg",side*.26,.52,0,.34,1,.37,enemyMat)}
if(type===2){rb("heavy cannon",.82,1.43,.5,.33,.32,1.5,metal);rb("heavy core",0,1.25,.34,.23,.23,.08,red)}
const e={root,parts,hp:type===2?170:type===1?55:90,speed:type===2?1.7:type===1?3.3:2.35,attack:0,type,alive:true};enemies.push(e);return e}
let gameState:"menu"|"playing"|"paused"|"dead"="menu";
let health=100,ammo=30,reserve=180,kills=0,score=0,wave=1,fireTimer=0,reloadTimer=0,spawnTimer=0,yaw=0,pitch=.3,sprint=false;
const keys=new Set<string>();const move={x:0,y:0};let touchFiring=false,joystickPointer=-1,aimPointer=-1,lastAim={x:0,y:0};
function toast(t:string){$("toast").textContent=t;window.setTimeout(()=>{if($("toast").textContent===t)$("toast").textContent=""},1800)}
function updateUI(){$("wave").textContent="WAVE "+wave;$("kills").textContent="KILLS "+kills;$("score").textContent="SCORE "+score;$("healthText").textContent=Math.ceil(health)+" / 100";$("healthFill").style.width=health+"%";$("ammo").innerHTML=ammo+' <small>/ '+reserve+'</small>';$("reloadStatus").textContent=reloadTimer>0?"RELOADING...":""}
function spawnWave(){const count=Math.min(5+wave*2,24);for(let i=0;i<count;i++){const a=(Math.PI*2*i/count)+Math.random()*.5,d=22+Math.random()*17;robot(playerRoot.position.x+Math.sin(a)*d,playerRoot.position.z+Math.cos(a)*d,wave>=3&&i%7===0?2:i%3===0?1:0)}toast("WAVE "+wave+" // INCOMING HOSTILES")}
function start(){for(const e of enemies){e.parts.forEach(p=>p.dispose());e.root.dispose()}enemies.length=0;health=100;ammo=30;reserve=180;kills=0;score=0;wave=1;spawnTimer=0;fireTimer=0;reloadTimer=0;playerRoot.position.set(0,0,0);yaw=0;pitch=.3;keys.clear();move.x=0;move.y=0;gameState="playing";$("menu").classList.add("hidden");$("start").textContent="RESUME";spawnWave();updateUI();if(matchMedia("(pointer:fine)").matches)canvas.requestPointerLock?.()}
function pause(){if(gameState==="playing"){gameState="paused";$("menu").classList.remove("hidden");$("start").textContent="RESUME GAME";$("menu").querySelector("h1")!.innerHTML='GAME <em>PAUSED</em>';document.exitPointerLock?.()}else if(gameState==="paused"){gameState="playing";$("menu").classList.add("hidden");if(matchMedia("(pointer:fine)").matches)canvas.requestPointerLock?.()}}
function reload(){if(reloadTimer>0||ammo===30||reserve<=0||gameState!=="playing")return;reloadTimer=1.5;toast("RELOADING")}
function shoot(){if(gameState!=="playing"||fireTimer>0||reloadTimer>0)return;if(ammo<=0){reload();return}ammo--;fireTimer=.11;
const origin=playerRoot.position.add(new Vector3(0,1.55,0));
const dir=new Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
const ray=new Ray(origin,dir,65);
let hitTarget:typeof enemies[number]|undefined;let hitDistance=Infinity;
for(const e of enemies){if(!e.alive)continue;const radius=e.type===2?1.7:1.05;const center=e.root.position.add(new Vector3(0,1.3*(e.type===2?1.55:1),0));const along=Vector3.Dot(center.subtract(origin),dir);if(along<0||along>65)continue;const near=origin.add(dir.scale(along));if(Vector3.Distance(near,center)<radius&&along<hitDistance){hitTarget=e;hitDistance=along}}
if(hitTarget){hitTarget.hp-=34;const flash=MeshBuilder.CreateSphere("impact",{diameter:.25},scene);flash.position=origin.add(dir.scale(hitDistance));flash.material=orange;setTimeout(()=>flash.dispose(),75);if(hitTarget.hp<=0){hitTarget.alive=false;kills++;score+=hitTarget.type===2?250:100;hitTarget.parts.forEach(p=>p.dispose());hitTarget.root.dispose();toast("+ "+(hitTarget.type===2?250:100)+" // ROBOT DESTROYED")}}
updateUI()}
function collides(x:number,z:number){if(Math.abs(x)>59||Math.abs(z)>59)return true;return blockers.some(b=>Math.abs(x-b.x)<b.w/2+.5&&Math.abs(z-b.z)<b.d/2+.5)}
window.addEventListener("keydown",e=>{keys.add(e.code);if(["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.code))e.preventDefault();if(e.code==="KeyR")reload();if(e.code==="Escape")pause()});
window.addEventListener("keyup",e=>keys.delete(e.code));
canvas.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse"&&gameState==="playing"){if(document.pointerLockElement!==canvas)canvas.requestPointerLock?.();else shoot()}});
window.addEventListener("mousemove",e=>{if(document.pointerLockElement===canvas&&gameState==="playing"){yaw+=e.movementX*.0025;pitch=Scalar.Clamp(pitch-e.movementY*.002,-.45,.8)}});
$("start").addEventListener("click",()=>{if(gameState==="paused"){gameState="playing";$("menu").classList.add("hidden");if(matchMedia("(pointer:fine)").matches)canvas.requestPointerLock?.()}else start()});
$("pause").addEventListener("click",pause);
$("reload").addEventListener("pointerdown",e=>{e.preventDefault();reload()});
$("fire").addEventListener("pointerdown",e=>{e.preventDefault();touchFiring=true;shoot()});
for(const ev of ["pointerup","pointercancel","pointerleave"])$("fire").addEventListener(ev,()=>touchFiring=false);
$("sprint").addEventListener("pointerdown",()=>sprint=true);
for(const ev of ["pointerup","pointercancel","pointerleave"])$("sprint").addEventListener(ev,()=>sprint=false);
$("aim").addEventListener("pointerdown",()=>{pitch=0});
const stick=$("stick"),joy=$("joystick");
function moveStick(e:PointerEvent){const rect=joy.getBoundingClientRect();const dx=e.clientX-(rect.left+rect.width/2),dy=e.clientY-(rect.top+rect.height/2),l=Math.max(1,Math.hypot(dx,dy)),a=Math.min(42,l);move.x=dx/l*a/42;move.y=-dy/l*a/42;stick.style.transform='translate('+(move.x*42)+'px,'+(-move.y*42)+'px)'}
joy.addEventListener("pointerdown",e=>{joystickPointer=e.pointerId;joy.setPointerCapture(e.pointerId);moveStick(e)});
joy.addEventListener("pointermove",e=>{if(e.pointerId===joystickPointer)moveStick(e)});
function releaseStick(e:PointerEvent){if(e.pointerId!==joystickPointer)return;joystickPointer=-1;move.x=move.y=0;stick.style.transform=""}
joy.addEventListener("pointerup",releaseStick);joy.addEventListener("pointercancel",releaseStick);
canvas.addEventListener("pointerdown",e=>{if(e.pointerType!=="touch"||e.clientX<window.innerWidth*.38)return;aimPointer=e.pointerId;lastAim={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener("pointermove",e=>{if(e.pointerId!==aimPointer||gameState!=="playing")return;yaw+=(e.clientX-lastAim.x)*.008;pitch=Scalar.Clamp(pitch-(e.clientY-lastAim.y)*.006,-.45,.8);lastAim={x:e.clientX,y:e.clientY}});
canvas.addEventListener("pointerup",e=>{if(e.pointerId===aimPointer)aimPointer=-1});
canvas.addEventListener("pointercancel",e=>{if(e.pointerId===aimPointer)aimPointer=-1});
function tick(dt:number){if(gameState!=="playing")return;
fireTimer=Math.max(0,fireTimer-dt);if(reloadTimer>0){reloadTimer=Math.max(0,reloadTimer-dt);if(reloadTimer===0){const n=Math.min(30-ammo,reserve);ammo+=n;reserve-=n}}
if(touchFiring||keys.has("Space"))shoot();
let forward=(keys.has("KeyW")||keys.has("ArrowUp")?1:0)-(keys.has("KeyS")||keys.has("ArrowDown")?1:0)+move.y;
let sideways=(keys.has("KeyD")||keys.has("ArrowRight")?1:0)-(keys.has("KeyA")||keys.has("ArrowLeft")?1:0)+move.x;
const size=Math.hypot(forward,sideways);if(size>1){forward/=size;sideways/=size}
const speed=(keys.has("ShiftLeft")||keys.has("ShiftRight")||sprint?8.1:5.3)*dt;
const dx=(Math.sin(yaw)*forward+Math.cos(yaw)*sideways)*speed,dz=(Math.cos(yaw)*forward-Math.sin(yaw)*sideways)*speed;
if(!collides(playerRoot.position.x+dx,playerRoot.position.z))playerRoot.position.x+=dx;
if(!collides(playerRoot.position.x,playerRoot.position.z+dz))playerRoot.position.z+=dz;
playerRoot.rotation.y=yaw;
const back=new Vector3(-Math.sin(yaw)*6.4,3.6+pitch*3.2,-Math.cos(yaw)*6.4);
const goal=playerRoot.position.add(back);camera.position=Vector3.Lerp(camera.position,goal,Math.min(1,dt*8));
camera.setTarget(playerRoot.position.add(new Vector3(Math.sin(yaw)*9,1.45+Math.sin(pitch)*9,Math.cos(yaw)*9)));
for(const e of enemies){if(!e.alive)continue;const delta=playerRoot.position.subtract(e.root.position),dist=delta.length();
if(dist>1.7){const moveStep=e.speed*dt;if(dist>0){const dir=delta.scale(1/dist),nx=e.root.position.x+dir.x*moveStep,nz=e.root.position.z+dir.z*moveStep;if(!collides(nx,nz)){e.root.position.x=nx;e.root.position.z=nz}}}
e.root.rotation.y=Math.atan2(delta.x,delta.z);e.attack-=dt;if(dist<2.3&&e.attack<=0){health=Math.max(0,health-(e.type===2?24:11));e.attack=1.15;if(health===0){gameState="dead";$("menu").classList.remove("hidden");$("menu").querySelector("h1")!.innerHTML='MISSION <em>FAILED</em>';$("start").textContent="REDEPLOY SOLDIER";document.exitPointerLock?.()}}}
if(enemies.every(e=>!e.alive)){spawnTimer+=dt;if(spawnTimer>2.6){wave++;spawnTimer=0;health=Math.min(100,health+25);reserve+=90;spawnWave()}}
updateUI()}
engine.runRenderLoop(()=>{tick(Math.min(engine.getDeltaTime()/1000,.05));scene.render()});
window.addEventListener("resize",()=>engine.resize());
updateUI();
