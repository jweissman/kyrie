// why.ts <from> <to> [tries]: why the ground floor of each did not stand
import { Stander } from '../src/stand/stander';
import { StandGraph } from '../src/stand/stand-graph';
import { Blocks } from '../src/stand/blocks';
import { StoodPlaces } from '../../../src/topology/stood-places';
const G=JSON.parse(await Bun.file(import.meta.dir+'/graphs.json').text()).abbey;const roles=(await Bun.file(import.meta.dir+'/../../../data/generation/stands.json').json()).roles;
const S=Stander as any;let last='';const old=S.prototype.place;S.prototype.place=function(id:string,from:string){const ok=old.call(this,id,from);if(!ok)last=from+'>'+id;return ok;};
const N=Number(process.argv[4]??6);const roll:any={};
for(let i=Number(process.argv[2]);i<Number(process.argv[3]);i++){const a=StoodPlaces.asked(G[i],roles,{id:'a',kind:'abbey',principle:'',land:'forest',theme:'temple',seed:i+1});const own=a.rooms.filter(r=>!r.floor),ids=new Set(own.map(r=>r.id));const g=new StandGraph(own,a.ways.filter(w=>ids.has(w.a)&&ids.has(w.b)));const m:any={};let ms=performance.now();
 let bl:any;try{bl=Blocks.of(g);}catch(e){console.log(i,'blocks threw',(e as Error).stack);continue;}
 for(let t=0;t<N;t++){let e:string;try{const s=new S(g,bl,S.chances((i+1)*1000+t)).stood();e=s?(s.undone.length?'undone '+s.undone.map((w:any)=>w.id):s.far>14?'far '+s.lanes.filter((l:any)=>l.squares.length>14).map((l:any)=>l.way.id+' '+l.squares.length):'good'):'none '+last;}catch(x){e='threw '+(x as Error).message;}m[e]=(m[e]??0)+1;}
 ms=(performance.now()-ms)/N;const good=m.good??0;roll[good?'some':'no']=(roll[good?'some':'no']??0)+1;if(good<N/3||ms>60)console.log(i,g.rooms.length,Math.round(ms)+'ms/try','good',good,JSON.stringify(m),'| '+[...bl.values()].map((b:any)=>b.first+' '+b.size+' '+b.at.size).join(' | '));}
console.log(roll);
