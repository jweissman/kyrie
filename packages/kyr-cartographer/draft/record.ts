// record.ts: the abbey that is kept, key 0, with ids and names of its own
import { make } from './abbey';
import { StructureWalked } from '../src/index';
const r=make(0)! as any;
const N:Record<string,[string,string]>={gatehouse:['gate','the gate'],gatehouse_gatehall:['gate_hall','the gate-hall'],gatehouse_gatehall_arm1:['guard_room','the guard-room'],gatehouse_gatehall_arm2:['lodge',"the porter's lodge"],
court:['court','the great court'],court_farm:['pond','the fish-pond'],court_farm_hut:['hut',"the pond-keeper's hut"],court_left:['almonry','the almonry'],court_right:['stables','the stables'],court_right_granary:['barn','the great barn'],court_well:['well_house','the well-house'],
cloister:['east_walk','the east walk'],cloister_east:['north_walk','the north walk'],cloister_west:['south_walk','the south walk'],cloister_south:['west_walk','the west walk'],cloister_west_garth:['garth','the garth'],
cloister_shrine:['church','the church'],cloister_shrine_above_arm1:['vestry','the vestry'],cloister_shrine_beneath:['crypt',"the founder's crypt"],cloister_shrine_beneath_hoard:['hidden_room','the hidden room'],
cloister_east_dorter:['dorter',"the brothers' dorter"],cloister_east_dorter_arm1:['cell_1','the first cell'],cloister_east_dorter_arm2:['cell_2','the second cell'],cloister_east_dorter_arm3:['cell_3','the third cell'],cloister_east_dorter_arm4:['cell_4','the fourth cell'],
cloister_east_prior:['prior',"the prior's lodging"],cloister_south_frater:['frater','the frater'],cloister_south_frater_kitchens:['kitchen_yard','the kitchen yard'],cloister_south_frater_kitchens_kitchen:['kitchen','the kitchen'],cloister_south_frater_kitchens_kitchen_arm1:['cellar','the cellar'],cloister_south_frater_kitchens_kitchen_arm2:['kitchen_well','the kitchen well']};
const own:Record<string,[string,string]>={cloister_east_first:['school',"the novices' schoolroom"],cloister_south_second:['upper_school','the upper schoolroom']};
const role=(id:string)=>r.rooms.find((q:any)=>q.id===id);
for(const [k,pre] of [['cloister_east_first','north'],['cloister_south_second','west'],['cloister_west_third','south']] as const){const q=role(k);const w=q.name.replace(/^the ((first|second|third) )?/,'');N[k]=own[k]??[w.replace(/[- ]/g,'_'),'the '+w];for(const n of [1,2]){N[`${k}_arm${n}`]=[`${pre}_cell_${n}`,`the ${n===1?'nearer':'farther'} ${pre} cell`];}}
for(const q of r.rooms){if(!N[q.id])console.log('unnamed',q.id,q.name);}
const seen=new Map<string,string>();for(const [k,[id,]] of Object.entries(N)){if(!role(k))console.log('no room',k);if(seen.has(id))console.log('twice',id,k,seen.get(id));seen.set(id,k);}
const nm=(id:string)=>N[id]![0],nn=(id:string)=>N[id]![1];
r.id='abbey';r.kind='abbey';
r.rooms=r.rooms.map((q:any)=>({...q,id:nm(q.id),name:nn(q.id)}));
r.ways=r.ways.map((w:any)=>w.b===undefined?{...w,a:nm(w.a),id:'way_in',name:'the abbey gate'}:{...w,id:w.kind==='steps'?'crypt_stair':`${nm(w.a)}_${nm(w.b)}`,name:w.kind==='steps'?'the stair before the altar':w.state==='hidden'?'the stone that turns':w.kind==='door'?`the door of ${nn(w.b)}`:`the way to ${nn(w.b)}`,a:nm(w.a),b:nm(w.b),...w.state==='hidden'?{seen:'a stone in the wall that turns on a pin'}:{}});
r.fixtures=r.fixtures.map((f:any)=>f.room?{...f,room:nm(f.room)}:f);r.yards=r.yards?.map((y:any)=>({...y,by:y.by.map(nm)}));if(!r.yards)delete r.yards;
console.log(StructureWalked.wrong(r));
const lists=['rooms','ways','marks','yards','fixtures'].filter(k=>r[k]);
const head=Object.entries(r).filter(([k])=>!lists.includes(k)).map(([k,v])=>` ${JSON.stringify(k)}: ${JSON.stringify(v)}`);
const text=`{\n${[...head,...lists.map(k=>` "${k}": [\n${r[k].map((v:any)=>'  '+JSON.stringify(v)).join(',\n')}\n ]`)].join(',\n')}\n}\n`;
JSON.parse(text);await Bun.write(process.argv[2]!,text);
for(const q of r.rooms)console.log(q.id,'|',q.name);console.log(text.length);
