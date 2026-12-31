import { make } from './abbey';
const a:any[]=[];for(let i=0;i<200;i++){const t=performance.now();make(i);a.push([performance.now()-t,i]);}a.sort((p,q)=>q[0]-p[0]);console.log(a.slice(0,12).map(([t,i])=>i+':'+Math.round(t)).join(' '),'p95',Math.round(a[10][0]),'median',Math.round(a[100][0]),'over 250:',a.filter(p=>p[0]>250).length);
