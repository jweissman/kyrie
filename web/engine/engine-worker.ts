/// <reference lib="webworker" />
// Kyrie booted before anything is asked of it (the setting's parts and its paintings: worker-boot.ts).
import './worker-boot';
import { EngineGuard } from './engine-guard';
import { ParseKeep } from './parse-keep';
import { EngineAhead } from './engine-ahead';
import { SiteSnapshots } from './site-snapshots';
import { EngineStarts } from './engine-starts';
import { ParsePack } from './parse-pack';
import { ParseCache } from 'kyr-lang';
import { FlightMarks } from './flight-marks';
import type { Envelope, Message } from '../../src/creation/protocol';

// The engine's worker: Kyrie runs here, away from the page, so the page answers at once whatever the engine is doing.
import { DangerSense } from '../../src/presentation/danger-sense';
import { EngineHost } from './engine-host';
import { EngineTakeUp } from './engine-take-up';
import { ScreenModel } from '../../src/ui/screen-model';
const timed = (label, fn) => new Proxy(fn, { apply(target, receiver, args) {
  const start = performance.now();
  try { return Reflect.apply(target, receiver, args); }
  finally {
    if (performance.now()-start > 75) { console.log('WORKER-COST',label, Math.round(performance.timeOrigin+start), Math.round(performance.now()-start)); }
  }
}});
for (const [o,ms] of [[DangerSense, ['of','known','play']], [EngineHost.prototype,['frame','framing','controller','keep']],
 [EngineTakeUp.prototype,['run','first','prepare']], [ScreenModel,['built']]]) {
  for (const m of ms) { if (typeof o[m] === 'function') { o[m] = timed(m,o[m]); } }
}
const timer = self.setTimeout;
self.setTimeout = function(call, delay, ...args) {
  if (typeof call !== 'function') { return timer.call(self,call,delay,...args); }
  const where = call.name + ' delay=' + delay;
  return timer.call(self,timed('timer '+where,call),delay,...args);
};
class EngineWorker {
  static readonly scope = self as unknown as DedicatedWorkerGlobalScope;
  // The site's worlds made ahead, opened (no fetch: see ahead) before the host, whose starts come into the countries
  // kept beside them (EngineStarts.countryStore, OR-7850).
  static readonly site = EngineWorker.sited();
  static readonly host = new EngineGuard(EngineWorker.post);
  static sited(this: void): SiteSnapshots | undefined {
    const site = SiteSnapshots.open();
    if (site) { EngineStarts.countryStore = site; }
    return site;
  }
  static post(this: void, message: Message) { EngineWorker.scope.postMessage(message); }
  static async receive(this: void, event: MessageEvent<Envelope>) {
    const { id, request } = event.data, received = EngineWorker.now();
    // Each boundary crossed said as it is (the flight recorder's, OR-9661): a request that never comes back is known by
    // the last of them.
    FlightMarks.received(id, request);
    try {
      await EngineWorker.keeping;
      FlightMarks.mark('handle', id);
      const value = await EngineWorker.host.handle(request);
      FlightMarks.mark('handled', id);
      EngineWorker.post({ kind: 'reply', id, value, at: [received, EngineWorker.now()] });
    } catch (error) {
      EngineWorker.post({ kind: 'reply', id, error: error instanceof Error ? error.message : String(error),
        at: [received, EngineWorker.now()] });
    }
    FlightMarks.mark('replied', id);
  }
  // The shared clock's time (the page's performance.now() plus its own timeOrigin is the same instant).
  static now(this: void): number { return performance.timeOrigin + performance.now(); }
  // The worlds the site made ahead, their index read at once (EngineAhead: none from a file).
  static ahead(this: void) {
    EngineAhead.store = EngineWorker.site;
    ParsePack.fetch(EngineAhead.store, EngineAhead.index().then(index => index?.parses));
  }
  // What this browser parsed before, read in before anything is asked of the engine (see ParseKeep).
  static readonly keeping = ParseKeep.open().then(keep => { ParseCache.store = keep; });
}
EngineWorker.scope.onmessage = EngineWorker.receive;
// The worker's beat and what goes wrong in it outside an answer, for the page's watchdog and flight recorder (OR-9661).
FlightMarks.start(EngineWorker.post);
FlightMarks.watch(EngineWorker.scope);
// And the parses every new world asks for, fetched beside them, read only where a world is drawn (ParsePack). Asked
// once the script has run, from a turn of its own: a fetch made on the script's own stack, where a debugger is attached
// (the browser lane's), had the 22 MB parsed again for the places of that stack (OR-7110).
queueMicrotask(EngineWorker.ahead);
// The rules are the same for every game: they are read as soon as the engine starts, while the title is up.
void EngineWorker.keeping.then(() => EngineWorker.host.warm());
