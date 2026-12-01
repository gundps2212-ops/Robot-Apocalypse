export const weapons=[
 {name:"VANGUARD AR",mag:30,reserve:180,damage:34,delay:.11,range:65,reload:1.5},
 {name:"VIPER SMG",mag:40,reserve:240,damage:21,delay:.075,range:38,reload:1.2},
 {name:"TITAN SHOTGUN",mag:8,reserve:48,damage:100,delay:.65,range:18,reload:2},
 {name:"PHANTOM SNIPER",mag:5,reserve:35,damage:150,delay:1.05,range:100,reload:2.3},
 {name:"RANGER PISTOL",mag:12,reserve:72,damage:45,delay:.26,range:48,reload:1.1}
] as const;
export const skins=[
 {name:"Standard",color:"#454950",cost:0},
 {name:"Crimson Circuit",color:"#b9242a",cost:200},
 {name:"Arctic Frost",color:"#95d9ed",cost:350},
 {name:"Gold Sentinel",color:"#d5a72e",cost:600},
 {name:"Neon Venom",color:"#54c82f",cost:900}
] as const;
export const maps=["Ruined City","Desert Outpost","Forest Resistance","AI Research Base"] as const;
export const scopes=[1,2,4,8] as const;
type Profile={coins:number;owned:number[];skin:number;best:number};
const initial:Profile={coins:0,owned:[0],skin:0,best:0};
export function readProfile():Profile{try{const p=JSON.parse(localStorage.getItem("ra-profile-v1")||"null");if(p&&Number.isFinite(p.coins)&&Array.isArray(p.owned)){const owned=p.owned.filter((n:unknown)=>typeof n==="number"&&Number.isInteger(n)&&n>=0&&n<skins.length);if(!owned.includes(0))owned.push(0);return {coins:Math.max(0,Math.floor(p.coins)),owned,skin:owned.includes(p.skin)?p.skin:0,best:Number.isFinite(p.best)?p.best:0}}}catch{}return {...initial,owned:[0]}}
export function saveProfile(p:Profile){try{localStorage.setItem("ra-profile-v1",JSON.stringify(p))}catch{}}
