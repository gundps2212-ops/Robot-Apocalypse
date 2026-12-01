import {mkdir,writeFile,rename} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const headers={'User-Agent':'DarkcoreStudios-RobotApocalypse-AssetInstaller/0.10'};
const sources={road:'worn_asphalt',wall:'cracked_concrete_wall',forest:'aerial_grass_rock',brick:'brick_wall_006'};
await mkdir('public/textures',{recursive:true});
let failed=0;
for(const [name,id] of Object.entries(sources)){
 try{
  const meta=await fetch('https://api.polyhaven.com/files/'+id,{headers,signal:AbortSignal.timeout(30000)});
  if(!meta.ok)throw Error('Metadata HTTP '+meta.status);
  const files=await meta.json();
  for(const [suffix,key] of [['diff','diff'],['normal','nor_gl'],['rough','rough'],['ao','ao']]){
   const entry=files[key]?.['2k']?.jpg??files[key]?.['1k']?.jpg;
   if(!entry?.url){if(suffix==='diff'||suffix==='normal')throw Error('Missing '+key);continue;}
   const u=new URL(entry.url);if(u.protocol!=='https:')throw Error('Insecure URL');
   const r=await fetch(u,{headers,signal:AbortSignal.timeout(120000)});if(!r.ok)throw Error('Download HTTP '+r.status);
   const b=Buffer.from(await r.arrayBuffer());
   if(b.length<1000||b[0]!==255||b[1]!==216||(entry.size&&b.length!==entry.size)||(entry.md5&&createHash('md5').update(b).digest('hex')!==entry.md5))throw Error('Invalid image '+name+' '+suffix);
   const path='public/textures/real-'+name+'-'+suffix+'.jpg';
   await writeFile(path+'.tmp',b);await rename(path+'.tmp',path);console.log('Saved '+path);
  }
 }catch(e){failed++;console.warn(id+': '+e.message)}
}
if(failed){console.warn('Some optional CC0 surfaces missing; base textures still work.');process.exitCode=1}
