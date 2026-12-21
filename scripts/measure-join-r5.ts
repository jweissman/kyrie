import { JoinOrder } from '../src/campaign/join-order';
import { KeptJoins } from '../src/campaign/kept-joins';
import { PlayTool } from '../src/cli/play-tool';
import { StartSnapshots } from '../src/session/start-snapshots';
import { GoldenWalk } from '../test/support/golden-walk';
import { Runner } from '../src/cli/runner';
import { AsMeant } from '../test/support/as-meant';
import { EngineTakeUp } from '../web/engine/engine-take-up';
const o = { ...PlayTool.parse(GoldenWalk.args()), frame:true, earned:false };
const { journey } = await PlayTool.start(o);
let text = '';
const store = {content:'probe',read:async()=>text,write:async(k,v)=>{text=v}};
await StartSnapshots.keep('start', journey.session, store);
const restore = JoinOrder.restored, revised = KeptJoins.prototype.found;
const prior = (kept,now)=>kept.flatMap(run=>Array.isArray(run)?now.slice(run[0],run[1]):[run.x]);
let join = 0, slots = 0, count = 0, unique = 0;
JoinOrder.restored = function(kept,now) {
  const begin=performance.now(), out=restore.call(this,kept,now);
  join=performance.now()-begin;
  slots=out.slots.size;
  const arrays = Array.from(out.slots.values()).flatMap(s=>[...Object.values(s.module),...Object.values(s.definition),s.creatures]).filter(Array.isArray);
  count=arrays.reduce((n,a)=>n+a.length,0);
  unique=Array.from(new Set(arrays)).reduce((n,a)=>n+a.length,0);
  return out;
};
let expected;
for (const method of ['prior','revised','revised','prior','revised','prior','prior','revised']) {
  Bun.gc(true);
  KeptJoins.prototype.found=method==='prior'?prior:revised;
  const start=performance.now(), session=await StartSnapshots.take('start',store);
  const opened=performance.now(), r=new Runner(session), first=r.said(), frame=performance.now();
  await session.soon(); EngineTakeUp.read(session);
  const answer=await AsMeant.ask(r,GoldenWalk.lines()[0]!);
  const end=performance.now();
  const said=JSON.stringify([first,answer,session.campaign.history]);
  expected??=said;
  if (expected!==said) throw new Error('cold result differs');
  console.log('OPENING',JSON.stringify({method,slots,count,unique,join,open:opened-start,frame:frame-start,atOnce:end-start}));
}
