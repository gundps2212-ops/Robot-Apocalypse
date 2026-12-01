import { Scene, SceneLoader, TransformNode, AbstractMesh, AssetContainer, ShadowGenerator, Vector3 } from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
export type ModelKind='soldier'|'robot';
export class GameModels {
 private cache=new Map<ModelKind,AssetContainer>();
 constructor(private scene:Scene,private shadows:ShadowGenerator){}
 async load(){
  await Promise.all((['soldier','robot'] as ModelKind[]).map(async kind=>{
   try{const url=new URL('./models/'+kind+'.glb',document.baseURI).href;
    if(location.protocol!=='file:'){const head=await fetch(url,{method:'HEAD'});if(!head.ok||head.headers.get('content-type')?.includes('text/html'))return;}
    const model=await SceneLoader.LoadAssetContainerAsync(url.substring(0,url.lastIndexOf('/')+1),kind+'.glb',this.scene);
    this.cache.set(kind,model);
   }catch(e){console.warn('Using procedural fallback for '+kind,e)}
  }));
 }
 attach(kind:ModelKind,parent:TransformNode,fallback:AbstractMesh[],height:number){
  const c=this.cache.get(kind);if(!c)return undefined;
  const pivot=new TransformNode(kind+' visual',this.scene);pivot.parent=parent;
  const entry=c.instantiateModelsToScene(n=>kind+' '+n,false,{doNotInstantiate:true});
  for(const n of entry.rootNodes)n.parent=pivot;
  pivot.computeWorldMatrix(true);
  const bounds=pivot.getHierarchyBoundingVectors(true);
  const size=bounds.max.y-bounds.min.y;
  if(!Number.isFinite(size)||size<.001){entry.dispose();pivot.dispose();return undefined}
  // Normalize local model dimensions, ignoring the unit's existing world transform.
  const worldScale=parent.absoluteScaling.y||1;const localHeight=size/worldScale;
  const f=height/localHeight;pivot.scaling.setAll(f);
  // The source model is expected to have its feet near the origin.
  for(const m of pivot.getChildMeshes()){m.receiveShadows=true;this.shadows.addShadowCaster(m)}
  for(const m of fallback)m.setEnabled(false);
  let active='';
  const animate=(moving:boolean)=>{
    const groups=entry.animationGroups;
    const next=(moving?groups.find(g=>/walk|run/i.test(g.name)):groups.find(g=>/idle/i.test(g.name)))??groups[0];
    if(next&&active!==next.name){groups.forEach(g=>g.stop());next.start(true);active=next.name}
  };
  animate(false);
  return {animate,dispose:()=>{entry.dispose();pivot.dispose()}};
 }
}
