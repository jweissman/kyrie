/// <reference lib="webworker" />
// The setting gives the runtime its parts before anything is asked of it (SettingPort, MT-16 S6).
import '../../src/canon/setting-install';
import '../../src/paintings/presentation-install';
import { EngineGuard } from './engine-guard';
import { ParseKeep } from './parse-keep';
import { EngineAhead } from './engine-ahead';
import { SiteSnapshots } from './site-snapshots';
import { EngineStarts } from './engine-starts';
import { ParsePack } from './parse-pack';
import { ParseCache } from 'kyr-lang';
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
    try {
      await EngineWorker.keeping;
      const value = await EngineWorker.host.handle(request);
      EngineWorker.post({ kind: 'reply', id, value, at: [received, EngineWorker.now()] });
    } catch (error) {
      EngineWorker.post({ kind: 'reply', id, error: error instanceof Error ? error.message : String(error),
        at: [received, EngineWorker.now()] });
    }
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
// And the parses every new world asks for, fetched beside them, read only where a world is drawn (ParsePack). Asked
// once the script has run, from a turn of its own: a fetch made on the script's own stack, where a debugger is attached
// (the browser lane's), had the 22 MB parsed again for the places of that stack (OR-7110).
queueMicrotask(EngineWorker.ahead);
// The rules are the same for every game: they are read as soon as the engine starts, while the title is up.
void EngineWorker.keeping.then(() => EngineWorker.host.warm());
