import { Engine, Scene, Vector3, Color3, Color4, HemisphericLight, DirectionalLight, ShadowGenerator, MeshBuilder, StandardMaterial, UniversalCamera, TransformNode, AbstractMesh, Mesh, Ray, KeyboardEventTypes, GlowLayer, ParticleSystem, Texture, Scalar, DynamicTexture } from "@babylonjs/core";
import "./style.css";
import { GameModels } from "./models";

const $ = <T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const canvas=$<HTMLCanvasElement>("game");
const engine=new Engine(canvas,true,{stencil:true,antialias:true});
engine.setHardwareScalingLevel(Math.min(2,Math.max(1,window.devicePixelRatio/1.5)));
const scene=new Scene(engine);
scene.clearColor=new Color4(.49,.40,.34,1);
scene.collisionsEnabled=false; scene.fogMode=Scene.FOGMODE_EXP2; scene.fogDensity=.012; scene.fogColor=new Color3(.49,.40,.34);
const sky=new HemisphericLight("sky",new Vector3(0,1,0),scene);
sky.intensity=.85;sky.diffuse=new Color3(.61,.78,1);sky.groundColor=new Color3(.16,.2,.24);
const sun=new DirectionalLight("sun",new Vector3(-.6,-1,.5),scene);
sun.position=new Vector3(20,35,-24);sun.intensity=2.0;sun.diffuse=new Color3(1,.77,.51);
const shadows=new ShadowGenerator(1024,sun);
shadows.useBlurExponentialShadowMap=true;shadows.blurKernel=16;
const models=new GameModels(scene,shadows);
const glow=new GlowLayer("emissive",scene);glow.intensity=.35;
const mat=(name:string,color:Color3,emissive?:Color3)=>{const m=new StandardMaterial(name,scene);m.diffuseColor=color;m.specularColor=new Color3(.16,.21,.28);if(emissive)m.emissiveColor=emissive;return m};
const concrete=mat("concrete",new Color3(.22,.28,.32)),road=mat("road",new Color3(.105,.135,.17)),metal=mat("metal",new Color3(.2,.27,.34)),armor=mat("soldier armor",new Color3(.13,.26,.31)),skin=mat("visor",new Color3(.12,.45,.65),new Color3(.02,.15,.24)),enemyMat=mat("enemy metal",new Color3(.32,.35,.4)),enemyDark=mat("enemy dark",new Color3(.13,.16,.22)),red=mat("red sensors",new Color3(.9,.06,.04),new Color3(1,.035,.015)),orange=mat("beacon",new Color3(.8,.23,.03),new Color3(.85,.17,.025));
function weather(m:StandardMaterial,base:string){const t=new DynamicTexture(m.name+" weather",{width:256,height:256},scene,false);const c=t.getContext();c.fillStyle=base;c.fillRect(0,0,256,256);for(let i=0;i<3500;i++){const x=Math.random()*256,y=Math.random()*256;c.fillStyle=i%2?"rgba(0,0,0,.13)":"rgba(255,255,255,.10)";c.fillRect(x,y,2+Math.random()*7,1+Math.random()*4)}for(let i=0;i<30;i++){c.strokeStyle="rgba(20,15,12,.35)";c.beginPath();c.moveTo(Math.random()*256,Math.random()*256);c.lineTo(Math.random()*256,Math.random()*256);c.stroke()}t.update();m.diffuseTexture=t;m.diffuseColor=Color3.White();}weather(concrete,"#77736a");weather(road,"#454748");weather(metal,"#58616a");
const ground=MeshBuilder.CreateGround("ground",{width:125,height:125},scene);ground.material=concrete;ground.receiveShadows=true;
const centerRoad=MeshBuilder.CreateGround("main road",{width:18,height:125},scene);centerRoad.position.y=.012;centerRoad.material=road;centerRoad.receiveShadows=true;
const crossRoad=MeshBuilder.CreateGround("cross road",{width:125,height:15},scene);crossRoad.position.y=.017;crossRoad.material=road;crossRoad.receiveShadows=true;
const blockers:{x:number,z:number,w:number,d:number}[]=[];
function box(name:string,x:number,y:number,z:number,w:number,h:number,d:number,material:StandardMaterial,cast=true){const b=MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);b.position.set(x,y,z);b.material=material;if(cast)shadows.addShadowCaster(b);return b}
for(let i=-5;i<=5;i++){if(i===0)continue;
 for(const side of [-1,1]){
 const x=side*(17+Math.abs((i*7)%8));const z=i*11;
 const h=7+Math.abs((i*13)%17);
 box("ruined building",x,h/2,z,9,h,8,concrete);
 blockers.push({x,z,w:11,d:10});
 for(let j=1;j<h/3;j++){box("floor ledge",x,j*3,z,9.3,.18,8.3,metal,false);for(let k=-1;k<=1;k++){box("street facing window",x-side*4.53,j*3,z+k*2.4,.09,1.7,1.45,enemyDark,false)}}
 for(let k=0;k<3;k++){box("broken rooftop",x-3+k*3,h+.45+(k%2)*.5,z,1.2,1.3,7,concrete,false)}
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
const cloth=mat("tactical fabric",new Color3(.19,.20,.16)),face=mat("skin",new Color3(.49,.32,.22)),black=mat("rubber",new Color3(.055,.06,.065));
function rounded(name:string,parent:TransformNode,x:number,y:number,z:number,w:number,h:number,d:number,m:StandardMaterial){const p=MeshBuilder.CreateSphere(name,{diameter:1,segments:12},scene);p.scaling.set(w,h,d);p.parent=parent;p.position.set(x,y,z);p.material=m;shadows.addShadowCaster(p);return p}
playerParts.push(rounded("body",playerRoot,0,1.37,0,.72,.86,.46,cloth),rounded("head",playerRoot,0,2.04,0,.36,.45,.36,face),rounded("helmet",playerRoot,0,2.17,-.025,.43,.31,.43,metal));
part("vest",playerRoot,0,1.45,.21,.62,.61,.19,armor);
part("backpack",playerRoot,0,1.45,-.31,.58,.65,.28,black);
for(const x of [-.19,.19]){part("backpack light",playerRoot,x,1.48,-.46,.06,.36,.03,skin);part("pouch",playerRoot,x,1.12,.28,.16,.21,.14,metal)}
const legs:Mesh[]=[];
for(const side of [-1,1]){playerParts.push(rounded("shoulder",playerRoot,side*.39,1.62,0,.34,.35,.36,armor),rounded("upper arm",playerRoot,side*.43,1.43,.12,.24,.45,.25,cloth),rounded("forearm",playerRoot,side*.36,1.35,.43,.22,.25,.46,armor));legs.push(rounded("leg",playerRoot,side*.19,.65,0,.32,.96,.34,cloth));playerParts.push(legs[legs.length-1]);part("boot",playerRoot,side*.19,.15,.07,.29,.28,.47,black)}
part("rifle receiver",playerRoot,.32,1.42,.58,.16,.22,.63,enemyDark);part("rifle barrel",playerRoot,.32,1.45,1.06,.065,.065,.54,metal);part("magazine",playerRoot,.32,1.23,.58,.12,.28,.17,black);
type Visual=ReturnType<GameModels["attach"]>;
let soldierVisual:Visual;
const enemies:{root:TransformNode;parts:Mesh[];hp:number;speed:number;attack:number;type:number;alive:boolean;visual:Visual}[]=[];
function robot(x:number,z:number,type:number){const root=new TransformNode("combat robot",scene);root.position.set(x,0,z);const parts:Mesh[]=[];
const rb=(name:string,x:number,y:number,z:number,w:number,h:number,d:number,m:StandardMaterial)=>{const b=box(name,x,y,z,w,h,d,m);b.parent=root;parts.push(b);return b};
const scale=type===3?3.2:type===2?1.55:type===1?.83:1;root.scaling.setAll(scale);
rb("robot body",0,1.25,0,.75,.79,.5,enemyMat);parts.push(rounded("chest armor",root,0,1.46,.14,.94,.58,.64,enemyMat));rb("glowing reactor",0,1.42,.48,.19,.21,.05,red);rb("head",0,2,0,.68,.48,.55,enemyDark);
rb("robot eyes",0,2.04,.295,.47,.12,.06,red);
for(const side of [-1,1]){parts.push(rounded("shoulder armor",root,side*.56,1.62,0,.43,.4,.45,enemyMat));rb("robot arm",side*.67,1.25,.04,.25,.73,.27,enemyDark);parts.push(rounded("knee joint",root,side*.26,.62,.15,.34,.34,.34,enemyDark));rb("robot leg",side*.26,.52,0,.34,1,.37,enemyMat)}
if(type===2){rb("heavy cannon",.82,1.43,.5,.33,.32,1.5,metal);rb("heavy core",0,1.25,.34,.23,.23,.08,red)}
const visual=models.attach("robot",root,parts,2.2);const e={root,parts,hp:type===3?650:type===2?170:type===1?55:90,speed:type===3?1.2:type===2?1.7:type===1?3.3:2.35,attack:0,type,alive:true,visual};enemies.push(e);return e}
let gameState:"menu"|"playing"|"paused"|"dead"="menu";
let heldFire=false,firstPerson=false;let health=100,ammo=30,reserve=180,kills=0,score=0,wave=1,fireTimer=0,reloadTimer=0,spawnTimer=0,yaw=0,pitch=0,sprint=false;
const keys=new Set<string>();const move={x:0,y:0};let touchFiring=false,joystickPointer=-1,aimPointer=-1,lastAim={x:0,y:0};
function toast(t:string){$("toast").textContent=t;window.setTimeout(()=>{if($("toast").textContent===t)$("toast").textContent=""},1800)}
function updateUI(){$("wave").textContent="WAVE "+wave;$("kills").textContent="KILLS "+kills;$("score").textContent="SCORE "+score;$("healthText").textContent=Math.ceil(health)+" / 100";$("healthFill").style.width=health+"%";$("ammo").innerHTML=ammo+' <small>/ '+reserve+'</small>';$("reloadStatus").textContent=reloadTimer>0?"RELOADING...":""}
function spawnWave(){
 for(let i=enemies.length-1;i>=0;i--)if(!enemies[i].alive)enemies.splice(i,1);
 const count=Math.min(5+wave*2,20);for(let i=0;i<count;i++){
 let x=0,z=0,found=false;
 for(let t=0;t<60;t++){const a=Math.random()*Math.PI*2,d=18+Math.random()*23;x=playerRoot.position.x+Math.sin(a)*d;z=playerRoot.position.z+Math.cos(a)*d;if(!collides(x,z)&&enemies.every(e=>Vector3.Distance(e.root.position,new Vector3(x,0,z))>3)){found=true;break}}
 if(found)robot(x,z,wave%5===0&&i===0?3:wave>=2&&i%6===0?2:i%3===0?1:0)
 }
 if(!enemies.some(e=>e.alive))robot(0,playerRoot.position.z>0?-20:20,0);
 toast(wave%5===0?"BOSS WAVE "+wave:"WAVE "+wave+" // INCOMING HOSTILES")
}
function start(){for(const e of enemies){if(e.alive){e.visual?.dispose();e.parts.forEach(p=>p.dispose());e.root.dispose()}}enemies.length=0;health=100;ammo=30;reserve=180;kills=0;score=0;wave=1;spawnTimer=0;fireTimer=0;reloadTimer=0;playerRoot.position.set(0,0,0);yaw=0;pitch=0;keys.clear();heldFire=false;touchFiring=false;move.x=0;move.y=0;gameState="playing";$("menu").classList.add("hidden");$("start").textContent="RESUME";spawnWave();updateUI();if(matchMedia("(pointer:fine)").matches)canvas.requestPointerLock?.()}
function pause(){if(gameState==="playing"){gameState="paused";$("menu").classList.remove("hidden");$("start").textContent="RESUME GAME";$("menu").querySelector("h1")!.innerHTML='GAME <em>PAUSED</em>';document.exitPointerLock?.()}else if(gameState==="paused"){gameState="playing";$("menu").classList.add("hidden");if(matchMedia("(pointer:fine)").matches)canvas.requestPointerLock?.()}}
function reload(){if(reloadTimer>0||ammo===30||reserve<=0||gameState!=="playing")return;reloadTimer=1.5;toast("RELOADING")}
function shoot(){if(gameState!=="playing"||fireTimer>0||reloadTimer>0)return;if(ammo<=0){reload();return}ammo--;fireTimer=.11;
const origin=playerRoot.position.add(new Vector3(0,1.55,0));
const aimRay=camera.getForwardRay(65);const aimPoint=aimRay.origin.add(aimRay.direction.scale(35));
const dir=aimPoint.subtract(origin).normalize();
const tracer=MeshBuilder.CreateLines("tracer",{points:[origin,origin.add(dir.scale(22))]},scene);tracer.color=new Color3(1,.67,.18);setTimeout(()=>tracer.dispose(),55);
let hitTarget:typeof enemies[number]|undefined;let hitDistance=Infinity;
for(const e of enemies){if(!e.alive)continue;const radius=e.type===3?3.4:e.type===2?1.7:1.05;const center=e.root.position.add(new Vector3(0,1.3*(e.type===3?3.2:e.type===2?1.55:1),0));const along=Vector3.Dot(center.subtract(origin),dir);if(along<0||along>65)continue;const near=origin.add(dir.scale(along));if(Vector3.Distance(near,center)<radius&&along<hitDistance){hitTarget=e;hitDistance=along}}
if(hitTarget&&!blockers.some(b=>{for(let d=0;d<hitDistance;d+=.5){const p=origin.add(dir.scale(d));if(p.y<6&&Math.abs(p.x-b.x)<b.w/2&&Math.abs(p.z-b.z)<b.d/2)return true}return false})){hitTarget.hp-=34;const flash=MeshBuilder.CreateSphere("impact",{diameter:.25},scene);flash.position=origin.add(dir.scale(hitDistance));flash.material=orange;setTimeout(()=>flash.dispose(),75);if(hitTarget.hp<=0){hitTarget.alive=false;kills++;score+=hitTarget.type===2?250:100;hitTarget.visual?.dispose();hitTarget.parts.forEach(p=>p.dispose());hitTarget.root.dispose();toast("+ "+(hitTarget.type===2?250:100)+" // ROBOT DESTROYED")}}
updateUI()}
function collides(x:number,z:number){if(Math.abs(x)>59||Math.abs(z)>59)return true;return blockers.some(b=>Math.abs(x-b.x)<b.w/2+.5&&Math.abs(z-b.z)<b.d/2+.5)}
window.addEventListener("keydown",e=>{keys.add(e.code);if(["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.code))e.preventDefault();if(e.code==="KeyR")reload();if(e.code==="Escape")pause();if(e.code==="KeyV"&&!e.repeat){firstPerson=!firstPerson;applyCameraMode()}});
window.addEventListener("keyup",e=>keys.delete(e.code));
canvas.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse"&&gameState==="playing"){if(document.pointerLockElement!==canvas)canvas.requestPointerLock?.();else{heldFire=true;shoot()}}});
window.addEventListener("pointerup",()=>heldFire=false);window.addEventListener("blur",()=>{heldFire=false;touchFiring=false;keys.clear();if(gameState==="playing")pause()});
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
if(heldFire||touchFiring||keys.has("Space"))shoot();
let forward=(keys.has("KeyW")||keys.has("ArrowUp")?1:0)-(keys.has("KeyS")||keys.has("ArrowDown")?1:0)+move.y;
let sideways=(keys.has("KeyD")||keys.has("ArrowRight")?1:0)-(keys.has("KeyA")||keys.has("ArrowLeft")?1:0)+move.x;
const size=Math.hypot(forward,sideways);if(size>1){forward/=size;sideways/=size}
const speed=(keys.has("ShiftLeft")||keys.has("ShiftRight")||sprint?8.1:5.3)*dt;
const dx=(Math.sin(yaw)*forward+Math.cos(yaw)*sideways)*speed,dz=(Math.cos(yaw)*forward-Math.sin(yaw)*sideways)*speed;
if(!collides(playerRoot.position.x+dx,playerRoot.position.z))playerRoot.position.x+=dx;
if(!collides(playerRoot.position.x,playerRoot.position.z+dz))playerRoot.position.z+=dz;
playerRoot.rotation.y=yaw;soldierVisual?.animate(size>.05);for(let i=0;i<legs.length;i++)legs[i].rotation.x=size>.05?Math.sin(performance.now()*.012+i*Math.PI)*.48:0;
const back=new Vector3(-Math.sin(yaw)*4.3-Math.cos(yaw)*1.15,2.7-pitch*2,-Math.cos(yaw)*4.3+Math.sin(yaw)*1.15);
const goal=playerRoot.position.add(firstPerson?new Vector3(0,1.9,0):back);camera.position=firstPerson?goal:Vector3.Lerp(camera.position,goal,Math.min(1,dt*8));
camera.setTarget(playerRoot.position.add(new Vector3(Math.sin(yaw)*9,1.55+Math.sin(pitch)*9,Math.cos(yaw)*9)));
for(const e of enemies){if(!e.alive)continue;const delta=playerRoot.position.subtract(e.root.position),dist=delta.length();e.visual?.animate(dist>2.3);
if(dist>1.7){const moveStep=e.speed*dt;if(dist>0){const dir=delta.scale(1/dist);for(const other of enemies){if(other===e||!other.alive)continue;const away=e.root.position.subtract(other.root.position);const d=away.length();if(d>.01&&d<2.4)dir.addInPlace(away.scale((2.4-d)*.9/d))}dir.normalize();const nx=e.root.position.x+dir.x*moveStep,nz=e.root.position.z+dir.z*moveStep;if(!collides(nx,nz)){e.root.position.x=nx;e.root.position.z=nz}else if(!collides(nx,e.root.position.z)){e.root.position.x=nx}else if(!collides(e.root.position.x,nz)){e.root.position.z=nz}}}
e.root.rotation.y=Math.atan2(delta.x,delta.z);e.attack-=dt;if(dist<(e.type===3?4.8:2.3)&&e.attack<=0){health=Math.max(0,health-(e.type===3?30:e.type===2?24:11));e.attack=1.15;if(health===0){gameState="dead";$("menu").classList.remove("hidden");$("menu").querySelector("h1")!.innerHTML='MISSION <em>FAILED</em>';$("start").textContent="REDEPLOY SOLDIER";document.exitPointerLock?.()}}}
if(enemies.every(e=>!e.alive)){spawnTimer+=dt;if(spawnTimer>2.6){wave++;spawnTimer=0;health=Math.min(100,health+25);reserve+=90;spawnWave()}}
updateUI()}
function applyCameraMode(){if(soldierVisual){for(const n of playerRoot.getChildren())if(n.name==="soldier visual"&&n instanceof TransformNode)n.setEnabled(!firstPerson)}else for(const m of playerParts)m.setEnabled(!firstPerson)}
$("cameraMode").addEventListener("click",()=>{firstPerson=!firstPerson;applyCameraMode()});
const radar=$<HTMLCanvasElement>("radar");const rc=radar.getContext("2d")!;
function drawRadar(){rc.clearRect(0,0,128,128);rc.fillStyle="#08101dcc";rc.beginPath();rc.arc(64,64,63,0,Math.PI*2);rc.fill();rc.strokeStyle="#8ca0a5";rc.stroke();rc.strokeStyle="#ffffff22";rc.beginPath();rc.arc(64,64,32,0,Math.PI*2);rc.stroke();for(const e of enemies){if(!e.alive)continue;const dx=e.root.position.x-playerRoot.position.x,dz=e.root.position.z-playerRoot.position.z;const x=64+(dx*Math.cos(yaw)-dz*Math.sin(yaw))*1.4,y=64-(dx*Math.sin(yaw)+dz*Math.cos(yaw))*1.4;if(Math.hypot(x-64,y-64)>59)continue;rc.fillStyle=e.type===3?"#ffad34":"#ff403e";rc.beginPath();rc.arc(x,y,e.type===3?5:3,0,Math.PI*2);rc.fill()}rc.fillStyle="#ffde66";rc.beginPath();rc.moveTo(64,55);rc.lineTo(59,69);rc.lineTo(69,69);rc.closePath();rc.fill()}
const deploy=$<HTMLButtonElement>("start");deploy.disabled=true;deploy.textContent="LOADING MODELS…";models.load().then(()=>{soldierVisual=models.attach("soldier",playerRoot,playerParts.filter(m=>!m.name.startsWith("rifle")&&m.name!=="magazine"),2.25);applyCameraMode();}).catch(console.warn).finally(()=>{deploy.disabled=false;deploy.textContent="DEPLOY SOLDIER"});
engine.runRenderLoop(()=>{tick(Math.min(engine.getDeltaTime()/1000,.05));scene.render();drawRadar()});
window.addEventListener("resize",()=>engine.resize());
updateUI();
