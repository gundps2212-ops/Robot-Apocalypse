import { Engine, Scene, Vector3, Color3, Color4, HemisphericLight, DirectionalLight, ShadowGenerator, MeshBuilder, StandardMaterial, UniversalCamera, TransformNode, AbstractMesh, Mesh, Ray, KeyboardEventTypes, GlowLayer, ParticleSystem, Texture, Scalar, DynamicTexture, HDRCubeTexture, PBRMaterial, ShaderMaterial, VertexBuffer, VertexData } from "@babylonjs/core";
import "./style.css";
import { GameModels, type ModelKind } from "./models";
import { VisualQuality, dressWorld, ShotVisuals } from "./graphics";
import { weapons, skins, scopes, readProfile, saveProfile } from "./loadout";

const $ = <T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const canvas=$<HTMLCanvasElement>("game");
const maps=["Ruined City","Desert Outpost","Forest Resistance","AI Research Base","Final Core Zone"] as const;
const missions=[{waves:3,reward:100},{waves:4,reward:180},{waves:5,reward:250},{waves:6,reward:350},{waves:7,reward:600}];
let unlocked=0,completed=false;
try{const p=JSON.parse(localStorage.getItem("ra-campaign-v1")||"null");if(p){unlocked=Math.max(0,Math.min(4,Math.floor(Number(p.unlocked)||0)));completed=p.completed===true}}catch{}
let campaign=true,currentLevel=0,freeRoam=false;
const modeSelect=document.createElement("select");modeSelect.id="campaignMode";modeSelect.innerHTML='<option value="campaign">Campaign</option><option value="survival">Survival / Free play</option><option value="roam">Open World / Endless Patrol</option>';
const mapSelect=$<HTMLSelectElement>("mapSelect");
const modeLabel=document.createElement("label");modeLabel.textContent="GAME MODE";modeLabel.append(modeSelect);mapSelect.closest("label")!.before(modeLabel);
mapSelect.add(new Option(maps[4],"4"));
const missionInfo=document.createElement("p");missionInfo.id="campaignInfo";missionInfo.style.cssText="font-size:13px;color:#f4c76a;margin:8px 0";
modeLabel.parentElement!.after(missionInfo);
const nextMission=document.createElement("button");nextMission.id="nextCampaign";nextMission.className="hidden";nextMission.type="button";nextMission.textContent="NEXT LEVEL →";$("start").before(nextMission);
function refreshCampaign(){
 const isCampaign=modeSelect.value==="campaign";
 for(let i=0;i<maps.length;i++){const opt=mapSelect.options[i];opt.disabled=isCampaign&&i>unlocked;opt.textContent=(isCampaign?"Level "+(i+1)+" · ":"")+maps[i]+(opt.disabled?" · Locked":"")}
 if(modeSelect.value==="roam")mapSelect.value="0";
 if(mapSelect.selectedOptions[0]?.disabled)mapSelect.value=String(unlocked);
 const i=Number(mapSelect.value);missionInfo.textContent=isCampaign?"Campaign · "+missions[i].waves+" waves · "+missions[i].reward+" coins · "+(completed?"Campaign cleared":(unlocked+1)+"/5 levels unlocked"):modeSelect.value==="roam"?"Open world · endless robot patrols · drive SUVs":"Survival · 10 waves · all maps available";
}
modeSelect.addEventListener("change",refreshCampaign);mapSelect.addEventListener("change",refreshCampaign);refreshCampaign();
nextMission.addEventListener("click",()=>{if(gameState!=="dead"||!campaign||currentLevel>=4)return;modeSelect.value="campaign";mapSelect.value=String(currentLevel+1);refreshCampaign();start()});
const totalWaves=()=>campaign?missions[currentLevel].waves:10;
const bossWave=()=>campaign?(currentLevel>=2&&wave===totalWaves()):wave%5===0;
const engine=new Engine(canvas,true,{stencil:true,antialias:true});
engine.setHardwareScalingLevel(Math.min(2,Math.max(1,window.devicePixelRatio/1.5)));
const scene=new Scene(engine);
scene.clearColor=new Color4(.49,.40,.34,1);
scene.collisionsEnabled=false; scene.fogMode=Scene.FOGMODE_EXP2; scene.fogDensity=.012; scene.fogColor=new Color3(.49,.40,.34);
const sky=new HemisphericLight("sky",new Vector3(0,1,0),scene);
sky.intensity=1.10;sky.diffuse=new Color3(.61,.78,1);sky.groundColor=new Color3(.16,.2,.24);
const sun=new DirectionalLight("sun",new Vector3(-.6,-1,.5),scene);
sun.position=new Vector3(20,35,-24);sun.intensity=2.2;sun.diffuse=new Color3(1,.77,.51);
const shadows=new ShadowGenerator(matchMedia("(pointer:coarse)").matches?1024:2048,sun);
shadows.useBlurExponentialShadowMap=true;shadows.blurKernel=16;
const models=new GameModels(scene,shadows);
scene.imageProcessingConfiguration.toneMappingEnabled=true;scene.imageProcessingConfiguration.exposure=1.15;scene.imageProcessingConfiguration.contrast=1.12;
let environmentSky:Mesh|null=null;
try{const hdr=new HDRCubeTexture(new URL("./textures/sunset.hdr",document.baseURI).href,scene,matchMedia("(pointer:coarse)").matches?128:256);hdr.onLoadObservable.addOnce(()=>{scene.environmentTexture=hdr;});}catch(e){console.warn("HDRI unavailable",e)}

// HDRI remains the reflection source; a separate sky avoids the photo's giant power towers.
const skyDome=new ShaderMaterial("open world sky",scene,{
 vertexSource:`precision highp float;attribute vec3 position;uniform mat4 worldViewProjection;varying vec3 vDir;void main(){vDir=position;gl_Position=worldViewProjection*vec4(position,1.0);}`,
 fragmentSource:`precision mediump float;varying vec3 vDir;uniform vec3 horizon;uniform vec3 zenith;uniform vec3 sunlight;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
 void main(){vec3 d=normalize(vDir);float h=max(d.y,0.);vec3 col=mix(horizon,zenith,pow(h,.55));vec2 p=d.xz/max(.16,h+.2)*2.5;float n=noise(p)*.55+noise(p*2.1)*.28+noise(p*4.3)*.12;float cloud=smoothstep(.52,.76,n)*smoothstep(.02,.22,h);col=mix(col,vec3(.89,.90,.92),cloud*.72);float s=max(dot(d,normalize(vec3(.6,.65,-.5))),0.);col+=sunlight*(pow(s,32.)*.17+pow(s,650.)*.65);gl_FragColor=vec4(col,1.);}`
},{attributes:["position"],uniforms:["worldViewProjection","horizon","zenith","sunlight"]});
skyDome.backFaceCulling=false;
environmentSky=MeshBuilder.CreateSphere("world sky dome",{diameter:800,segments:20},scene);environmentSky.material=skyDome;environmentSky.isPickable=false;environmentSky.infiniteDistance=true;environmentSky.applyFog=false;
skyDome.setColor3("horizon",new Color3(.68,.72,.77));skyDome.setColor3("zenith",new Color3(.20,.43,.68));skyDome.setColor3("sunlight",new Color3(1,.83,.65));
const glow=new GlowLayer("emissive",scene);glow.intensity=.35;
const mat=(name:string,color:Color3,emissive?:Color3)=>{const m=new StandardMaterial(name,scene);m.diffuseColor=color;m.specularColor=new Color3(.16,.21,.28);if(emissive)m.emissiveColor=emissive;return m};
const concrete=mat("concrete",new Color3(.22,.28,.32)),road=mat("road",new Color3(.105,.135,.17)),metal=mat("metal",new Color3(.2,.27,.34)),armor=mat("soldier armor",new Color3(.13,.26,.31)),skin=mat("visor",new Color3(.12,.45,.65),new Color3(.02,.15,.24)),enemyMat=mat("enemy metal",new Color3(.32,.35,.4)),enemyDark=mat("enemy dark",new Color3(.13,.16,.22)),red=mat("red sensors",new Color3(.9,.06,.04),new Color3(1,.035,.015)),orange=mat("beacon",new Color3(.8,.23,.03),new Color3(.85,.17,.025));
function weather(m:StandardMaterial,base:string){const t=new DynamicTexture(m.name+" weather",{width:256,height:256},scene,false);const c=t.getContext();c.fillStyle=base;c.fillRect(0,0,256,256);for(let i=0;i<3500;i++){const x=Math.random()*256,y=Math.random()*256;c.fillStyle=i%2?"rgba(0,0,0,.13)":"rgba(255,255,255,.10)";c.fillRect(x,y,2+Math.random()*7,1+Math.random()*4)}for(let i=0;i<30;i++){c.strokeStyle="rgba(20,15,12,.14)";c.beginPath();c.moveTo(Math.random()*256,Math.random()*256);c.lineTo(Math.random()*256,Math.random()*256);c.stroke()}t.update();m.diffuseTexture=t;m.diffuseColor=Color3.White();}weather(concrete,"#77736a");weather(road,"#454748");weather(metal,"#58616a");if(road.diffuseTexture instanceof DynamicTexture){road.diffuseTexture.uScale=24;road.diffuseTexture.vScale=24;road.diffuseTexture.anisotropicFilteringLevel=8;}
function loadSurface(material:StandardMaterial,name:string,repeat:number){
 function load(kind:string,normal:boolean,ext="webp"){const url=new URL("./textures/"+name+"-"+kind+"."+ext,document.baseURI).href;const t=new Texture(url,scene,false,true,Texture.TRILINEAR_SAMPLINGMODE,()=>{t.uScale=repeat;t.vScale=repeat;t.anisotropicFilteringLevel=8;if(normal){t.level=.65;material.bumpTexture=t}else{material.diffuseTexture?.dispose();material.diffuseTexture=t;material.diffuseColor=Color3.White()}},()=>{t.dispose();if(ext==="webp")load(kind,normal,"jpg");else if(ext==="jpg")load(kind,normal,"png")});}
 load("diff",false);load("normal",true);
}
loadSurface(road,"road",24);loadSurface(concrete,"wall",3);loadSurface(metal,"metal",2);const facade=mat("facade photo",new Color3(.43,.43,.40));loadSurface(facade,"facade",2);
const pavement=mat("weathered pavement",new Color3(.46,.43,.38)),curb=mat("curb stone",new Color3(.68,.64,.55)),marking=mat("faded lane paint",new Color3(.78,.69,.47)),glass=mat("dark damaged glazing",new Color3(.085,.12,.15)),brick=mat("weathered brick trim",new Color3(.37,.27,.21));
pavement.specularColor.set(.04,.04,.04);curb.specularColor.set(.02,.02,.02);marking.specularColor.set(.01,.01,.01);glass.specularColor.set(.25,.28,.31);
loadSurface(pavement,"wall",6);
const CITY_SIZE=480,CITY_LIMIT=235,ARENA_LIMIT=59;
const ground=MeshBuilder.CreateGround("ground",{width:125,height:125,subdivisions:120,updatable:true},scene);ground.material=concrete;ground.receiveShadows=true;
const centerRoad=MeshBuilder.CreateGround("main road",{width:18,height:125},scene);centerRoad.position.y=.012;centerRoad.material=road;centerRoad.receiveShadows=true;
const crossRoad=MeshBuilder.CreateGround("cross road",{width:125,height:15},scene);crossRoad.position.y=.017;crossRoad.material=road;crossRoad.receiveShadows=true;
const blockers:{x:number,z:number,w:number,d:number}[]=[];
function box(name:string,x:number,y:number,z:number,w:number,h:number,d:number,material:StandardMaterial,cast=true){const b=MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);b.position.set(x,y,z);b.material=material;if(cast)shadows.addShadowCaster(b);return b}
let mapMeshes:AbstractMesh[]=[];let currentMap=-1;const propVisuals:{root:TransformNode;visual:NonNullable<ReturnType<GameModels["attach"]>>}[]=[];
const sand=mat("sand",new Color3(.58,.41,.24)),grass=mat("forest floor",new Color3(.19,.26,.13)),bark=mat("bark",new Color3(.28,.19,.12)),leaves=mat("foliage",new Color3(.21,.36,.15)),baseFloor=mat("base floor",new Color3(.15,.22,.28));
loadSurface(grass,"forest",28);
function surfacePBR(name:string,file:string,repeat:number,color:Color3,metallic:number,roughness:number,realFile=file){
 const m=new PBRMaterial(name,scene);m.albedoColor=color;m.metallic=metallic;m.roughness=roughness;
 const supported=["road","wall","forest","brick"].includes(realFile);
 function texture(kind:string,premium:boolean){
  const url=new URL("./textures/"+(premium?"real-"+realFile+"-"+kind+".jpg":file+"-"+kind+".webp"),document.baseURI).href;
  const t=new Texture(url,scene,false,true,Texture.TRILINEAR_SAMPLINGMODE,()=>{
   t.uScale=repeat;t.vScale=repeat;t.anisotropicFilteringLevel=8;
   if(kind==="diff"){m.albedoTexture=t}
   else if(kind==="normal"){t.gammaSpace=false;t.level=.75;m.bumpTexture=t}
   else if(kind==="rough"){t.gammaSpace=false;m.metallicTexture=t;m.useRoughnessFromMetallicTextureAlpha=false;m.useRoughnessFromMetallicTextureGreen=true;m.useMetallnessFromMetallicTextureBlue=false;}
   else if(kind==="ao"){t.gammaSpace=false;m.ambientTexture=t;m.ambientTextureStrength=.65;}
  },()=>{t.dispose();if(premium&&(kind==="diff"||kind==="normal"))texture(kind,false)});
 }
 texture("diff",supported);texture("normal",supported);
 if(supported){texture("rough",true);texture("ao",true)}
 return m;
}
const pbrRoad=surfacePBR("weathered asphalt","road",24,new Color3(.85,.83,.80),0,.94);
const pbrConcrete=surfacePBR("weathered concrete ground","wall",32,new Color3(.83,.80,.75),0,.91);
const pbrForest=surfacePBR("forest ground","forest",28,new Color3(.84,.91,.73),0,.97);
const pbrCityTerrain=surfacePBR("open city terrain","forest",100,new Color3(.84,.93,.78),0,.98);
const pbrSand=surfacePBR("desert stone and soil","forest",30,new Color3(.92,.73,.48),0,.99);
const pbrBase=surfacePBR("industrial concrete floor","wall",25,new Color3(.52,.56,.60),0,.84);
const pbrStructure=surfacePBR("steel cladding","metal",2,new Color3(.59,.64,.68),.55,.56);
const pbrCladding=surfacePBR("concrete cladding","wall",2,new Color3(.72,.70,.67),0,.86);
const pbrFacade=surfacePBR("urban masonry","facade",2,new Color3(.88,.85,.82),0,.84,"brick");
centerRoad.material=pbrRoad;crossRoad.material=pbrRoad;
const industrialTrim=mat("industrial beams",new Color3(.24,.28,.30)),industrialPanel=mat("equipment panels",new Color3(.38,.42,.44)),industrialGlass=mat("tinted glass",new Color3(.09,.15,.19)),hazardPaint=mat("hazard paint",new Color3(.77,.49,.13));
industrialTrim.specularColor.set(.3,.3,.3);industrialGlass.specularColor.set(.45,.45,.45);
const coreGlow=mat("core status lights",new Color3(.8,.16,.05),new Color3(.9,.10,.025));
function addIndustrialDetail(id:number,base:AbstractMesh[]){
 if(id<3)return;
 const batches=new Map<StandardMaterial,Mesh[]>();
 const add=(name:string,x:number,y:number,z:number,w:number,h:number,d:number,m:StandardMaterial)=>{const mesh=box(name,x,y,z,w,h,d,m,false);mesh.isPickable=false;const list=batches.get(m)||[];list.push(mesh);batches.set(m,list);return mesh};
 const light=id===4?coreGlow:skin;
 for(const b of base.filter(m=>m.name==="cover")){
  if(!(b instanceof Mesh))continue;const p=b.position,bb=b.getBoundingInfo().boundingBox.extendSize;
  if(bb.y<2)continue;b.material=pbrStructure;
  const sign=p.x>0?-1:1,faceX=p.x+sign*(bb.x+.035);
  // Frames, panel seams, loading doors and louvers on the street-facing sides.
  for(const dz of [-bb.z+.25,bb.z-.25])add("structural beam",faceX,p.y,p.z+dz,.22,bb.y*2,.32,industrialTrim);
  for(let y=.5;y<bb.y*2-.2;y+=1.15)add("cladding seam",faceX,y,p.z,.075,.06,bb.z*1.9,industrialTrim);
  add("loading door",faceX+sign*.025,1.55,p.z,.12,3.0,2.7,industrialPanel);
  for(let y=.4;y<2.9;y+=.28)add("door slat",faceX+sign*.10,y,p.z,.065,.07,2.5,industrialTrim);
  for(const dz of [-bb.z*.67,bb.z*.67]){
   add("vent frame",faceX,p.y+.55,p.z+dz,.18,.85,.9,industrialGlass);
   for(let j=0;j<4;j++)add("vent fin",faceX+sign*.12,p.y+.27+j*.16,p.z+dz,.06,.045,.78,industrialPanel);
  }
  add("status strip",faceX+sign*.12,bb.y*2-.3,p.z,.10,.12,bb.z*1.7,light);
  add("roof cap",p.x,bb.y*2+.15,p.z,bb.x*1.88,.3,bb.z*1.88,industrialTrim);
  for(const dz of [-bb.z*.45,bb.z*.45])add("roof air handler",p.x,bb.y*2+.48,p.z+dz,1.6,.65,1.1,industrialPanel);
 }
 // Flush lane and loading-zone markings, no invisible barriers.
 for(const side of [-1,1])for(let z=-54;z<57;z+=4){
  add("industrial edge stripe",side*8.4,.026,z,.11,.014,2.0,hazardPaint);
  if(z%8===2)add("maintenance joint",side*12,.024,z,5,.013,.06,industrialTrim);
 }
 if(id===4){for(let i=0;i<8;i++){const a=i*Math.PI/4;const ring=add("core ring sector",Math.sin(a)*15,.025,Math.cos(a)*15,5,.018,.14,coreGlow);ring.rotation.y=a;}}
 for(const [m,list] of batches){const merged=Mesh.MergeMeshes(list,true,true);if(merged){merged.material=m;merged.isPickable=false;merged.receiveShadows=true;}}
}

// Expanded connected city, with collidable districts and merged static meshes.
// Gentle traversable hills in the outskirts. All streets and downtown stay level.
function smoothstep(a:number,b:number,x:number){const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
function cityElevation(x:number,z:number){
 const edge=smoothstep(65,105,Math.max(Math.abs(x),Math.abs(z)));
 const roads=smoothstep(10,24,Math.min(Math.abs(x),Math.abs(z),Math.abs(Math.abs(x)-98),Math.abs(Math.abs(z)-98)));
 const districts=z>0?smoothstep(100,155,z):x<0?smoothstep(205,232,Math.max(-x,-z)):1;
 const hills=3.8+2.3*Math.sin(x*.028+z*.016)+1.8*Math.cos(z*.041-x*.014)+.8*Math.sin(x*.075+z*.049);
 return Math.max(0,hills)*edge*roads*districts;
}
function elevation(x:number,z:number){return currentMap===0?cityElevation(x,z):0}
function fitTerrain(id:number){
 const scale=id===0?CITY_SIZE/125:1;
 const p=ground.getVerticesData(VertexBuffer.PositionKind)!;
 const ix=ground.getIndices()!;
 for(let i=0;i<p.length;i+=3)p[i+1]=id===0?cityElevation(p[i]*scale,p[i+2]*scale):0;
 // Compute normals in world proportions for the expanded XZ geometry.
 const world=Array.from(p);for(let i=0;i<world.length;i+=3){world[i]*=scale;world[i+2]*=scale}
 const n:number[]=[];VertexData.ComputeNormals(world,ix,n);
 for(let i=0;i<n.length;i+=3){const x=n[i]*scale,y=n[i+1],z=n[i+2]*scale,l=Math.hypot(x,y,z)||1;n[i]=x/l;n[i+1]=y/l;n[i+2]=z/l}
 ground.updateVerticesData(VertexBuffer.PositionKind,p,true);ground.updateVerticesData(VertexBuffer.NormalKind,n);
}
function buildCityOutskirts(){
 const batches=new Map<StandardMaterial|PBRMaterial,Mesh[]>();
 const batch=(b:Mesh,m:StandardMaterial|PBRMaterial)=>{b.material=m;b.isPickable=false;const list=batches.get(m)||[];list.push(b);batches.set(m,list);return b};
 const add=(name:string,x:number,y:number,z:number,w:number,h:number,d:number,m:StandardMaterial|PBRMaterial,solid=false)=>{
  const b=batch(MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene),m);b.position.set(x,y+cityElevation(x,z),z);
  if(solid)blockers.push({x,z,w,d});return b;
 };
 let seed=91847;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 // Keep natural grass and soil between the roads and houses.
 for(const x of [-98,98])add("outer north south road",x,.013,0,11,.008,CITY_SIZE,pbrRoad);
 for(const z of [-98,98])add("outer east west road",0,.018,z,CITY_SIZE,.008,11,pbrRoad);
 for(const x of [-98,98])for(let z=-225;z<229;z+=8)if(Math.abs(z)>10&&Math.abs(Math.abs(z)-98)>8)add("outer road marking",x,.025,z,.12,.012,3,marking);
 for(const z of [-98,98])for(let x=-225;x<229;x+=8)if(Math.abs(x)>10&&Math.abs(Math.abs(x)-98)>8)add("outer road marking",x,.028,z,3,.012,.12,marking);
 for(let i=0;i<12;i++){
  const x=120+(i%3)*31,z=22+Math.floor(i/3)*19,w=8+rnd()*3,d=7+rnd()*2,h=3.7+Math.floor(rnd()*3)*2.4;
  add("residential house",x,h/2,z,w,h,d,i%2?pbrCladding:pbrFacade,true);
  add("flat roof parapet",x,h+.15,z,w+.35,.3,d+.35,industrialTrim);
  add("front door",x,.95,z-d/2-.035,1.15,1.9,.10,glass);
  for(let y=2.5;y<h-.35;y+=2.4)for(const side of [-1,1]){
   add("window frame",x+side*w*.27,y,z-d/2-.05,1.7,1.5,.12,brick);
   add("window inset",x+side*w*.27,y,z-d/2-.13,1.45,1.24,.05,glass);
  }
  add("roof vent",x+w*.25,h+.45,z,1,.6,.9,industrialPanel);
 }
 for(let i=0;i<8;i++){
  const x=-125-(i%3)*32,z=25+Math.floor(i/3)*27,w=15+rnd()*3,d=12,h=5+rnd()*3;
  add("industrial warehouse",x,h/2,z,w,h,d,pbrStructure,true);
  add("warehouse roof",x,h+.18,z,w+.6,.36,d+.5,industrialTrim);
  add("loading bay",x,1.7,z-d/2-.055,4.5,3.4,.12,industrialPanel);
  for(let j=-1;j<=1;j++)add("warehouse glazing",x+j*4,h-.85,z-d/2-.08,2.5,.75,.15,industrialGlass);
  add("warehouse roof machinery",x,h+.65,z,3.2,1.3,2.1,industrialPanel);
 }
 for(let i=0;i<100;i++){
  const x=115+rnd()*100,z=-115-rnd()*100,h=3.6+rnd()*5;
  if(blockers.some(b=>Math.abs(x-b.x)<b.w/2+2&&Math.abs(z-b.z)<b.d/2+2))continue;
  const trunk=batch(MeshBuilder.CreateCylinder("woodland trunk",{height:h,diameterTop:.16,diameterBottom:.6,tessellation:7},scene),bark);
  trunk.position.set(x,h/2+cityElevation(x,z),z);blockers.push({x,z,w:.75,d:.75});
  for(let j=0;j<3;j++){
   const crown=batch(MeshBuilder.CreateSphere("woodland canopy",{diameter:1,segments:6},scene),leaves);
   crown.position.set(x+(rnd()-.5)*1.8,h-.5+j*.5+cityElevation(x,z),z+(rnd()-.5)*1.8);crown.scaling.set(3.2+rnd()*2,2.1+rnd()*2,3.2+rnd()*2);
  }
 }
 for(let i=0;i<18;i++)add("field crop row",-121-i*4.9,.07,-163,1.65,.14,86,i%3?leaves:grass);
 for(const x of [-126,-174]){add("farm shed",x,2,-121,9,4,8,pbrCladding,true);add("farm shed roof",x,4.15,-121,9.5,.3,8.5,metal);}
 for(let i=0;i<95;i++){
  const x=(rnd()-.5)*440,z=(rnd()-.5)*440;
  if(Math.max(Math.abs(x),Math.abs(z))<70||Math.abs(x)<12||Math.abs(z)<10||Math.abs(Math.abs(x)-98)<9||Math.abs(Math.abs(z)-98)<9||blockers.some(b=>Math.abs(x-b.x)<b.w/2+2&&Math.abs(z-b.z)<b.d/2+2))continue;
  if(x<-110&&z<-110)continue;
  const rock=batch(MeshBuilder.CreateSphere("weathered boulder",{diameter:1,segments:5},scene),concrete);const size=.55+rnd()*1.35;
  rock.position.set(x,size*.27+cityElevation(x,z),z);rock.scaling.set(size,size*.65,size*.85);rock.rotation.y=rnd()*6.28;if(size>1.2)blockers.push({x,z,w:size,d:size});
 }
 for(const [material,meshes] of batches){
  const merged=Mesh.MergeMeshes(meshes,true,true);if(merged){merged.name="outskirts "+material.name;merged.material=material;merged.isPickable=false;merged.receiveShadows=true;}
 }
}
function buildMap(id:number){if(id===currentMap)return;currentMap=id;for(const p of propVisuals){p.visual.dispose();p.root.dispose()}propVisuals.length=0;for(const m of mapMeshes){shadows.removeShadowCaster(m);m.dispose()}mapMeshes=[];blockers.length=0;const before=new Set(scene.meshes);ground.scaling.set(id===0?CITY_SIZE/125:1,1,id===0?CITY_SIZE/125:1);fitTerrain(id);centerRoad.scaling.z=id===0?CITY_SIZE/125:1;crossRoad.scaling.x=id===0?CITY_SIZE/125:1;ground.material=[pbrCityTerrain,pbrSand,pbrForest,pbrBase,pbrBase][id];centerRoad.setEnabled(id===0||id===3||id===4);crossRoad.setEnabled(id===0);const colors=[new Color3(.60,.48,.39),new Color3(.79,.64,.44),new Color3(.35,.48,.48),new Color3(.13,.22,.34),new Color3(.23,.19,.22)];const color=colors[id];scene.clearColor=new Color4(color.r,color.g,color.b,1);scene.fogColor=id===0?new Color3(.66,.75,.83):color;scene.fogDensity=id===0?.0018:id===2?.009:.0045;sun.diffuse=id>=3?new Color3(.81,.89,1):new Color3(1,.93,.80);sun.intensity=id===4?1.7:2.65;sky.intensity=id>=3?.65:.64;skyDome.setColor3("horizon",id===4?new Color3(.43,.38,.42):id===1?new Color3(.82,.71,.57):new Color3(.70,.75,.80));skyDome.setColor3("zenith",id>=3?new Color3(.19,.29,.43):new Color3(.20,.44,.68));
function placeProp(kind:ModelKind,x:number,z:number,size:number,rotation:number){const root=new TransformNode(kind+" prop",scene);root.position.set(x,0,z);root.rotation.y=rotation;const visual=models.attach(kind,root,[],size,"prop");if(!visual){root.dispose();return false}propVisuals.push({root,visual});return true}
function cover(x:number,z:number,w:number,h:number,d:number,m:StandardMaterial){box("cover",x,h/2,z,w,h,d,m);blockers.push({x,z,w,d})}
if(id===0){buildCityOutskirts();
// Low-rise original town layout, not the repeated tower blocks from earlier versions.
const roofMat=mat("terracotta roof",new Color3(.38,.19,.12));roofMat.specularColor.set(.07,.055,.04);
const cream=mat("warm plaster",new Color3(.73,.66,.50)),trim=mat("painted window trim",new Color3(.77,.77,.70));
const slate=mat("weathered slate roof",new Color3(.19,.25,.27));
const houses:Mesh[]=[];
function housePiece(name:string,x:number,y:number,z:number,w:number,h:number,d:number,m:StandardMaterial|PBRMaterial,ry=0,rz=0){
 const mesh=MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);mesh.position.set(x,y,z);mesh.rotation.set(0,ry,rz);mesh.material=m;mesh.isPickable=false;houses.push(mesh);return mesh;
}
for(const side of [-1,1])for(let i=-4;i<=4;i++){
 if(i===0||i===-3&&side===1||i===3&&side===-1)continue;
 const variant=Math.abs(i*3+side)%4,x=side*(17+Math.abs(i%3)*3),z=i*13,w=8+(variant===2?3:0),d=9,h=variant===0?3.5:variant===1?6.4:variant===2?8.5:5.5;
 const wall=variant===1?pbrFacade:variant===2?pbrCladding:cream;
 housePiece("town plaster or brick house",x,h/2,z,w,h,d,wall);blockers.push({x,z,w:w+.25,d:d+.25});
 housePiece("stone foundation",x,.17,z,w+.15,.34,d+.15,pbrCladding);
 const front=x-side*(w/2+.04);
 housePiece("front entrance",front,1.1,z,.11,2.2,1.23,industrialGlass);
 housePiece("entry canopy",front-side*.40,2.4,z,.95,.13,2.1,slate);
 for(let y=1.55;y<h-.5;y+=2.7)for(const zz of [-2.55,2.55]){
  housePiece("window casing",front,y,z+zz,.14,1.49,1.55,trim);
  housePiece("window glass",front-side*.085,y,z+zz,.04,1.24,1.29,glass);
  housePiece("window mullion",front-side*.11,y,z+zz,.025,1.22,.055,trim);
  housePiece("window sill",front-side*.08,y-.72,z+zz,.26,.13,1.64,pbrCladding);
 }
 for(const sz of [-1,1])for(let y=1.55;y<h-.5;y+=2.7)for(const dx of [-w*.26,w*.26]){
  housePiece("side casing",x+dx,y,z+sz*(d/2+.04),1.38,1.45,.12,trim);
  housePiece("side glazing",x+dx,y,z+sz*(d/2+.11),1.16,1.23,.035,glass);
 }
 if(variant===2){
  housePiece("flat roof",x,h+.14,z,w+.35,.28,d+.35,slate);
  for(const dx of [-w/2,w/2])housePiece("parapet",x+dx,h+.45,z,.16,.55,d+.2,cream);
 }else{
  const angle=.34,run=w/2+.35,slope=run/Math.cos(angle);
  for(const sg of [-1,1]){
   housePiece("pitched roof",x+sg*run/2,h+run*Math.tan(angle)/2,z,slope,.16,d+.65,variant===1?slate:roofMat,0,-sg*angle);
   // triangular gable infill using stepped masonry strips hidden under roof.
   for(let n=0;n<8;n++){const t=(n+.5)/8;housePiece("gable fill",x+sg*run*t,h+run*Math.tan(angle)*(1-t)/2,z,run/8+.04,run*Math.tan(angle)*(1-t),d,wall);}
  }
  housePiece("roof ridge",x,h+run*Math.tan(angle),z,.14,.15,d+.7,roofMat);
  housePiece("chimney",x+w*.24,h+1.3,z-2,.65,1.8,.65,pbrFacade);
 }
 if(variant===1){
  housePiece("balcony slab",front-side*.65,3.05,z,1.35,.18,2.8,pbrCladding);
  housePiece("balcony rail",front-side*1.24,3.59,z,.07,.75,2.75,industrialTrim);
 }
}
// Batch architectural details per material to avoid hundreds of draw calls.
const byMat=new Map<StandardMaterial|PBRMaterial,Mesh[]>();
for(const m of houses){const material=m.material as StandardMaterial|PBRMaterial;const list=byMat.get(material)||[];list.push(m);byMat.set(material,list);}
for(const [material,list] of byMat){const merged=Mesh.MergeMeshes(list,true,true);if(merged){merged.material=material;merged.name="varied town architecture";merged.receiveShadows=true;merged.isPickable=false;shadows.addShadowCaster(merged)}}
// Sidewalks, kerbs, faded road markings and crosswalks give the city readable street scale.
const streetDetails:Mesh[]=[];
const detail=(name:string,x:number,y:number,z:number,w:number,h:number,d:number,m:StandardMaterial)=>{const mesh=box(name,x,y,z,w,h,d,m,false);mesh.isPickable=false;streetDetails.push(mesh);return mesh};
for(const side of [-1,1]){
 for(const z of [-35,35]){
  detail("sidewalk",side*11.2,.06,z,4.3,.12,51,pavement);
  detail("curb",side*9.15,.105,z,.24,.21,51,curb);
  detail("road edge",side*8.45,.026,z,.095,.018,51,marking);
 }
 for(let z=-57;z<=57;z+=5){if(Math.abs(z)<9)continue;detail("lane dash",side*.17,.027,z,.10,.02,2.5,marking)}
 for(const z of [-9,9])for(let x=-7.5;x<8;x+=1.5)detail("crosswalk",x,.032,z,0.72,.02,1.7,curb);
}
for(const b of blockers.filter(b=>b.w===11&&b.d===10)){
 const sign=b.x>0?-1:1,front=b.x+sign*4.55;
 const building=scene.meshes.find(m=>m.name==="ruined building"&&Math.abs(m.position.x-b.x)<.01&&Math.abs(m.position.z-b.z)<.01);
 if(!building)continue;const h=building.position.y*2,variant=Math.abs(Math.round(b.z/11))%3;
 // Three original facade treatments, kept inside existing collision footprints.
 for(const dz of [-3,3])detail("facade vertical trim",front,h/2,b.z+dz,.18,h,.32,variant===0?brick:metal);
 detail("recessed entry",front,.9,b.z,.14,1.8,1.65,glass);
 detail("entry canopy",front+sign*.35,2.05,b.z,.85,.13,2.3,variant===1?brick:metal);
 if(variant===0){for(let y=3;y<h-1;y+=3)detail("masonry band",front,y,b.z,.19,.23,7.6,brick);}
 if(variant===1){for(const dz of [-1.7,1.7])detail("vertical glazing",front,h*.52,b.z+dz,.16,h*.65,.75,glass);}
 if(variant===2){for(const dz of [-2.1,2.1])detail("roof ventilation",b.x,h+.35,b.z+dz,1.6,.7,1.2,metal);}
}
for(const material of [pavement,curb,marking,glass,brick,metal]){
 const batch=streetDetails.filter(m=>m.material===material);if(!batch.length)continue;
 const merged=Mesh.MergeMeshes(batch,true,true);if(merged){merged.name="city street detail";merged.isPickable=false;merged.receiveShadows=true;}
}
for(let i=0;i<36;i++){const x=(Math.sin(i*17.13)*53),z=(Math.cos(i*9.71)*53);if(Math.abs(x)<11||Math.abs(z)<9)continue;
 const debris=box("debris",x,.3,z,1+(i%4),.6,1+(i%3),metal);debris.rotation.y=i*1.2}
for(let i=0;i<8;i++){const x=(i%2===0?-1:1)*(6+i%3),z=-47+i*13;if(Math.hypot(x,z)<7)continue;if(placeProp("car",x,z,4.5,0)){blockers.push({x,z,w:3,d:5});continue}cover(x,z,2.2,1.25,4.6,metal);box("wreck cabin",x,1.45,z-.4,1.8,.7,2,enemyDark,false);for(const side of [-1,1])for(const dz of [-1.3,1.3]){const wheel=MeshBuilder.CreateCylinder("wreck wheel",{diameter:.8,height:.35,tessellation:10},scene);wheel.rotation.z=Math.PI/2;wheel.position.set(x+side*1.12,.4,z+dz);wheel.material=enemyDark;}}}
else if(id===1){for(let i=0;i<18;i++){const x=Math.sin(i*2.4)*49,z=Math.cos(i*3.7)*50;if(Math.hypot(x,z)<10)continue;cover(x,z,4+i%5,1.8+i%3,4,sand);box("outpost roof",x,2+i%3,z,5,.2,5,metal,false)}for(let i=0;i<10;i++)cover((i%2?1:-1)*13,-45+i*10,3,1.3,1.6,metal)}
else if(id===2){for(let i=0;i<55;i++){const x=Math.sin(i*2.79)*53,z=Math.cos(i*4.43)*53;if(Math.hypot(x,z)<9)continue;const h=3+i%4;const trunk=MeshBuilder.CreateCylinder("tree trunk",{diameter:.65,height:h,tessellation:7},scene);trunk.position.set(x,h/2,z);trunk.material=bark;const crown=MeshBuilder.CreateSphere("tree crown",{diameter:1,segments:8},scene);crown.position.set(x,h,z);crown.scaling.set(3,4,3);crown.material=leaves;blockers.push({x,z,w:1,d:1})}for(let i=0;i<5;i++)cover(-20+i*10,18+(i%2)*8,5,2.8,5,concrete)}
else if(id===3){for(let i=0;i<12;i++){const x=(i%2?1:-1)*(13+Math.floor(i/6)*12),z=-38+(i%6)*15;cover(x,z,8,5,9,metal);box("energy strip",x+(x>0?-4.05:4.05),3,z,.12,.18,8,skin,false)}for(let i=0;i<6;i++)cover(-43+i*16,37,5,2,3,enemyDark)}else{for(let i=0;i<8;i++){const a=i*Math.PI/4;cover(Math.sin(a)*35,Math.cos(a)*35,7,9,7,metal)}for(const x of [-19,19])for(const z of [-14,14])cover(x,z,4,2.6,5,enemyDark);cover(0,42,20,12,8,metal);box("core red facade",0,7,37.9,12,.35,.18,red,false)}
for(let i=0;i<8;i++){const x=(i%2?1:-1)*11,z=-48+i*13;if(Math.hypot(x,z)<8||blockers.some(b=>Math.abs(x-b.x)<b.w/2+2&&Math.abs(z-b.z)<b.d/2+2))continue;const kind=id===0?"barrier":"crate";if(placeProp(kind,x,z,2.5,i*Math.PI/2))blockers.push({x,z,w:2.5,d:2.5})}
// Visual-only props sit within existing obstacle footprints or stay below ankle height.
if(id===0){for(const b of blockers.filter(b=>b.w===11&&b.d===10).slice(0,10)){placeProp("lamp",b.x+(b.x>0?-4.1:4.1),b.z+3.5,4.5,0);placeProp("tyre",b.x+(b.x>0?-4.7:4.7),b.z-3,.55,0)}}else if(id===2||id===1){for(const b of blockers.filter(b=>id===2?b.w===1:b.w>=4).slice(0,14)){placeProp(id===2?"fern":"rock",b.x,b.z,id===2?.65:.5,0)}}
// Real CC0 props from the downloaded art pack; add colliders for accessible objects.
for(let i=0;i<24;i++){
 const a=i*2.39996,radius=15+(i*13%39),x=Math.sin(a)*radius,z=Math.cos(a)*radius;
 if(Math.hypot(x,z)<12||blockers.some(b=>Math.abs(x-b.x)<b.w/2+1.7&&Math.abs(z-b.z)<b.d/2+1.7))continue;
 if((id===0||id>=3)&&Math.abs(x)<10)continue;
 const kind:ModelKind=id===2?(i%3===0?"stump":i%3===1?"rock":"fern"):i%3===0?"utility":i%3===1?"barrel":"rock";
 const size=kind==="fern"?.6:kind==="rock"?1.3:kind==="stump"?1.2:kind==="utility"?1.1:.95;
 if(placeProp(kind,x,z,size,a)&&kind!=="fern")blockers.push({x,z,w:size,d:size});
}
// Visual-only mesh details. Existing blockers are intentionally untouched.
const architecture=scene.meshes.filter(m=>!before.has(m));
for(const m of architecture){if(m.name==="ruined building")m.material=pbrFacade;else if(m.name==="cover"&&id<3)m.material=pbrCladding;}
dressWorld(scene,shadows,id===4?3:id,architecture.filter((m):m is Mesh=>m instanceof Mesh),elevation);
addIndustrialDetail(id,architecture);
const propMeshes=new Set(propVisuals.flatMap(p=>p.root.getChildMeshes()));mapMeshes=scene.meshes.filter(m=>!before.has(m)&&!propMeshes.has(m)&&m!==environmentSky);}
buildMap(0);
const camera=new UniversalCamera("TPS",new Vector3(0,5,-10),scene);camera.minZ=.1;camera.maxZ=650;camera.fov=.93;
scene.activeCamera=camera;
const quality=new VisualQuality(engine,scene,camera,shadows,glow);const shotVisuals=new ShotVisuals(scene);let visualRecoil=0;let visualFov=.93;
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
const profile=readProfile();let weaponIndex=0,scopeIndex=1,aiming=false;const weaponMat=mat("custom gun skin",Color3.FromHexString(skins[profile.skin].color));let gunParts:Mesh[]=[];let gunVisual:ReturnType<GameModels["attach"]>;const weaponRoot=new TransformNode("weapon mount",scene);weaponRoot.parent=playerRoot;weaponRoot.position.set(.34,1.42,.62);const gunKinds:ModelKind[]=["ar","smg","shotgun","sniper","pistol"];
function buildGun(){gunVisual?.dispose();gunVisual=undefined;for(const m of gunParts){shadows.removeShadowCaster(m);m.dispose()}gunParts=[];const g=(n:string,x:number,y:number,z:number,w:number,h:number,d:number,m:StandardMaterial)=>{const b=box(n,x,y,z,w,h,d,m);b.parent=playerRoot;gunParts.push(b);return b};const length=[.7,.48,.82,1.12,.29][weaponIndex];g("gun receiver",.32,1.42,.48,.16,.22,length,weaponMat);g("gun barrel",.32,1.45,.48+length*.72,.065,.065,length*.54,metal);g("gun grip",.32,1.24,.42,.11,.22,.14,black);if(weaponIndex!==4){g("magazine",.32,1.23,.58,.12,.28,.17,weaponMat);g("optic",.32,1.61,.55,.12,.12,.25,black)}gunVisual=models.attach(gunKinds[weaponIndex],weaponRoot,gunParts,[.96,.65,1.05,1.22,.32][weaponIndex],"weapon");if(gunVisual){if(profile.skin!==0)gunVisual.setColor(Color3.FromHexString(skins[profile.skin].color));gunVisual.pivot.setEnabled(!firstPerson&&!aiming)}else for(const m of gunParts)m.setEnabled(!firstPerson&&!aiming)}
function refreshShop(){ $("coins").textContent=String(profile.coins);$("best").textContent=String(profile.best);const select=$<HTMLSelectElement>("skinSelect");select.innerHTML="";skins.forEach((skin,i)=>{const opt=document.createElement("option");opt.value=String(i);opt.textContent=skin.name+(profile.owned.includes(i)?" · Owned":" · "+skin.cost+" coins");select.append(opt)});select.value=String(profile.skin)}
function addCoins(n:number){profile.coins+=n;profile.best=Math.max(profile.best,score);saveProfile(profile);$("coins").textContent=String(profile.coins);$("best").textContent=String(profile.best)}

type Visual=ReturnType<GameModels["attach"]>;
let soldierVisual:Visual;
const enemies:{root:TransformNode;parts:Mesh[];hp:number;speed:number;attack:number;type:number;alive:boolean;visual:Visual}[]=[];
function robot(x:number,z:number,type:number){const root=new TransformNode("combat robot",scene);root.position.set(x,elevation(x,z),z);const parts:Mesh[]=[];
const rb=(name:string,x:number,y:number,z:number,w:number,h:number,d:number,m:StandardMaterial)=>{const b=box(name,x,y,z,w,h,d,m);b.parent=root;parts.push(b);return b};
const scale=type===3?3.2:type===2?1.55:type===1?.83:type===5?.62:1;root.scaling.setAll(scale);
rb("robot body",0,1.25,0,.75,.79,.5,enemyMat);parts.push(rounded("chest armor",root,0,1.46,.14,.94,.58,.64,enemyMat));rb("glowing reactor",0,1.42,.48,.19,.21,.05,red);rb("head",0,2,0,.68,.48,.55,enemyDark);
rb("robot eyes",0,2.04,.295,.47,.12,.06,red);
for(const side of [-1,1]){parts.push(rounded("shoulder armor",root,side*.56,1.62,0,.43,.4,.45,enemyMat));rb("robot arm",side*.67,1.25,.04,.25,.73,.27,enemyDark);parts.push(rounded("knee joint",root,side*.26,.62,.15,.34,.34,.34,enemyDark));rb("robot leg",side*.26,.52,0,.34,1,.37,enemyMat)}
if(type===2){rb("heavy cannon",.82,1.43,.5,.33,.32,1.5,metal);rb("heavy core",0,1.25,.34,.23,.23,.08,red)}
if(type===4){rb("ranged cannon",.67,1.45,.7,.27,.27,1.25,metal);rb("shield plate",-.65,1.35,.4,.43,.72,.16,armor)}if(type===5){for(const side of [-1,1]){rb("drone wing",side*.82,1.5,0,.85,.1,.35,metal);rb("drone rotor",side*.9,1.61,0,.5,.08,.5,red)}}const kinds:ModelKind[]=["robot","scout","heavy","boss","gunner","drone"];const visual=models.attach(kinds[type],root,parts,2.2);const e={root,parts,hp:[90,55,170,650,120,65][type],speed:[2.35,3.3,1.7,1.2,1.8,3.8][type],attack:0,type,alive:true,visual};enemies.push(e);return e}
let gameState:"menu"|"playing"|"paused"|"dead"="menu";
// Original drivable utility SUVs. Independent from the wrecked-car props.
type DriveCar={root:TransformNode;wheels:Mesh[];heading:number;speed:number;visual:ReturnType<GameModels["attach"]>};
const cars:DriveCar[]=[];let driving:DriveCar|null=null;
const carPaint=new PBRMaterial("vehicle olive paint",scene);carPaint.albedoColor=new Color3(.24,.30,.18);carPaint.metallic=.35;carPaint.roughness=.46;
const carGlass=new PBRMaterial("vehicle dark glass",scene);carGlass.albedoColor=new Color3(.055,.095,.13);carGlass.metallic=.25;carGlass.roughness=.19;
const carTrim=new PBRMaterial("vehicle brushed steel",scene);carTrim.albedoColor=new Color3(.28,.30,.31);carTrim.metallic=.65;carTrim.roughness=.47;
const tyreMat=mat("vehicle rubber",new Color3(.045,.047,.045));tyreMat.specularColor.set(.04,.04,.04);
const headLamp=mat("vehicle headlamp",new Color3(.84,.86,.74),new Color3(.48,.45,.30));
function makeCar(x:number,z:number,heading:number){
 const root=new TransformNode("drivable SUV",scene);root.position.set(x,elevation(x,z),z);root.rotation.y=heading;
 const wheels:Mesh[]=[];
 function panel(name:string,x:number,y:number,z:number,w:number,h:number,d:number,m:StandardMaterial|PBRMaterial){
  const b=MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);b.parent=root;b.position.set(x,y,z);b.material=m;b.receiveShadows=true;b.isPickable=false;shadows.addShadowCaster(b);return b;
 }
 panel("SUV chassis",0,.58,0,1.92,.48,4.20,carTrim);
 panel("SUV body",0,.92,0,1.98,.63,4.24,carPaint);
 panel("SUV bonnet",0,1.25,1.28,1.91,.18,1.43,carPaint);
 panel("SUV cabin",0,1.57,-.53,1.66,.75,2.12,carPaint);
 panel("SUV roof",0,1.98,-.53,1.77,.12,2.17,carPaint);
 const windshield=panel("windshield",0,1.58,.56,1.55,.59,.05,carGlass);windshield.rotation.x=-.20;
 panel("rear window",0,1.6,-1.62,1.48,.49,.045,carGlass);
 panel("front bumper",0,.64,2.15,2.04,.25,.18,carTrim);
 panel("rear bumper",0,.64,-2.15,2.04,.25,.18,carTrim);
 panel("front grille",0,1.03,2.133,1.08,.31,.06,tyreMat);
 for(let j=0;j<5;j++)panel("grille bar",0,.91+j*.058,2.17,1.04,.018,.025,carTrim);
 for(const side of [-1,1]){
  for(const z of [-1.04,-.05])panel("side window",side*.84,1.60,z,.035,.47,.80,carGlass);
  panel("door seam",side*1.0,1.01,-.53,.026,.42,.03,tyreMat);
  panel("door handle",side*1.01,1.19,-.27,.045,.055,.20,carTrim);
  panel("mirror",side*1.04,1.51,.52,.28,.15,.19,carTrim);
  panel("headlight",side*.72,1.03,2.15,.43,.26,.055,headLamp);
  panel("tail light",side*.76,1.02,-2.15,.28,.29,.055,red);
  panel("roof rail",side*.66,2.09,-.55,.07,.10,1.85,carTrim);
  for(const z of [-1.33,1.33]){
   const mount=new TransformNode("wheel axle",scene);mount.parent=root;mount.position.set(side*.98,.44,z);mount.rotation.z=Math.PI/2;
   const wheel=MeshBuilder.CreateCylinder("SUV tire",{diameter:.83,height:.32,tessellation:24},scene);wheel.parent=mount;wheel.material=tyreMat;shadows.addShadowCaster(wheel);wheels.push(wheel);
   const rim=MeshBuilder.CreateCylinder("SUV rim",{diameter:.49,height:.34,tessellation:16},scene);rim.parent=wheel;rim.material=carTrim;
   for(let k=0;k<5;k++){const spoke=MeshBuilder.CreateBox("rim spoke",{width:.04,height:.355,depth:.42},scene);spoke.parent=wheel;spoke.rotation.y=k*Math.PI/5;spoke.material=carTrim;}
  }
 }
 const fallback=root.getChildMeshes();const visual=models.attach("suv",root,fallback,4.4,"prop");if(visual){for(const m of fallback)shadows.removeShadowCaster(m);}
 cars.push({root,wheels,heading,speed:0,visual});
}
function resetCars(){
 driving=null;for(const car of cars){car.visual?.dispose();for(const m of car.root.getChildMeshes())shadows.removeShadowCaster(m);car.root.dispose()}cars.length=0;
 if(currentMap===0){for(const [x,z,h] of [[4,7,0],[-5,-18,Math.PI],[98,12,0],[-98,70,Math.PI],[130,98,Math.PI/2],[-150,-98,-Math.PI/2]])if(!collides(x,z))makeCar(x,z,h);}
}
function nearestCar(){
 let best:DriveCar|null=null,d=3.8;
 for(const car of cars){const k=Math.hypot(car.root.position.x-playerRoot.position.x,car.root.position.z-playerRoot.position.z);if(k<d){best=car;d=k;}}
 return best;
}
function toggleCar(){
 if(gameState!=="playing")return;
 if(driving){
  const c=driving,p=c.root.position;
  if(Math.abs(c.speed)>2){toast("STOP VEHICLE BEFORE EXITING");return}
  for(let i=0;i<8;i++){const a=c.heading+i*Math.PI/4,x=p.x+Math.cos(a)*2.8,z=p.z+Math.sin(a)*2.8;if(collides(x,z)||cars.some(v=>Math.hypot(v.root.position.x-x,v.root.position.z-z)<2.2))continue;
   playerRoot.position.set(x,elevation(x,z),z);yaw=c.heading;driving=null;applyCameraMode();toast("VEHICLE EXITED");return;}
  toast("NO SAFE EXIT");return;
 }
 const c=nearestCar();if(!c){toast("MOVE CLOSER TO A VEHICLE");return}
 driving=c;c.speed=0;yaw=c.heading;pitch=0;firstPerson=false;aiming=false;heldFire=false;touchFiring=false;playerRoot.position.copyFrom(c.root.position);applyCameraMode();toast("DRIVING // WASD · E EXIT");
}
function vehicleBlocked(c:DriveCar,x:number,z:number,h:number){
 for(const a of [-1.65,0,1.65])for(const b of [-.83,.83]){
  if(collides(x+Math.sin(h)*a+Math.cos(h)*b,z+Math.cos(h)*a-Math.sin(h)*b))return true;
 }
 return cars.some(v=>v!==c&&Math.hypot(x-v.root.position.x,z-v.root.position.z)<3.25);
}
function driveTick(c:DriveCar,dt:number,f:number,steer:number){
 const target=f>=0?f*22:f*8;
 c.speed=Scalar.Lerp(c.speed,target,Math.min(1,dt*(Math.abs(f)>.03?1.8:4)));
 if(keys.has("Space"))c.speed*=Math.max(0,1-dt*6);
 const h=c.heading+steer*Math.min(1,Math.abs(c.speed)/3)*Math.sign(c.speed)*1.35*dt;
 const p=c.root.position,x=p.x+Math.sin(h)*c.speed*dt,z=p.z+Math.cos(h)*c.speed*dt;
 if(!vehicleBlocked(c,x,z,h)){p.x=x;p.z=z;c.heading=h;for(const w of c.wheels)w.rotation.y+=c.speed*dt/.415;}else c.speed=0;
 p.y=elevation(p.x,p.z);c.root.rotation.y=c.heading;
 playerRoot.position.copyFrom(p);yaw=c.heading;pitch=0;
 const goal=p.add(new Vector3(-Math.sin(yaw)*6.8,3.5,-Math.cos(yaw)*6.8));goal.y=Math.max(goal.y,elevation(goal.x,goal.z)+.8);
 camera.position=Vector3.Lerp(camera.position,goal,Math.min(1,dt*5));camera.setTarget(p.add(new Vector3(Math.sin(yaw)*5,1.2,Math.cos(yaw)*5)));
}
const carButton=document.createElement("button");carButton.textContent="ENTER SUV / E";carButton.style.cssText="position:absolute;right:24px;top:55%;z-index:9;padding:12px;background:#12202de6;color:#ffda82;border:1px solid #839399;border-radius:5px;display:none";$("app").append(carButton);
carButton.addEventListener("pointerdown",e=>{e.preventDefault();e.stopPropagation();toggleCar()});
window.addEventListener("keydown",e=>{if(e.code==="KeyE"&&!e.repeat)toggleCar()});
function updateCarUI(){const show=gameState==="playing"&&(!!driving||!!nearestCar());carButton.style.display=show?"block":"none";carButton.textContent=driving?"EXIT / E · "+Math.round(Math.abs(driving.speed)*3.6)+" km/h":"ENTER SUV / E";}

let heldFire=false,firstPerson=false;let health=100,ammo=30,reserve=180,kills=0,score=0,wave=1,fireTimer=0,reloadTimer=0,spawnTimer=0,yaw=0,pitch=0,sprint=false;
const keys=new Set<string>();const move={x:0,y:0};let touchFiring=false,joystickPointer=-1,aimPointer=-1,lastAim={x:0,y:0};
function toast(t:string){$("toast").textContent=t;window.setTimeout(()=>{if($("toast").textContent===t)$("toast").textContent=""},1800)}
function updateUI(){$("wave").textContent=freeRoam?"PATROL "+wave:"WAVE "+wave+"/"+totalWaves();$("kills").textContent="KILLS "+kills;$("score").textContent="SCORE "+score;$("healthText").textContent=Math.ceil(health)+" / 100";$("healthFill").style.width=health+"%";$("ammo").innerHTML=ammo+' <small>/ '+reserve+'</small>';$("reloadStatus").textContent=reloadTimer>0?"RELOADING...":"";$("weaponName").textContent=weapons[weaponIndex].name;$("mapName").textContent=(campaign?"LEVEL "+(currentLevel+1)+" / 5 · ":"")+maps[currentMap];$("objective").textContent=freeRoam?"OPEN WORLD // EXPLORE & SURVIVE":(campaign?"CAMPAIGN":"SURVIVAL")+" // SURVIVE "+totalWaves()+" WAVES";$("scopeStatus").textContent=aiming?scopes[scopeIndex]+"× SCOPE":"SCOPE "+scopes[scopeIndex]+"×";}
function spawnWave(){
 for(let i=enemies.length-1;i>=0;i--)if(!enemies[i].alive)enemies.splice(i,1);
 const count=Math.min((campaign?3+currentLevel:5)+wave*2,20);for(let i=0;i<count;i++){
 let x=0,z=0,found=false;
 for(let t=0;t<60;t++){const a=Math.random()*Math.PI*2,d=18+Math.random()*23;x=playerRoot.position.x+Math.sin(a)*d;z=playerRoot.position.z+Math.cos(a)*d;if(!collides(x,z)&&enemies.every(e=>Vector3.Distance(e.root.position,new Vector3(x,0,z))>3)){found=true;break}}
 if(found)robot(x,z,bossWave()&&!enemies.some(e=>e.alive&&e.type===3)?3:(wave>=3||campaign&&currentLevel>=3)&&i%5===0?5:i%4===0?4:i%6===0?2:i%3===0?1:0)
 }
 if(!enemies.some(e=>e.alive)){for(let i=0;i<32;i++){const a=i*Math.PI/16,x=playerRoot.position.x+Math.sin(a)*12,z=playerRoot.position.z+Math.cos(a)*12;if(!collides(x,z)){robot(x,z,bossWave()?3:4);break}}}
 toast(bossWave()?"BOSS WAVE "+wave:"WAVE "+wave+" // INCOMING HOSTILES")
}
function start(){for(const e of enemies){if(e.alive){e.visual?.dispose();e.parts.forEach(p=>p.dispose());e.root.dispose()}}enemies.length=0;campaign=modeSelect.value==="campaign";freeRoam=modeSelect.value==="roam";currentLevel=Math.max(0,Math.min(campaign?unlocked:4,Number(mapSelect.value)||0));mapSelect.value=String(currentLevel);nextMission.classList.add("hidden");if(freeRoam){currentLevel=0;mapSelect.value="0";}buildMap(currentLevel);resetCars();weaponIndex=Number($<HTMLSelectElement>("weaponSelect").value);weapons.forEach((w,i)=>ammoState[i]={ammo:w.mag,reserve:w.reserve});scopeIndex=Number($<HTMLSelectElement>("scopeSelect").value);aiming=false;firstPerson=false;camera.fov=.93;applyCameraMode();buildGun();health=100;ammo=weapons[weaponIndex].mag;reserve=weapons[weaponIndex].reserve;kills=0;score=0;wave=1;spawnTimer=0;fireTimer=0;reloadTimer=0;playerRoot.position.set(0,0,0);yaw=0;pitch=0;keys.clear();heldFire=false;touchFiring=false;move.x=0;move.y=0;gameState="playing";$("menu").classList.add("hidden");$("newMission").classList.add("hidden");$("start").textContent="RESUME";spawnWave();updateUI();if(matchMedia("(pointer:fine)").matches)canvas.requestPointerLock?.()}
function pause(){if(gameState==="playing"){gameState="paused";heldFire=false;touchFiring=false;keys.clear();aiming=false;applyCameraMode();$("menu").classList.remove("hidden");$("start").textContent="RESUME GAME";$("newMission").classList.remove("hidden");$("menu").querySelector("h1")!.innerHTML='GAME <em>PAUSED</em>';document.exitPointerLock?.()}else if(gameState==="paused"){gameState="playing";$("menu").classList.add("hidden");if(matchMedia("(pointer:fine)").matches)canvas.requestPointerLock?.()}}
function reload(){if(reloadTimer>0||ammo===weapons[weaponIndex].mag||reserve<=0||gameState!=="playing")return;reloadTimer=weapons[weaponIndex].reload;toast("RELOADING")}
let audio:AudioContext|undefined;function playShot(){try{audio??=new AudioContext();if(audio.state==="suspended")void audio.resume();const t=audio.currentTime;const n=audio.createBuffer(1,Math.floor(audio.sampleRate*.12),audio.sampleRate);const data=n.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.exp(-i/(data.length*.13));const source=audio.createBufferSource();source.buffer=n;const filter=audio.createBiquadFilter();filter.type="lowpass";filter.frequency.value=weaponIndex===2?850:1800;const gain=audio.createGain();gain.gain.value=.19;source.connect(filter).connect(gain).connect(audio.destination);source.start(t)}catch{}}
function shoot(){if(driving||gameState!=="playing"||fireTimer>0||reloadTimer>0)return;if(ammo<=0){reload();return}ammo--;fireTimer=weapons[weaponIndex].delay;
const origin=aiming||firstPerson?camera.position.clone():playerRoot.position.add(new Vector3(0,1.55,0));playShot();
const aimRay=camera.getForwardRay(weapons[weaponIndex].range);const aimPoint=aimRay.origin.add(aimRay.direction.scale(35));
const dir=aimPoint.subtract(origin).normalize();
shotVisuals.fire(origin.add(dir.scale(.65)));visualRecoil=.07;
const tracer=MeshBuilder.CreateLines("tracer",{points:[origin,origin.add(dir.scale(22))]},scene);tracer.color=new Color3(1,.67,.18);setTimeout(()=>tracer.dispose(),55);
let hitTarget:typeof enemies[number]|undefined;let hitDistance=Infinity;
for(const e of enemies){if(!e.alive)continue;const radius=e.type===3?3.4:e.type===2?1.7:e.type===5?.85:1.05;const center=e.root.position.add(new Vector3(0,1.3*(e.type===3?3.2:e.type===2?1.55:e.type===5?.62:1),0));const along=Vector3.Dot(center.subtract(origin),dir);if(along<0||along>weapons[weaponIndex].range)continue;const near=origin.add(dir.scale(along));if(Vector3.Distance(near,center)<radius&&along<hitDistance){hitTarget=e;hitDistance=along}}
if(hitTarget&&!blockers.some(b=>{for(let d=0;d<hitDistance;d+=.5){const p=origin.add(dir.scale(d));if(p.y-elevation(p.x,p.z)<6&&Math.abs(p.x-b.x)<b.w/2&&Math.abs(p.z-b.z)<b.d/2)return true}return false})){hitTarget.hp-=weapons[weaponIndex].damage;const flash=MeshBuilder.CreateSphere("impact",{diameter:.25},scene);flash.position=origin.add(dir.scale(hitDistance));flash.material=orange;setTimeout(()=>flash.dispose(),75);if(hitTarget.hp<=0){hitTarget.alive=false;kills++;score+=hitTarget.type===3?1000:hitTarget.type===2?250:100;addCoins(hitTarget.type===3?100:hitTarget.type===2?25:10);hitTarget.visual?.dispose();hitTarget.parts.forEach(p=>p.dispose());hitTarget.root.dispose();toast("+ "+(hitTarget.type===2?250:100)+" // ROBOT DESTROYED")}}
updateUI()}
function collides(x:number,z:number){const limit=currentMap===0?CITY_LIMIT:ARENA_LIMIT;if(Math.abs(x)>limit||Math.abs(z)>limit)return true;return blockers.some(b=>Math.abs(x-b.x)<b.w/2+.5&&Math.abs(z-b.z)<b.d/2+.5)}
window.addEventListener("keydown",e=>{keys.add(e.code);if(["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.code))e.preventDefault();if(e.code==="KeyR")reload();if(e.code==="Escape")pause();if(e.code==="KeyQ"&&!e.repeat&&gameState==="playing")toggleScope();if(/^Digit[1-5]$/.test(e.code)&&!e.repeat&&gameState==="playing")switchWeapon(Number(e.code.slice(-1))-1);if(e.code==="KeyV"&&!e.repeat&&!driving){firstPerson=!firstPerson;applyCameraMode()}});
window.addEventListener("keyup",e=>keys.delete(e.code));
canvas.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse"&&gameState==="playing"){if(e.button===2){toggleScope();return}if(e.button!==0)return;if(document.pointerLockElement!==canvas)canvas.requestPointerLock?.();else{heldFire=true;shoot()}}});
canvas.addEventListener("contextmenu",e=>e.preventDefault());window.addEventListener("pointerup",e=>{if(e.button===0)heldFire=false});window.addEventListener("blur",()=>{heldFire=false;touchFiring=false;keys.clear();if(gameState==="playing")pause()});
window.addEventListener("mousemove",e=>{if(document.pointerLockElement===canvas&&gameState==="playing"){yaw+=e.movementX*.0025;pitch=Scalar.Clamp(pitch-e.movementY*.002,-.45,.8)}});
$("start").addEventListener("click",()=>{if(gameState==="paused"){gameState="playing";$("menu").classList.add("hidden");if(matchMedia("(pointer:fine)").matches)canvas.requestPointerLock?.()}else start()});
$("pause").addEventListener("click",pause);
$("reload").addEventListener("pointerdown",e=>{e.preventDefault();reload()});
$("fire").addEventListener("pointerdown",e=>{e.preventDefault();touchFiring=true;shoot()});
for(const ev of ["pointerup","pointercancel","pointerleave"])$("fire").addEventListener(ev,()=>touchFiring=false);
$("sprint").addEventListener("pointerdown",()=>sprint=true);
for(const ev of ["pointerup","pointercancel","pointerleave"])$("sprint").addEventListener(ev,()=>sprint=false);
$("aim").addEventListener("pointerdown",()=>toggleScope());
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

// Shared reverse navigation field: one search for all robots, rebuilt only on map/target changes.
const NAV_STEP=3,NAV_SIDE=157,NAV_ORIGIN=-234,NAV_COUNT=NAV_SIDE*NAV_SIDE;
const navOpen=new Uint8Array(NAV_COUNT),navDist=new Int32Array(NAV_COUNT),navQueue=new Int32Array(NAV_COUNT);
const navEdges=new Uint8Array(NAV_COUNT);
const navDirections=[[1,0],[-1,0],[0,1],[0,-1]];
let navMap=-1,navTarget=-1,navWait=0;
const navX=(i:number)=>NAV_ORIGIN+(i%NAV_SIDE)*NAV_STEP;
const navZ=(i:number)=>NAV_ORIGIN+Math.floor(i/NAV_SIDE)*NAV_STEP;
function navClear(ax:number,az:number,bx:number,bz:number){
 if(collides(bx,bz))return false;
 const minX=Math.min(ax,bx),maxX=Math.max(ax,bx),minZ=Math.min(az,bz),maxZ=Math.max(az,bz);
 for(const b of blockers){
  if(b.x+b.w/2+.5<minX||b.x-b.w/2-.5>maxX||b.z+b.d/2+.5<minZ||b.z-b.d/2-.5>maxZ)continue;
  let lo=0,hi=1;
  const bounds=[[ax,bx-ax,b.x-b.w/2-.5,b.x+b.w/2+.5],[az,bz-az,b.z-b.d/2-.5,b.z+b.d/2+.5]];
  for(const [p,d,min,max] of bounds){
   if(Math.abs(d)<1e-9){if(p<=min||p>=max){lo=2;break;}continue;}
   const t0=(min-p)/d,t1=(max-p)/d;lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));
   if(lo>=hi)break;
  }
  if(lo<hi&&hi>0&&lo<1)return false;
 }
 return true;
}
function navNearest(x:number,z:number,reachable=false){
 const cx=Math.round((x-NAV_ORIGIN)/NAV_STEP),cz=Math.round((z-NAV_ORIGIN)/NAV_STEP);
 let best=-1,bestD=Infinity;
 for(let dz=-3;dz<=3;dz++)for(let dx=-3;dx<=3;dx++){
  const ix=cx+dx,iz=cz+dz;if(ix<0||iz<0||ix>=NAV_SIDE||iz>=NAV_SIDE)continue;
  const i=iz*NAV_SIDE+ix;if(!navOpen[i]||(reachable&&navDist[i]<0))continue;
  const d=Math.hypot(navX(i)-x,navZ(i)-z);
  if(d<bestD&&navClear(x,z,navX(i),navZ(i))){best=i;bestD=d}
 }
 return best;
}
function refreshNav(dt:number){
 navWait-=dt;
 if(navMap!==currentMap){navMap=currentMap;navTarget=-1;navWait=0;navEdges.fill(0);
  for(let i=0;i<NAV_COUNT;i++)navOpen[i]=collides(navX(i),navZ(i))?0:1;
  for(let i=0;i<NAV_COUNT;i++){if(!navOpen[i])continue;const x=i%NAV_SIDE,z=Math.floor(i/NAV_SIDE);
   for(let d=0;d<4;d++){const [dx,dz]=navDirections[d],nx=x+dx,nz=z+dz;if(nx<0||nz<0||nx>=NAV_SIDE||nz>=NAV_SIDE)continue;
    const j=nz*NAV_SIDE+nx;if(navOpen[j]&&navClear(navX(i),navZ(i),navX(j),navZ(j)))navEdges[i]|=1<<d;
   }
  }
 }
 if(navWait>0)return;navWait=.4;
 const target=navNearest(playerRoot.position.x,playerRoot.position.z);
 if(target===navTarget&&target>=0)return;
 navTarget=target;navDist.fill(-1);if(target<0)return;
 let head=0,tail=0;navQueue[tail++]=target;navDist[target]=0;
 while(head<tail){const i=navQueue[head++],x=i%NAV_SIDE,z=Math.floor(i/NAV_SIDE);
  for(let d=0;d<4;d++){if(!(navEdges[i]&(1<<d)))continue;const [dx,dz]=navDirections[d],nx=x+dx,nz=z+dz;
   const j=nz*NAV_SIDE+nx;if(navDist[j]>=0)continue;
   navDist[j]=navDist[i]+1;navQueue[tail++]=j;
  }
 }
}
const navWaypoints=new WeakMap<object,{cell:number,map:number}>();
function navGoal(x:number,z:number,px:number,pz:number,key:object){
 if(navClear(x,z,px,pz)){navWaypoints.delete(key);return {x:px,z:pz};}
 let state=navWaypoints.get(key);
 if(!state||state.map!==navMap||navDist[state.cell]<0||!navClear(x,z,navX(state.cell),navZ(state.cell))){
  const i=navNearest(x,z,true);if(i<0)return null;
  state={cell:i,map:navMap};navWaypoints.set(key,state);
 }
 const i=state.cell;
 if(Math.hypot(navX(i)-x,navZ(i)-z)>.015)return {x:navX(i),z:navZ(i)};
 let best=i;const ix=i%NAV_SIDE,iz=Math.floor(i/NAV_SIDE);
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=ix+dx,nz=iz+dz;if(nx<0||nz<0||nx>=NAV_SIDE||nz>=NAV_SIDE)continue;
  const j=nz*NAV_SIDE+nx;if(navDist[j]>=0&&navDist[j]<navDist[best]&&navClear(x,z,navX(j),navZ(j)))best=j;
 }
 if(best===i)return null;
 state.cell=best;return {x:navX(best),z:navZ(best)};
}
function robotLOS(ax:number,az:number,bx:number,bz:number){
 const n=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)/.3));
 for(let j=1;j<n;j++){const x=ax+(bx-ax)*j/n,z=az+(bz-az)*j/n;if(blockers.some(b=>Math.abs(x-b.x)<b.w/2&&Math.abs(z-b.z)<b.d/2))return false;}
 return true;
}
function tick(dt:number){if(gameState!=="playing")return;
fireTimer=Math.max(0,fireTimer-dt);if(reloadTimer>0){reloadTimer=Math.max(0,reloadTimer-dt);if(reloadTimer===0){const n=Math.min(weapons[weaponIndex].mag-ammo,reserve);ammo+=n;reserve-=n}}
if(heldFire||touchFiring||keys.has("Space"))shoot();
let forward=(keys.has("KeyW")||keys.has("ArrowUp")?1:0)-(keys.has("KeyS")||keys.has("ArrowDown")?1:0)+move.y;
let sideways=(keys.has("KeyD")||keys.has("ArrowRight")?1:0)-(keys.has("KeyA")||keys.has("ArrowLeft")?1:0)+move.x;
const size=Math.hypot(forward,sideways);if(size>1){forward/=size;sideways/=size}
if(driving){driveTick(driving,dt,forward,sideways);}else{
const speed=(keys.has("ShiftLeft")||keys.has("ShiftRight")||sprint?8.1:5.3)*dt;
const dx=(Math.sin(yaw)*forward+Math.cos(yaw)*sideways)*speed,dz=(Math.cos(yaw)*forward-Math.sin(yaw)*sideways)*speed;
if(!collides(playerRoot.position.x+dx,playerRoot.position.z)&&!cars.some(c=>Math.hypot(c.root.position.x-playerRoot.position.x-dx,c.root.position.z-playerRoot.position.z)<1.65))playerRoot.position.x+=dx;
if(!collides(playerRoot.position.x,playerRoot.position.z+dz)&&!cars.some(c=>Math.hypot(c.root.position.x-playerRoot.position.x,c.root.position.z-playerRoot.position.z-dz)<1.65))playerRoot.position.z+=dz;
playerRoot.position.y=elevation(playerRoot.position.x,playerRoot.position.z);playerRoot.rotation.y=yaw;soldierVisual?.animate(size>.05);soldierVisual?.ground();const palm=soldierVisual?.hand();if(palm){playerRoot.computeWorldMatrix(true);const local=Vector3.TransformCoordinates(palm,playerRoot.getWorldMatrix().clone().invert());weaponRoot.position.copyFrom(local.add(new Vector3(0,.025,[.20,.14,.24,.29,.10][weaponIndex]))); }for(let i=0;i<legs.length;i++)legs[i].rotation.x=size>.05?Math.sin(performance.now()*.012+i*Math.PI)*.48:0;
const back=new Vector3(-Math.sin(yaw)*3.8+Math.cos(yaw)*1.10,2.45-pitch*2,-Math.cos(yaw)*3.8-Math.sin(yaw)*1.10);
const goal=playerRoot.position.add(firstPerson||aiming?new Vector3(0,1.9,0):back);goal.y=Math.max(goal.y,elevation(goal.x,goal.z)+.7);camera.position=firstPerson||aiming?goal:Vector3.Lerp(camera.position,goal,Math.min(1,dt*8));
camera.setTarget(playerRoot.position.add(new Vector3(Math.sin(yaw)*9,1.55+Math.sin(pitch)*9,Math.cos(yaw)*9)));
}
refreshNav(dt);
for(const e of enemies){
 if(!e.alive||gameState!=="playing")continue;
 const p=playerRoot.position,r=e.root.position;
 const ranges=[11,2.4,13,17,19,15],stop=[8,1.55,10,13,15,11],damage=[5,10,9,17,7,4],cooldown=[2.3,1.1,2.7,2.2,1.7,2.1];
 const ranged=e.type!==1;let dx=p.x-r.x,dz=p.z-r.z,dist=Math.hypot(dx,dz);
 let clear=robotLOS(r.x,r.z,p.x,p.z),moving=false;
 r.y=elevation(r.x,r.z)+(e.type===5?.95+Math.sin(performance.now()*.004)*.25:.045);
 if(dist>stop[e.type]||!clear){
  const goal=navGoal(r.x,r.z,p.x,p.z,e.root);
  if(goal){let vx=goal.x-r.x,vz=goal.z-r.z;const len=Math.hypot(vx,vz);
   if(len>.001){vx/=len;vz/=len;
    let sx=vx,sz=vz;
    for(const other of enemies){if(other===e||!other.alive)continue;const ox=r.x-other.root.position.x,oz=r.z-other.root.position.z,d=Math.hypot(ox,oz);if(d>.01&&d<1.65){sx+=ox/d*(1.65-d)*.4;sz+=oz/d*(1.65-d)*.4;}}
    const sl=Math.hypot(sx,sz)||1,step=Math.min(e.speed*dt,len);
    for(const [ux,uz] of (len<.5?[[vx,vz]]:[[sx/sl,sz/sl],[vx,vz]])){const nx=r.x+ux*step,nz=r.z+uz*step;if(navClear(r.x,r.z,nx,nz)){r.x=nx;r.z=nz;moving=true;break}}
    if(moving)e.root.rotation.y=Math.atan2(vx,vz);
   }
  }
 }
 r.y=elevation(r.x,r.z)+(e.type===5?.95+Math.sin(performance.now()*.004)*.25:.045);dx=p.x-r.x;dz=p.z-r.z;dist=Math.hypot(dx,dz);clear=robotLOS(r.x,r.z,p.x,p.z);
 e.attack=Math.max(0,e.attack-dt);
 if(!moving||clear)e.root.rotation.y=Math.atan2(dx,dz);
 e.visual?.animate(moving);e.visual?.ground();
 if(clear&&dist<=ranges[e.type]&&e.attack<=0){
  e.attack=cooldown[e.type];
  if(ranged){const origin=r.add(new Vector3(0,1.4,0));const shot=MeshBuilder.CreateLines("enemy shot",{points:[origin,p.add(new Vector3(0,1.3,0))]},scene);shot.color=new Color3(1,.16,.06);shot.isPickable=false;setTimeout(()=>shot.dispose(),110);}
  const hit=MeshBuilder.CreateSphere("enemy attack flash",{diameter:.18,segments:6},scene);hit.position=r.add(new Vector3(Math.sin(e.root.rotation.y)*.65,1.4,Math.cos(e.root.rotation.y)*.65));hit.material=red;hit.isPickable=false;setTimeout(()=>hit.dispose(),120);
  health=Math.max(0,health-damage[e.type]);$("healthFill").animate([{filter:"brightness(3)"},{filter:"brightness(1)"}],{duration:250});
  if(health===0){nextMission.classList.add("hidden");gameState="dead";heldFire=false;touchFiring=false;$("menu").classList.remove("hidden");$("menu").querySelector("h1")!.innerHTML='MISSION <em>FAILED</em>';$("start").textContent="REDEPLOY SOLDIER";document.exitPointerLock?.()}
 }
}
if(enemies.every(e=>!e.alive)){spawnTimer+=dt;if(spawnTimer>2.6){if(!freeRoam&&wave>=totalWaves()){gameState="dead";heldFire=false;touchFiring=false;aiming=false;applyCameraMode();addCoins(campaign?missions[currentLevel].reward:150);
if(campaign){unlocked=Math.max(unlocked,Math.min(4,currentLevel+1));if(currentLevel===4)completed=true;try{localStorage.setItem("ra-campaign-v1",JSON.stringify({unlocked,completed}))}catch{}refreshCampaign();if(currentLevel<4)nextMission.classList.remove("hidden")}
$("menu").classList.remove("hidden");$("menu").querySelector("h1")!.innerHTML=campaign?(currentLevel===4?"CAMPAIGN <em>COMPLETE</em>":"LEVEL "+(currentLevel+1)+" <em>COMPLETE</em>"):"MISSION <em>COMPLETE</em>";$("start").textContent="PLAY AGAIN";$("newMission").classList.remove("hidden");document.exitPointerLock?.();updateUI();return}wave++;spawnTimer=0;health=Math.min(100,health+25);reserve+=weapons[weaponIndex].mag*3;addCoins(25);spawnWave()}}
updateUI()}
function applyCameraMode(){const visible=!driving&&!firstPerson&&!aiming;if(soldierVisual){for(const n of playerRoot.getChildren())if(n.name==="soldier visual"&&n instanceof TransformNode)n.setEnabled(visible)}else for(const m of playerParts)m.setEnabled(visible);if(gunVisual){gunVisual.pivot.setEnabled(visible);for(const m of gunParts)m.setEnabled(false)}else for(const m of gunParts)m.setEnabled(visible);$("scopeOverlay").classList.toggle("hidden",!aiming);visualFov=aiming?2*Math.atan(Math.tan(.93/2)/scopes[scopeIndex]):.93}
const ammoState=weapons.map(w=>({ammo:w.mag as number,reserve:w.reserve as number}));
function switchWeapon(index:number){if(driving||gameState!=="playing"||index===weaponIndex)return;ammoState[weaponIndex]={ammo,reserve};weaponIndex=index;({ammo,reserve}=ammoState[index]);reloadTimer=0;fireTimer=.2;buildGun();updateUI()}
function toggleScope(){if(driving||gameState!=="playing")return;aiming=!aiming;applyCameraMode();updateUI()}
$("scopeStatus").addEventListener("click",toggleScope);$("newMission").addEventListener("click",()=>{if(gameState==="paused"||gameState==="dead")start()});$("nextWeapon").addEventListener("click",()=>switchWeapon((weaponIndex+1)%weapons.length));
$("buySkin").addEventListener("click",()=>{const i=Number($<HTMLSelectElement>("skinSelect").value);if(!profile.owned.includes(i)){if(profile.coins<skins[i].cost){$("shopMessage").textContent="Not enough coins";return}profile.coins-=skins[i].cost;profile.owned.push(i)}profile.skin=i;weaponMat.diffuseColor=Color3.FromHexString(skins[i].color);buildGun();saveProfile(profile);refreshShop();$("shopMessage").textContent=skins[i].name+" equipped"});
refreshShop();buildGun();
$("cameraMode").addEventListener("click",()=>{if(driving)return;firstPerson=!firstPerson;applyCameraMode()});
// Tactical overview uses the same collision footprints as gameplay.
const overview=document.createElement("div");overview.style.cssText="position:absolute;inset:0;z-index:15;background:#07101bd9;display:none;align-items:center;justify-content:center;flex-direction:column;gap:10px;color:#eaf1f8;pointer-events:none";
const mapTitle=document.createElement("strong");mapTitle.textContent="TACTICAL MAP · M TO CLOSE";overview.append(mapTitle);
const mapCanvas=document.createElement("canvas");mapCanvas.width=480;mapCanvas.height=480;mapCanvas.style.cssText="width:min(76vw,65vh);height:auto;border:1px solid #a4b1ae;box-shadow:0 0 30px #0008";overview.append(mapCanvas);
const legend=document.createElement("div");legend.textContent="▲ PLAYER   ·   RED ROBOTS   ·   GRAY STRUCTURES   ·   BLUE VEHICLES";legend.style.fontSize="12px";overview.append(legend);$("app").append(overview);
const openMapButton=document.createElement("button");openMapButton.textContent="MAP / M";openMapButton.style.cssText="position:absolute;right:26px;top:345px;z-index:16;padding:9px 13px;background:#101c29dd;color:#f8d77b;border:1px solid #80949f;border-radius:3px";$("app").append(openMapButton);
let mapOpen=false;
function toggleOverview(){if(gameState!=="playing"&&!mapOpen)return;mapOpen=!mapOpen;overview.style.display=mapOpen?"flex":"none";openMapButton.textContent=mapOpen?"CLOSE MAP":"MAP / M";}
openMapButton.addEventListener("click",toggleOverview);window.addEventListener("keydown",e=>{if(e.code==="KeyM"&&!e.repeat)toggleOverview()});
const mapCtx=mapCanvas.getContext("2d")!;
function drawOverview(){
 if(mapOpen&&gameState!=="playing"){mapOpen=false;overview.style.display="none";openMapButton.textContent="MAP / M";}
 if(!mapOpen)return;
 const c=mapCtx,limit=currentMap===0?240:62.5,k=240/limit,px=(x:number)=>240+x*k,pz=(z:number)=>240-z*k;
 c.fillStyle="#34433a";c.fillRect(0,0,480,480);
 if(currentMap===0){
  c.fillStyle="#777b73";c.fillRect(px(-62.5),pz(62.5),125*k,125*k);
  c.fillStyle="#44504e";c.fillRect(px(-9),0,18*k,480);c.fillRect(0,pz(7.5),480,15*k);
  for(const x of [-98,98])c.fillRect(px(x-5.5),0,11*k,480);
  for(const z of [-98,98])c.fillRect(0,pz(z+5.5),480,11*k);
  c.font="12px sans-serif";c.textAlign="center";c.fillStyle="#e9dfb3";
  for(const [label,x,z] of [["DOWNTOWN",0,35],["RESIDENTIAL",150,90],["INDUSTRIAL",-157,105],["WOODLAND",164,-110],["FARMLAND",-165,-110]] as [string,number,number][])c.fillText(label,px(x),pz(z));
 }
 c.fillStyle="#92989b";for(const b of blockers)c.fillRect(px(b.x-b.w/2),pz(b.z+b.d/2),Math.max(1,b.w*k),Math.max(1,b.d*k));
 for(const e of enemies){if(!e.alive)continue;c.fillStyle="#ff5151";c.beginPath();c.arc(px(e.root.position.x),pz(e.root.position.z),e.type===3?5:3,0,Math.PI*2);c.fill()}
 c.fillStyle="#65c8ff";for(const car of cars)c.fillRect(px(car.root.position.x)-3,pz(car.root.position.z)-3,6,6);
 c.save();c.translate(px(playerRoot.position.x),pz(playerRoot.position.z));c.rotate(yaw);c.fillStyle="#ffdb57";c.beginPath();c.moveTo(0,-9);c.lineTo(6,6);c.lineTo(-6,6);c.closePath();c.fill();c.restore();
}
const radar=$<HTMLCanvasElement>("radar");const rc=radar.getContext("2d")!;
function drawRadar(){rc.clearRect(0,0,128,128);rc.fillStyle="#08101dcc";rc.beginPath();rc.arc(64,64,63,0,Math.PI*2);rc.fill();rc.strokeStyle="#8ca0a5";rc.stroke();rc.strokeStyle="#ffffff22";rc.beginPath();rc.arc(64,64,32,0,Math.PI*2);rc.stroke();for(const e of enemies){if(!e.alive)continue;const dx=e.root.position.x-playerRoot.position.x,dz=e.root.position.z-playerRoot.position.z;const x=64+(dx*Math.cos(yaw)-dz*Math.sin(yaw))*1.4,y=64-(dx*Math.sin(yaw)+dz*Math.cos(yaw))*1.4;if(Math.hypot(x-64,y-64)>59)continue;rc.fillStyle=e.type===3?"#ffad34":"#ff403e";rc.beginPath();rc.arc(x,y,e.type===3?5:3,0,Math.PI*2);rc.fill()}rc.fillStyle="#ffde66";rc.beginPath();rc.moveTo(64,55);rc.lineTo(59,69);rc.lineTo(69,69);rc.closePath();rc.fill()}
const deploy=$<HTMLButtonElement>("start");deploy.disabled=true;deploy.textContent="LOADING MODELS…";models.load(message=>{deploy.textContent=message}).then(()=>{soldierVisual=models.attach("soldier",playerRoot,playerParts,2.25);currentMap=-1;buildMap(0);buildGun();applyCameraMode();const missing=["soldier","robot","ar","boss"].filter(k=>!models.has(k as ModelKind));$("assetStatus").textContent=missing.length?"Missing art: "+missing.join(", ")+" — run npm run assets":"Detailed art pack loaded";}).catch(console.warn).finally(()=>{deploy.disabled=false;deploy.textContent="DEPLOY SOLDIER"});
engine.runRenderLoop(()=>{const dt=Math.min(engine.getDeltaTime()/1000,.05);tick(dt);shotVisuals.tick(dt);camera.fov=Scalar.Lerp(camera.fov,visualFov,1-Math.exp(-dt*14));visualRecoil*=Math.exp(-dt*18);if(gunVisual){gunVisual.pivot.position.z=-visualRecoil}scene.render();drawRadar();drawOverview();updateCarUI();quality.update(gameState==="playing")});
window.addEventListener("resize",()=>engine.resize());
updateUI();
