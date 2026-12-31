const R='/var/tmp/kyrie/plans-1230/';process.chdir(R);await import(R+'src/boot/preload.ts');
const {PlaceFiles}=await import(R+'src/cli/place-file.ts');const {PlaceTemplates}=await import(R+'src/topology/place-templates.ts');const {PlaceCensus}=await import(R+'src/topology/place-census.ts');
const p=PlaceFiles.read('doc/authoring/examples/patterns.json');const places=new PlaceTemplates(p.tables,p.templates,{...p.making,laid:false});
const out:any={},roles:any={},goes:any={},opens:any={};
for(const k of ['castle','abbey','abbey_in_ruin','academy','town','deep']){const {drawn}=PlaceCensus.of(places,k);out[k]=drawn.map((d:any)=>d.graph);
 let g=0,n=0,x=0,maxdeg=0;for(const d of drawn){const on=new Set(d.graph.places.filter((q:any)=>q.depth===0).map((q:any)=>q.id));g+=on.size;const ws=d.graph.ways.filter((w:any)=>on.has(w.a)&&on.has(w.b));n+=ws.length;x+=ws.length-on.size+1;for(const i of on)maxdeg=Math.max(maxdeg,ws.filter((w:any)=>w.a===i||w.b===i).length);
  for(const q of d.graph.places)(roles[k]??=new Map()).set(q.role+'@'+q.depth,(roles[k].get(q.role+'@'+q.depth)??0)+1);for(const w of d.graph.ways){const s=w.kind+' '+w.minutes+' '+(w.opens??'');goes[s]=(goes[s]??0)+1;}}
 console.log(k,'ground rooms',g/200,'ways',n/200,'loops',x/200,'maxdeg',maxdeg,'entry',drawn[0].graph.entry,drawn[0].graph.places[0]);console.log([...roles[k]].sort((a:any,b:any)=>b[1]-a[1]).map((r:any)=>r.join(':')).join(' '));}
console.log(goes);await Bun.write(import.meta.dir+'/graphs.json',JSON.stringify(out));
