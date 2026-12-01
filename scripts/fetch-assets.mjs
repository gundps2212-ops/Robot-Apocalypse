import { mkdir, writeFile, rename } from 'node:fs/promises';
const fps='https://raw.githubusercontent.com/cktang88/3d-fps/130ac2a5c856401ec36e7d35afcfefe40c5801f4/public/assets/';
const mech='https://raw.githubusercontent.com/RamonLinares/atlas-09/1b8fb9d54160215c071c5a29a49b1c36dc01f0df/public/models/';
const files={
 soldier:fps+'models/characters/soldier.glb',
 robot:mech+'atlas-09.glb', scout:mech+'ronin-04.glb', heavy:mech+'vanguard-07.glb', boss:mech+'titan-06.glb', gunner:mech+'scorpio-05.glb', drone:mech+'seraph-03.glb',
 ar:fps+'models/weapons/m4a1.glb',smg:fps+'models/weapons/mp5a5.glb',shotgun:fps+'models/weapons/shotgun.glb',sniper:fps+'models/weapons/m24.glb',pistol:fps+'models/weapons/m1911.glb',
 car:fps+'ambience/models/burnt_car/burnt_car.glb',barrier:fps+'models/props/concrete_road_barrier/concrete_road_barrier.glb',crate:fps+'models/props/old_military_crate/old_military_crate.glb'
};
await mkdir('public/models',{recursive:true});
let errors=0;
for(const [name,url] of Object.entries(files)){
 try{
 const r=await fetch(url,{signal:AbortSignal.timeout(180000)});if(!r.ok)throw Error('HTTP '+r.status);
 const b=Buffer.from(await r.arrayBuffer());if(b.length<20||b.toString('ascii',0,4)!=='glTF'||b.readUInt32LE(8)!==b.length)throw Error('Invalid or truncated GLB');
 const data=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
 if([...(data.buffers||[]),...(data.images||[])].some(x=>x.uri&&!x.uri.startsWith('data:')))throw Error('External asset dependency; cannot guarantee offline use');
 await writeFile('public/models/'+name+'.tmp',b);await rename('public/models/'+name+'.tmp','public/models/'+name+'.glb');
 console.log('Saved '+name+' '+(b.length/1048576).toFixed(1)+' MB');
 }catch(e){errors++;console.error(name+': '+e.message)}
}
if(errors){console.error(errors+' asset downloads failed; retry before release.');process.exitCode=1}
else console.log('All GLB files downloaded. See CREDITS.md.');
