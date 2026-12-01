import { Scene, SceneLoader, TransformNode, AbstractMesh, AssetContainer, ShadowGenerator, Vector3, Color3, Mesh, PBRMaterial, StandardMaterial } from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
export type ModelKind='soldier'|'robot'|'scout'|'heavy'|'boss'|'gunner'|'drone'|'ar'|'smg'|'shotgun'|'sniper'|'pistol'|'car'|'barrier'|'crate'|'lamp'|'tyre'|'fern'|'rock'|'barrel'|'utility'|'stump'|'suv';
export const modelKinds:ModelKind[]=['soldier','robot','scout','heavy','boss','gunner','drone','ar','smg','shotgun','sniper','pistol','car','barrier','crate','lamp','tyre','fern','rock','barrel','utility','stump','suv'];
export class GameModels {
 private cache=new Map<ModelKind,AssetContainer>();
 constructor(private scene:Scene,private shadows:ShadowGenerator){}
 async load(onProgress?:(message:string)=>void){
  for(const kind of modelKinds){
   onProgress?.('LOADING '+kind.toUpperCase());
   try{const url=new URL('./models/'+kind+'.glb',document.baseURI).href;
    if(location.protocol!=='file:'){const head=await fetch(url,{method:'HEAD'});if(!head.ok||head.headers.get('content-type')?.includes('text/html'))continue;}
    const model=await SceneLoader.LoadAssetContainerAsync(url.substring(0,url.lastIndexOf('/')+1),kind+'.glb',this.scene);
    this.cache.set(kind,model);
   }catch(e){console.warn('Using procedural fallback for '+kind,e)}
  }
 }
 has(kind:ModelKind){return this.cache.has(kind)}
 attach(kind:ModelKind,parent:TransformNode,fallback:AbstractMesh[],size:number,mode:'character'|'weapon'|'prop'='character'){
  const c=this.cache.get(kind);if(!c)return undefined;
  const pivot=new TransformNode(kind+' visual',this.scene);
  const entry=c.instantiateModelsToScene(n=>kind+' '+n,mode==='weapon',{doNotInstantiate:true});
  const content=new TransformNode(kind+' geometry',this.scene);content.parent=pivot;
  for(const n of entry.rootNodes)n.parent=content;
  const groups=entry.animationGroups;
  groups.forEach(g=>g.stop());
  const find=(pattern:RegExp)=>groups.find(g=>pattern.test(g.name));
  const idle=kind==='soldier'?(find(/(?:^|[ :])aim_idle$/i)??find(/(?:^|[ :])idle$/i)):find(/sentinel$/i)??find(/(?:^|[ :])idle$/i);
  const walk=kind==='soldier'?(find(/aim_run$/i)??find(/aim_walk$/i)??find(/(?:^|[ :])run$/i)):find(/(?:^|[ :])walk$/i)??find(/(?:^|[ :])run$/i);
  if(mode==='character'&&idle){idle.start(true);idle.goToFrame(idle.from);}
  const geometry=content.getChildMeshes().filter(m=>m.getTotalVertices()>0);
  function posedBounds(refresh:boolean){
    let min=new Vector3(Infinity,Infinity,Infinity),max=new Vector3(-Infinity,-Infinity,-Infinity);
    for(const m of geometry){m.computeWorldMatrix(true);if(refresh&&m instanceof Mesh&&m.skeleton){m.skeleton.prepare();m.refreshBoundingInfo(true);m.computeWorldMatrix(true);}const b=m.getBoundingInfo().boundingBox;min=Vector3.Minimize(min,b.minimumWorld);max=Vector3.Maximize(max,b.maximumWorld);}
    return {min,max};
  }
  const bounds=posedBounds(mode==='character');
  const dimensions=bounds.max.subtract(bounds.min);
  const extent=mode==='character'?dimensions.y:Math.max(dimensions.x,dimensions.y,dimensions.z);
  if(!Number.isFinite(extent)||extent<.001){entry.dispose();pivot.dispose();return undefined}
  const f=size/extent;
  content.position=new Vector3(-(bounds.min.x+bounds.max.x)/2,mode==='weapon'?-(bounds.min.y+bounds.max.y)/2:-bounds.min.y,-(bounds.min.z+bounds.max.z)/2);
  if((mode==='weapon'||kind==='suv')&&dimensions.x>dimensions.z) pivot.rotation.y=Math.PI/2;
  pivot.scaling.setAll(f);pivot.parent=parent;
  const meshes=pivot.getChildMeshes();
  for(const m of meshes){m.receiveShadows=true;this.shadows.addShadowCaster(m);if(m instanceof Mesh&&(kind==="fern"||kind==="tyre"))m.addLODLevel(38,null);else if(m instanceof Mesh&&(kind==="rock"||kind==="stump"||kind==="barrel"||kind==="utility"))m.addLODLevel(65,null)}
  for(const m of fallback)m.setEnabled(false);
  let active=idle?.name??'';
  let lastGround=0;
  const animate=(moving:boolean)=>{
    if(mode!=='character')return;
    const next=moving?(walk??idle):idle;
    if(next&&active!==next.name){groups.forEach(g=>g.stop());next.start(true);next.goToFrame(next.from);active=next.name;lastGround=0}
  };
  const ground=()=>{
    if(mode!=='character')return;
    const now=performance.now();if(now-lastGround<220)return;lastGround=now;
    parent.computeWorldMatrix(true);pivot.computeWorldMatrix(true);
    const b=posedBounds(true);const floor=parent.getAbsolutePosition().y+.045;
    const scale=Math.max(.001,Math.abs(parent.absoluteScaling.y));
    const error=(floor-b.min.y)/scale;
    if(Number.isFinite(error)&&Math.abs(error)>.055)pivot.position.y+=Math.max(-size,Math.min(size,error));
  };
  const hand=()=>{
    if(kind!=='soldier')return undefined;
    const n=content.getChildTransformNodes().find(n=>/right[_ :.-]?hand$|hand[_. -]?r$/i.test(n.name));
    if(n){n.computeWorldMatrix(true);return n.getAbsolutePosition().clone()}
    for(const mesh of geometry){const bone=mesh.skeleton?.bones.find(b=>/right[_ :.-]?hand$|hand[_. -]?r$/i.test(b.name));if(bone)return bone.getAbsolutePosition(mesh)}
    return undefined;
  };
  const setColor=(color:Color3)=>{for(const m of meshes){const material=m.material;if(material instanceof PBRMaterial)material.albedoColor.copyFrom(color);else if(material instanceof StandardMaterial)material.diffuseColor.copyFrom(color)}};
  animate(false);
  ground();
  return {pivot,animate,ground,hand,setColor,dispose:()=>{for(const m of meshes)this.shadows.removeShadowCaster(m);entry.dispose();pivot.dispose()}};
 }
}
