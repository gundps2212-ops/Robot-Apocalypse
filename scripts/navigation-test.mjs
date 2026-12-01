import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import ts from 'typescript';
const source=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
const start=source.indexOf('const NAV_STEP'),end=source.indexOf('function robotLOS',start);
assert(start>=0&&end>start,'navigation source missing');
const code=ts.transpileModule(source.slice(start,end),{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
const create=new Function('blockers','playerRoot',`let currentMap=0;
function collides(x,z){return Math.abs(x)>59||Math.abs(z)>59||blockers.some(b=>Math.abs(x-b.x)<b.w/2+.5&&Math.abs(z-b.z)<b.d/2+.5)}
${code}
return {refreshNav,navGoal,navClear,collides}`);
const scenarios=[
 {name:'long wall',x:-10,z:0,blockers:[{x:0,z:0,w:4,d:12}]},
 {name:'wide barrier',x:0,z:-12,blockers:[{x:0,z:-5,w:12,d:4}]},
 {name:'multiple obstacles',x:-20,z:20,blockers:[{x:-8,z:9,w:6,d:13},{x:2,z:0,w:6,d:8}]},
];
for(const test of scenarios){
 const playerRoot={position:{x:10,z:0}},nav=create(test.blockers,playerRoot),key={};
 nav.refreshNav(.05);let {x,z}=test;
 for(let i=0;i<1000&&Math.hypot(x-10,z)>=.7;i++){
  const g=nav.navGoal(x,z,10,0,key);assert(g,test.name+': no route');
  const len=Math.hypot(g.x-x,g.z-z);assert(len>.001,test.name+': stalled');
  const step=Math.min(.12,len),nx=x+(g.x-x)*step/len,nz=z+(g.z-z)*step/len;
  assert(nav.navClear(x,z,nx,nz),test.name+': collision');x=nx;z=nz;
 }
 assert(Math.hypot(x-10,z)<.7,test.name+': did not arrive');
 console.log('PASS:',test.name);
}
console.log('Navigation logic passed; this is not a full game runtime test.');
