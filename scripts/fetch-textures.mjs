import {mkdir,writeFile,rename} from 'node:fs/promises';
const base='https://raw.githubusercontent.com/cktang88/3d-fps/130ac2a5c856401ec36e7d35afcfefe40c5801f4/public/assets/';
await mkdir('public/textures',{recursive:true});
const entries=[];
for(const [name,source] of Object.entries({road:'Asphalt031',wall:'Concrete047A',facade:'Facade018A',forest:'Ground110',metal:'Metal046B'})){
 for(const [kind,file] of [['diff','Color'],['normal','NormalGL']])entries.push([name+'-'+kind+'.webp','textures/'+source+'/'+file+'.webp']);
}
entries.push(['sunset.hdr','hdr/bambanani_sunset_2k.hdr']);
let errors=0;
for(const [name,path] of entries){try{const r=await fetch(base+path,{signal:AbortSignal.timeout(120000)});if(!r.ok)throw Error('HTTP '+r.status);const b=Buffer.from(await r.arrayBuffer());if(b.length<1000)throw Error('Unexpected file size');if(name.endsWith('.webp')&&(b.toString('ascii',0,4)!=='RIFF'||b.toString('ascii',8,12)!=='WEBP'))throw Error('Invalid WebP');await writeFile('public/textures/'+name+'.tmp',b);await rename('public/textures/'+name+'.tmp','public/textures/'+name);console.log('Saved '+name)}catch(e){errors++;console.warn(name+': '+e.message)}}
if(errors){console.warn('Some textures missing; existing textures or fallback will be used.');process.exitCode=1}
