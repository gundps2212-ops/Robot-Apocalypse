import { mkdir, writeFile, rename } from 'node:fs/promises';
const fps='https://raw.githubusercontent.com/cktang88/3d-fps/130ac2a5c856401ec36e7d35afcfefe40c5801f4/public/assets/models/props/';
const ph='https://raw.githubusercontent.com/Papyszoo/CC0-Public-Domain-Models/77343cac874f06b73d16ad0063339df7c9ca254c/packs/';
const files={lamp:fps+'street_lamp_01/street_lamp_01.glb',tyre:fps+'old_tyre/old_tyre.glb',fern:ph+'polyhaven-maritime-structures/models/fern_02/fern_02.glb',rock:ph+'polyhaven-nature-rocks/models/rock_moss_set_01/rock_moss_set_01.glb',barrel:ph+'polyhaven-industrial-containers/models/barrel_03/barrel_03.glb',utility:ph+'polyhaven-industrial-containers/models/utility_box_01/utility_box_01.glb',stump:ph+'polyhaven-nature-plants/models/tree_stump_01/tree_stump_01.glb'};
await mkdir('public/models',{recursive:true});
let errors=0;
for(const [name,url] of Object.entries(files)){
 try{const r=await fetch(url,{signal:AbortSignal.timeout(120000)});if(!r.ok)throw Error('HTTP '+r.status);const b=Buffer.from(await r.arrayBuffer());if(b.length<20||b.toString('ascii',0,4)!=='glTF'||b.readUInt32LE(8)!==b.length)throw Error('Invalid GLB');const gltf=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));if([...(gltf.images||[]),...(gltf.buffers||[])].some(x=>x.uri&&!x.uri.startsWith('data:')))throw Error('External resource required');await writeFile('public/models/'+name+'.tmp',b);await rename('public/models/'+name+'.tmp','public/models/'+name+'.glb');console.log('Saved '+name);}catch(e){errors++;console.warn(name+': '+e.message)}
}
if(errors)process.exitCode=1;
