import {mkdir,writeFile,rename} from 'node:fs/promises';
const url='https://www.innerscene.com/api/library/generic-compact-suv-9f157ee5/download';
try{
 const r=await fetch(url,{signal:AbortSignal.timeout(90000)});
 if(!r.ok)throw Error('HTTP '+r.status);
 const b=Buffer.from(await r.arrayBuffer());
 if(b.length<20||b.toString('ascii',0,4)!=='glTF'||b.readUInt32LE(8)!==b.length)throw Error('Invalid GLB');
 const g=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
 if([...(g.images||[]),...(g.buffers||[])].some(x=>x.uri&&!x.uri.startsWith('data:')))throw Error('External asset dependency');
 await mkdir('public/models',{recursive:true});await writeFile('public/models/suv.tmp',b);await rename('public/models/suv.tmp','public/models/suv.glb');console.log('SUV art installed');
}catch(e){console.warn('Optional SUV art unavailable; built-in car remains playable: '+e.message)}
