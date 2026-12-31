const G=JSON.parse(await Bun.file(import.meta.dir+'/graphs.json').text())[process.argv[4]??'abbey'][Number(process.argv[2])];
const kids:any={};for(const w of G.ways){(kids[w.a]??=[]).push(w.b+(w.opens?'('+w.opens+')':''));}
for(const p of G.places)console.log(p.id,'['+p.role+']',p.part,'->',(kids[p.id]??[]).join(' '));
