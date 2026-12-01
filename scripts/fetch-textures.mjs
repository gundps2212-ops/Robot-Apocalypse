import {mkdir,writeFile} from 'node:fs/promises';
await mkdir('public/textures',{recursive:true});
for(const [name,id] of Object.entries({road:'asphalt_01',wall:'cracked_concrete_wall'})){
 try{
 const response=await fetch('https://api.polyhaven.com/files/'+id);
 if(!response.ok)throw new Error('Metadata HTTP '+response.status);
 const files=await response.json();
 for(const [kind,out] of [['diff','diff'],['nor_gl','normal']]){
 const item=files[kind]?.['1k']?.jpg??files[kind]?.['1k']?.png;
 if(!item?.url)throw new Error('Missing 1K '+kind);
 const r=await fetch(item.url);if(!r.ok)throw new Error('Download HTTP '+r.status);
 const bytes=Buffer.from(await r.arrayBuffer());if(bytes.length<1000)throw new Error('Invalid texture');
 await writeFile('public/textures/'+name+'-'+out+(item.url.endsWith('.png')?'.png':'.jpg'),bytes);
 console.log('Downloaded '+name+' '+out);
 }
 }catch(e){console.warn('Texture unavailable; procedural fallback remains:',e.message);process.exitCode=1}
}
