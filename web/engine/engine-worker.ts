/// <reference lib="webworker" />
// Kyrie booted before anything is asked of it (the setting's parts and its paintings: worker-boot.ts).
import './worker-boot';
import { EngineGuard } from './engine-guard';
import { ParseKeep } from './parse-keep';
import { EngineAhead } from './engine-ahead';
import { SiteSnapshots } from './site-snapshots';
import { EngineStarts } from './engine-starts';
import { ParsePack, SiteParses } from './parse-pack';
import { ParseCache } from 'kyr-lang';
import { FlightMarks } from './flight-marks';
import type { Envelope, Message } from '../../src/creation/protocol';

// The engine's worker: Kyrie runs here, away from the page, so the page answers at once whatever the engine is doing.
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
  static async ahead(this: void) {
    EngineAhead.store = EngineWorker.site;
    const site = EngineWorker.site;
    const parses = ParsePack.site = site ? new SiteParses(site, EngineAhead.index()) : undefined;
    await EngineWorker.keeping;
    if (!parses || await parses.drawsAtTitle()) { EngineWorker.host.warm(); }
  }
  // What this browser parsed before, read in before anything is asked of the engine (see ParseKeep).
  static readonly keeping = ParseKeep.open().then(keep => { ParseCache.store = keep; });
}
EngineWorker.scope.onmessage = EngineWorker.receive;
// The worker's beat and what goes wrong in it outside an answer, for the page's watchdog and flight recorder (OR-9661).
FlightMarks.start(EngineWorker.post);
FlightMarks.watch(EngineWorker.scope);
// Open the index off the script's own stack (OR-7110). Only a title with no prepared
// starts draws a world immediately. A custom life asks for its parses in Creation.origin.
queueMicrotask(EngineWorker.ahead);
