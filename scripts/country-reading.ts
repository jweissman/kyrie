import { readFile } from 'node:fs/promises';
import { EngineAhead } from '../web/engine/engine-ahead';
import { EngineStarts } from '../web/engine/engine-starts';
import { EngineHost } from '../web/engine/engine-host';
import { EngineCreation } from '../web/engine/engine-creation';
import { Creation } from '../web/engine/creation';
import type { Setting, Frame } from '../src/creation/protocol';

const dir = process.argv[2], seed = 'pufopude';
const index = JSON.parse(await readFile(dir + '/index.json', 'utf8'));
const held = new Map<string,string>(), hits: boolean[] = [];
const store = {
  content: index.content,
  async read(key: string) { return readFile(dir + '/' + key + '.json', 'utf8').catch(() => undefined); },
  readNow(key: string) { hits.push(held.has(key)); return held.get(key); },
  async preload(keys: string[]) {
    await Promise.all(keys.map(async key => {
      if (held.has(key)) { return; }
      const text = await store.read(key);
      if (text) { held.set(key,text); }
    }));
  },
};
EngineAhead.store = store; EngineStarts.countryStore = store;
const host = new EngineHost(() => undefined), creation = new EngineCreation();
const began = performance.now();
const setting = await host.handle({kind:'world',seed}) as Setting;
creation.begun(setting,{ campaign: Creation.generated,seed });
await host.handle({kind:'idle'});
const ready = performance.now(), before = [...hits], r = creation.rolled();
const frame = await host.handle({kind:'begin',...r,party:r.party.map(m=>({...m,name:'Ottilie'}))}) as Frame;
if (frame.screen.party[0]?.name !== 'Ottilie') { throw new Error('Custom character failed to reach play'); }
console.log('CUSTOM',JSON.stringify({warmReads:before, reads:hits, warmMs:Math.round(ready-began),
  beginMs:Math.round(performance.now()-ready),totalMs:Math.round(performance.now()-began),
  frame:Bun.hash(JSON.stringify({...frame,timing:undefined})).toString()}));
