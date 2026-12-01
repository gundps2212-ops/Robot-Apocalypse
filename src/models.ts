import { Scene, SceneLoader, TransformNode, AbstractMesh, AssetContainer, ShadowGenerator, Vector3, Color3, PBRMaterial, StandardMaterial } from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
export type ModelKind='soldier'|'robot'|'scout'|'heavy'|'boss'|'gunner'|'drone'|'ar'|'smg'|'shotgun'|'sniper'|'pistol'|'car'|'barrier'|'crate';
export const modelKinds:ModelKind[]=['soldier','robot','scout','heavy','boss','gunner','drone','ar','smg','shotgun','sniper','pistol','car','barrier','crate'];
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
  const bounds=content.getHierarchyBoundingVectors(true);
  const dimensions=bounds.max.subtract(bounds.min);
  const extent=mode==='character'?dimensions.y:Math.max(dimensions.x,dimensions.y,dimensions.z);
  if(!Number.isFinite(extent)||extent<.001){entry.dispose();pivot.dispose();return undefined}
  const f=size/extent;
  content.position=new Vector3(-(bounds.min.x+bounds.max.x)/2,mode==='weapon'?-(bounds.min.y+bounds.max.y)/2:-bounds.min.y,-(bounds.min.z+bounds.max.z)/2);
  if(mode==='weapon'&&dimensions.x>dimensions.z) pivot.rotation.y=Math.PI/2;
  pivot.scaling.setAll(f);pivot.parent=parent;
  const meshes=pivot.getChildMeshes();
  for(const m of meshes){m.receiveShadows=true;this.shadows.addShadowCaster(m)}
  for(const m of fallback)m.setEnabled(false);
  let active='';
  const animate=(moving:boolean)=>{
    const groups=entry.animationGroups;
    const next=moving?groups.find(g=>/walk|run|jog/i.test(g.name)):groups.find(g=>/idle|stand/i.test(g.name));
    if(next&&active!==next.name){groups.forEach(g=>g.stop());next.start(true);active=next.name}
    else if(!next&&active){groups.forEach(g=>g.stop());active=''}
  };
  const setColor=(color:Color3)=>{for(const m of meshes){const material=m.material;if(material instanceof PBRMaterial)material.albedoColor.copyFrom(color);else if(material instanceof StandardMaterial)material.diffuseColor.copyFrom(color)}};
  animate(false);
  return {pivot,animate,setColor,dispose:()=>{for(const m of meshes)this.shadows.removeShadowCaster(m);entry.dispose();pivot.dispose()}};
 }
}
