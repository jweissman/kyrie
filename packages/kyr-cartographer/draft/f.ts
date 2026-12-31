import {best} from './try';
const G=JSON.parse(await Bun.file(import.meta.dir+'/graphs.json').text());const k='abbey';
const i=Number(process.argv[2]);const {s}=best(G[k][i],i+1,true,8);const o=s!.at.get('court')!;console.log('court',o.join());for(const l of s!.lanes)if(l.way.a==='court'||l.way.b==='court')console.log(l.way.id,JSON.stringify(l.squares),s!.at.get(l.way.a),s!.at.get(l.way.b));
