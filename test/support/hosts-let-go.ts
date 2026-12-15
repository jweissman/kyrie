import { afterEach } from 'bun:test';
import { EngineHost } from '../../web/engine/engine-host';

// Every engine host a spec asked anything of is let go as the spec ends (EngineHost.letGo, OR-8790): what it armed
// while a player would read (a start made ready a moment after a choice, a take-up 400 ms after a frame, the danger
// reckoned ahead) given up, and what was under way finished, so that none of it comes due in the next spec of
// test:small's shared process (--no-isolate) and is counted there (install-batched had counted another campaign's
// projections and settlings: OR-8771). A host asked again, by the next spec of its file, arms as before.
export class HostsLetGo {
  static async after(this: void): Promise<void> {
    const live = [...EngineHost.live ?? []];
    EngineHost.live?.clear();
    for (const host of live) { await host.letGo(); }
  }
}
EngineHost.live = new Set();
afterEach(HostsLetGo.after);
