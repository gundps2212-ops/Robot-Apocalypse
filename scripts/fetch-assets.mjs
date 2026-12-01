import { mkdir, writeFile } from 'node:fs/promises';
const root='https://raw.githubusercontent.com/Touhid-HZ/shooter-asset-library/1009454e3be1490de7e25a14191a3f3248b06a6d/';
const items={'soldier.glb':'assets/characters/q-toonshooter-character-soldier.glb','robot.glb':'assets/characters/q-robot-robot.glb'};
await mkdir('public/models',{recursive:true});
for(const [name,path] of Object.entries(items)){
 const r=await fetch(root+path);if(!r.ok)throw new Error(name+': HTTP '+r.status);
 const b=Buffer.from(await r.arrayBuffer());if(b.toString('ascii',0,4)!=='glTF')throw new Error('Not a GLB: '+name);
 await writeFile('public/models/'+name,b);console.log('Saved '+name+' ('+b.length+' bytes)');
}
console.log('Stylized starter models downloaded. See ASSETS.md for commercial license review and replacement instructions.');
