import { EngineHost } from '../../web/engine/engine-host';
import type { Frame } from '../../src/creation/protocol';
import { GoldFollower } from './gold-follower';

// The first scene of a life set out with at once ("A new life, at once", as the page begins it: SetOut), whatever
// opening it has read on to its end by its last answer, and what that scene leads with: a row in the aim's gold, or one
// that takes an aim up. With neither, whoever follows the gold stops at their first page (OR-13528).
export interface FirstScene { seed: string; aims: string[]; gold: string[]; takes: string[]; rows: string[] }
export class FirstScenes {
  static async of(seed: string): Promise<FirstScene> {
    // The requests of SetOut.begin, whose last answer is the frame begun on.
    const host = new EngineHost(() => undefined);
    await host.handle({ kind: 'world', seed });
    await host.handle({ kind: 'creation' });
    let f = await host.handle({ kind: 'set-out', rolled: true }) as Frame;
    for (let n = 0; n < 20 && f.question?.opening; n++) {
      const row = f.question.opening.rows.at(-1)!;
      f = await host.handle({ kind: 'perform', command: row.command ?? row.id }) as Frame;
    }
    const drawn = GoldFollower.rows(f), rows = drawn.map(x => x.row);
    const taking = new Set((f.leaf.glance?.acts ?? []).filter(a => a.takes).map(a => a.choice));
    return { seed, aims: (f.screen.aims ?? []).map(a => a.id), rows: rows.map(r => r.label),
      gold: drawn.filter(x => x.tone === 'gold').map(x => x.row.label),
      takes: rows.filter(r => taking.has(r.id) || (r.command ?? r.id).startsWith('follow:')).map(r => r.label) };
  }
}
