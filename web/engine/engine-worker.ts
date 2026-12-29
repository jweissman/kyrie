/// <reference lib="webworker" />
// Kyrie booted before anything is asked of it (the setting's parts and its paintings: worker-boot.ts).
import './worker-boot';
import { EngineGuard } from './engine-guard';
import { BookHost } from './book-host';
import { ParseKeep } from './parse-keep';
import { EngineAhead } from './engine-ahead';
import { EngineLull } from './engine-lull';
import { SiteSnapshots } from './site-snapshots';
import { EngineStarts } from './engine-starts';
import { ParsePack } from './parse-pack';
import { ParseCache } from 'kyr-lang';
import { FlightMarks } from './flight-marks';
import { Scenarios } from '../scenarios';
import type { Envelope, Handed, Message } from '../../src/creation/protocol';

// The engine's worker: Kyrie runs here, away from the page, so the page answers at once whatever the engine is doing.
class EngineWorker {
  static readonly scope = self as unknown as DedicatedWorkerGlobalScope;
  // The site's worlds made ahead, opened (no fetch: see ahead) before the host, whose starts come into the countries
  // kept beside them (EngineStarts.countryStore, OR-7850), and are checked after their first frame (owes, OR-12320).
  static readonly site = EngineWorker.sited();
  static host = new EngineGuard(EngineWorker.post);
  static sited(this: void): SiteSnapshots | undefined {
    EngineStarts.owes = true;
    const site = SiteSnapshots.open();
    if (site) { EngineStarts.countryStore = site; }
    return site;
  }
  static post(this: void, message: Message) { EngineWorker.scope.postMessage(message); }
  static async receive(this: void, event: MessageEvent<Envelope | Handed>) {
    if ('given' in event.data) { EngineWorker.site?.given(event.data); return; }
    const { id, request } = event.data, received = EngineWorker.now();
    // Each boundary crossed said as it is (the flight recorder's, OR-9661): a request that never comes back is known by
    // the last of them.
    FlightMarks.received(id, request); EngineWorker.lull.under();
    try {
      await EngineWorker.keeping;
      FlightMarks.mark('handle', id);
      // A page opened from the books for a trial plays no game (BookHost).
      if (request.kind === 'trial') { EngineWorker.host = BookHost.of(request, EngineWorker.post); }
      const value = await EngineWorker.host.handle(request);
      FlightMarks.mark('handled', id);
      EngineWorker.post({ kind: 'reply', id, value, at: [received, EngineWorker.now()] });
    } catch (error) {
      EngineWorker.post({ kind: 'reply', id, error: error instanceof Error ? error.message : String(error),
        at: [received, EngineWorker.now()] });
    }
    EngineWorker.lull.answered(); FlightMarks.mark('replied', id);
  }
  // The shared clock's time (the page's performance.now() plus its own timeOrigin is the same instant).
  static now(this: void): number { return performance.timeOrigin + performance.now(); }
  // The worlds the site made ahead, their index read at once (EngineAhead: none from a file).
  static ahead(this: void) {
    EngineAhead.store = EngineWorker.site;
    ParsePack.given(EngineAhead.store, EngineAhead.index().then(index => index?.parses));
    void EngineAhead.seeds().then(seeds => seeds.length ? undefined : ParsePack.fetch());
  }
  // The rules are the same for every game, and are read before any is begun, while the title is up: as soon as the
  // engine starts, where a new life's world is to be drawn; where the site made worlds ahead, whose starts read none of
  // them, once nothing is asked of it for a while. And the authored texts with them; what the world about a life begun
  // meanwhile left until they were in is begun then (EngineTakeUp).
  static readonly lull = new EngineLull();
  static async warm(this: void): Promise<void> {
    await EngineWorker.keeping;
    if ((await EngineAhead.seeds()).length) { await EngineWorker.lull.come(); }
    EngineWorker.host.warm();
    if (!Scenarios.texts.held) { await Scenarios.texts.ready(); EngineWorker.host.saving(); }
  }
  // What this browser parsed before, read in before anything is asked of the engine (see ParseKeep).
  static readonly keeping = ParseKeep.open().then(keep => { ParseCache.store = keep; });
}
EngineWorker.scope.onmessage = EngineWorker.receive;
// The worker's beat and what goes wrong in it outside an answer, for the page's watchdog and flight recorder (OR-9661).
FlightMarks.start(EngineWorker.post);
FlightMarks.watch(EngineWorker.scope);
// And the parses every new world asks for, fetched beside them where it made no world, read only where one is drawn
// (ParsePack). Asked once the script has run, from a turn of its own: a fetch made on the script's own stack, where a
// debugger is attached (the browser lane's), had the 22 MB parsed again for the places of that stack (OR-7110).
queueMicrotask(EngineWorker.ahead);
queueMicrotask(EngineWorker.warm);
