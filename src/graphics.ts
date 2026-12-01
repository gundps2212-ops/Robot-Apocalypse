import { Engine, Scene, UniversalCamera, ShadowGenerator, GlowLayer, DefaultRenderingPipeline, SSAO2RenderingPipeline, Mesh, MeshBuilder, StandardMaterial, Color3, Vector3, VertexData, VertexBuffer, TransformNode } from "@babylonjs/core";

const levels=["low","medium","high","ultra"] as const;
type Level=typeof levels[number];
export class VisualQuality {
 private pipeline:DefaultRenderingPipeline|undefined;
 private ao:SSAO2RenderingPipeline|undefined;
 private requested="auto"; private level=1; private last=0; private slow=0;private fast=0;
 private mobile=matchMedia("(pointer:coarse)").matches;
 constructor(private engine:Engine,private scene:Scene,private camera:UniversalCamera,private shadow:ShadowGenerator,private glow:GlowLayer){
  const control=document.getElementById("qualitySelect") as HTMLSelectElement;
  try{this.requested=localStorage.getItem("ra-graphics")||"auto"}catch{}
  if(!["auto",...levels].includes(this.requested))this.requested="auto";
  control.value=this.requested;control.addEventListener("change",()=>{this.requested=control.value;try{localStorage.setItem("ra-graphics",this.requested)}catch{}this.apply(this.requested==="auto"?(this.mobile?1:2):levels.indexOf(this.requested as Level));});
  this.apply(this.requested==="auto"?(this.mobile?1:2):levels.indexOf(this.requested as Level));
 }
 private apply(i:number){
  this.level=Math.max(0,Math.min(3,i));const q=this.level;
  this.engine.setHardwareScalingLevel([2,1.5,1.12,1][q]*Math.max(1,window.devicePixelRatio/(this.mobile?1.5:2)));
  this.scene.shadowsEnabled=q>0;this.scene.environmentIntensity=[.55,.75,.9,1][q];
  this.shadow.useBlurExponentialShadowMap=q>=2;this.shadow.useExponentialShadowMap=q===1;this.shadow.blurKernel=q===3?24:12;
  this.glow.intensity=[.10,.22,.3,.42][q];
  try{
   this.ao?.dispose();this.ao=undefined;
   this.pipeline?.dispose();this.pipeline=undefined;
   if(q>=1){
    const p=new DefaultRenderingPipeline("DarkCore rendering",true,this.scene,[this.camera]);this.pipeline=p;p.fxaaEnabled=true;p.bloomEnabled=q>=2;p.bloomThreshold=.85;p.bloomWeight=.10;p.bloomScale=.5;p.samples=q>=3?2:1;
    if(q===3&&this.engine.webGLVersion>=2){try{this.ao=new SSAO2RenderingPipeline("DarkCore AO",this.scene,{ssaoRatio:.5,blurRatio:.5},[this.camera],true);this.ao.totalStrength=.65;this.ao.radius=1.3;this.ao.samples=8;}catch(e){console.warn("AO not supported",e)}}
   }
  }catch(e){console.warn("Optional graphics pipeline unavailable",e);this.pipeline?.dispose();this.pipeline=undefined}
  document.documentElement.dataset.quality=levels[q];
  this.scene.imageProcessingConfiguration.exposure=.96;this.scene.imageProcessingConfiguration.contrast=1.21;this.scene.imageProcessingConfiguration.toneMappingEnabled=true;this.scene.imageProcessingConfiguration.toneMappingType=1;
 }
 update(active:boolean){
  const now=performance.now();if(now-this.last<3000)return;this.last=now;const fps=this.engine.getFps();const label=document.getElementById("qualityReadout");if(label)label.textContent=levels[this.level].toUpperCase()+" · "+Math.round(fps)+" FPS";
  if(!active||this.requested!=="auto"){this.slow=this.fast=0;return}
  this.slow=fps<29?this.slow+1:0;this.fast=fps>54?this.fast+1:0;
  if(this.slow>=2&&this.level>0){this.apply(this.level-1);this.slow=this.fast=0}
  else if(this.fast>=4&&this.level<(this.mobile?1:2)){this.apply(this.level+1);this.slow=this.fast=0}
 }
}

function rng(seed:number){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
export function dressWorld(scene:Scene,shadow:ShadowGenerator,map:number,base:Mesh[],heightAt:(x:number,z:number)=>number=()=>0){
 const random=rng(431+map);const groups:Mesh[][]=[[],[],[],[]];
 const mats=[new StandardMaterial("aged masonry detail",scene),new StandardMaterial("dark steel trim",scene),new StandardMaterial("weathered bark",scene),new StandardMaterial("needle foliage",scene)];
 mats[0].diffuseColor=new Color3(.44,.40,.34);mats[1].diffuseColor=new Color3(.15,.18,.19);mats[2].diffuseColor=new Color3(.25,.17,.10);mats[3].diffuseColor=new Color3(.16,.29,.12);
 for(const m of mats)m.specularColor=new Color3(.035,.035,.035);
 const add=(m:Mesh,i:number)=>{m.material=mats[i];m.isPickable=false;groups[i].push(m);return m};
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,i:number)=>{const m=add(MeshBuilder.CreateBox("visual detail",{width:w,height:h,depth:d},scene),i);m.position.set(x,y,z);return m};
 if(map===0){
  for(const b of base.filter(m=>m.name==="ruined building")){
   const x=b.position.x,z=b.position.z,h=b.getBoundingInfo().boundingBox.extendSize.y*2;const side=x>0?-1:1;
   for(let y=2.7;y<h-.5;y+=3){box(x+side*4.54,y,z,.20,.18,8.15,0);for(let j=-1;j<=1;j++){const zz=z+j*2.45;box(x+side*4.56,y+.6,zz-0.76,.20,1.6,.10,0);box(x+side*4.56,y+.6,zz+0.76,.20,1.6,.10,0);box(x+side*4.56,y+1.36,zz,.20,.12,1.6,0);}}
   for(const dz of [-3.75,3.75])box(x+side*4.58,h/2,z+dz,.28,h,.26,1);
   for(let j=0;j<4;j++){const zz=z-3.2+j*1.9;const rubble=box(x+side*4.5,.1+random()*.2,zz,.6+random()*.4,.25,.55,0);rubble.rotation.y=random()*Math.PI}
   box(x+side*4.3,h+.2,z,.55,.4,8.1,0);
  }
 }else if(map===2){
  for(const crown of base.filter(m=>m.name==="tree crown")){
   const {x,y,z}=crown.position;crown.setEnabled(false);
   const trunk=base.find(m=>m.name==="tree trunk"&&Math.abs(m.position.x-x)<.01&&Math.abs(m.position.z-z)<.01);
   if(trunk){trunk.setEnabled(false);const m=add(MeshBuilder.CreateCylinder("tapered bark",{height:y,diameterTop:.16,diameterBottom:.62,tessellation:9},scene),2);m.position.set(x,y/2,z)}
   for(let j=0;j<6;j++){const t=j/6,cy=y*(.42+t*.58),diameter=(1-t)*2.65+.3;
    const branch=add(MeshBuilder.CreateCylinder("layered needles",{height:y*.32,diameterTop:.02,diameterBottom:diameter,tessellation:9},scene),3);branch.position.set(x,cy,z);branch.rotation.y=random()*Math.PI;
    for(let k=0;k<3;k++){const a=random()*6.28;const foliage=add(MeshBuilder.CreateSphere("needle cluster",{diameter:1,segments:5},scene),3);foliage.position.set(x+Math.sin(a)*diameter*.30,cy-.15,z+Math.cos(a)*diameter*.30);foliage.scaling.set(diameter*.45,.32,diameter*.45)}
   }
  }
 }else if(map===1||map===3){
  for(const b of base.filter(m=>m.name==="cover")){const p=b.position,bb=b.getBoundingInfo().boundingBox.extendSize;
   for(let k=-1;k<=1;k++)box(p.x+k*bb.x*.6,p.y,p.z-bb.z-.03,.12,bb.y*1.8,.14,1);
   box(p.x,p.y+bb.y+.05,p.z,bb.x*1.9,.10,bb.z*1.9,1);
  }
 }
 // Terrain silhouettes outside the original playable 125m arena. No collision or nav changes.
 for(let i=0;i<18;i++){const angle=i*Math.PI/9;const radius=map===0?265+random()*30:100+random()*25;const hill=add(MeshBuilder.CreateSphere("distant terrain",{diameter:1,segments:10},scene),map===2?3:0);hill.position.set(Math.cos(angle)*radius,-7,Math.sin(angle)*radius);hill.scaling.set(38+random()*24,17+random()*23,34+random()*28);}
 const merged:Mesh[]=[];
 for(let i=0;i<groups.length;i++){if(!groups[i].length)continue;const m=Mesh.MergeMeshes(groups[i],true,true);if(m){m.name="DarkCore scenery "+i;m.isPickable=false;m.receiveShadows=true;if(i!==3)shadow.addShadowCaster(m);merged.push(m)}}
 // Original grass blade geometry, clustered on the existing floor, no colliders.
 if(map===2||map===0){const pos:number[]=[],indices:number[]=[],normals:number[]=[];for(let i=0;i<(map===0?12000:2200);i++){const span=map===0?460:116;const x=(random()-.5)*span,z=(random()-.5)*span;if(map===0&&(Math.abs(x)<10||Math.abs(z)<8||Math.abs(Math.abs(x)-98)<7||Math.abs(Math.abs(z)-98)<7))continue;const h=.08+random()*.23,w=.025+random()*.04,a=random()*6.28;const dx=Math.cos(a)*w,dz=Math.sin(a)*w,j=pos.length/3;const y=heightAt(x,z);pos.push(x-dx,y+.025,z-dz,x+dx,y+.025,z+dz,x+dx*.6,y+h,z+dz*.6);indices.push(j,j+1,j+2)}VertexData.ComputeNormals(pos,indices,normals);const data=new VertexData();data.positions=pos;data.indices=indices;data.normals=normals;const blades=new Mesh("ground vegetation",scene);data.applyToMesh(blades);const grassMat=mats[3].clone("grass blades");grassMat.backFaceCulling=false;blades.material=grassMat;blades.isPickable=false;blades.receiveShadows=true;merged.push(blades);}
 return merged;
}
export class ShotVisuals {
 private flash:Mesh;private smoke:Mesh;private light:StandardMaterial;private haze:StandardMaterial;private life=0;
 constructor(scene:Scene){
  this.light=new StandardMaterial("muzzle emission",scene);this.light.emissiveColor=new Color3(1,.52,.09);this.light.disableLighting=true;
  this.haze=new StandardMaterial("muzzle haze",scene);this.haze.diffuseColor=new Color3(.45,.43,.38);this.haze.alpha=.15;this.haze.disableLighting=true;
  this.flash=MeshBuilder.CreateSphere("muzzle flash",{diameter:.16,segments:6},scene);this.flash.material=this.light;this.flash.isPickable=false;
  this.smoke=MeshBuilder.CreateSphere("muzzle smoke",{diameter:.24,segments:6},scene);this.smoke.material=this.haze;this.smoke.isPickable=false;this.flash.setEnabled(false);this.smoke.setEnabled(false);
 }
 fire(position:Vector3){this.flash.position.copyFrom(position);this.smoke.position.copyFrom(position);this.flash.scaling.set(1,1,2.2);this.smoke.scaling.setAll(.65);this.life=.19;this.flash.setEnabled(true);this.smoke.setEnabled(true)}
 tick(dt:number){if(this.life<=0)return;this.life-=dt;this.flash.setEnabled(this.life>.135);this.smoke.position.y+=dt*.4;this.smoke.scaling.addInPlace(new Vector3(dt*3,dt*3,dt*3));this.haze.alpha=Math.max(0,this.life*.8);if(this.life<=0)this.smoke.setEnabled(false)}
}
