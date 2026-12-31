// state.ts <key> <try>: the ground as it was when it stopped
import { Stander } from '../src/stand/stander';
import { StandGraph } from '../src/stand/stand-graph';
import { Blocks } from '../src/stand/blocks';
import { StoodPlaces } from '../../../src/topology/stood-places';
const G=JSON.parse(await Bun.file(import.meta.dir+'/graphs.json').text()).abbey;const roles=(await Bun.file(import.meta.dir+'/../../../data/generation/stands.json').json()).roles;
const i=Number(process.argv[2]),t=Number(process.argv[3]);const a=StoodPlaces.asked(G[i],roles,{id:'a',kind:'abbey',principle:'',land:'forest',theme:'temple',seed:i+1});const own=a.rooms.filter(r=>!r.floor),ids=new Set(own.map(r=>r.id));const g=new StandGraph(own,a.ways.filter(w=>ids.has(w.a)&&ids.has(w.b)));
const s=new (Stander as any)(g,Blocks.of(g),(Stander as any).chances((i+1)*1000+t));const r=s.stood();console.log(r?r.undone.map((w:any)=>w.id)+' far '+r.far:'none');
const [l,tp,rr,f]=s.standing.box;const ch='abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';for(let y=tp-3;y<f+3;y++){let o='';for(let x=l-3;x<rr+3;x++){const v=s.standing.plot.at(x,y);o+=v===0?'.':v===-1?'#':v===-2?',':ch[v-1];}console.log(o);}
console.log([...s.standing.at.keys()].map((id:string)=>ch[s.standing.no(id)-1]+' '+id).join('; '));console.log('missing',own.filter(r=>!s.standing.at.has(r.id)).map(r=>r.id).join(' '));
