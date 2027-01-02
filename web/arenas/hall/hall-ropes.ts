import type { Point } from 'kyr-cartographer';
import { HallNames } from '../../../src/survival/hall-names';
import type { Happening } from '../../../src/survival/hall-types';
import { FireParts, type Held, type Shown } from '../../effects/spells/fire-parts';
import type { Rope } from '../../effects/spells/web-hung';
import { WebSpell } from '../../effects/spells/web-spell';
import { HallFalls } from './hall-falls';
import type { Rat } from './hall-rats';
import { HallTaken } from './hall-taken';

// Somebody in a rope: for how long, in seconds; whether it goes to the hand of whoever plays; and for how long it has
// been burnt through, if it is.
interface Roped { since: number; led: boolean; gone?: number }

// The rope of whoever plays (HallLine) as it is seen: turned about whoever it holds, and from there to their hand where
// it was flung. It is laid as the ropes of a web are (WebSpell).
export class HallRopes {
  private readonly all = new Map<number, Roped>();
  // How thick it is, and how much it hangs.
  private static readonly is = { wide: 0.15, sag: 0.35 } as const;
  clear(): void { this.all.clear(); }
  told(r: Happening): void {
    if (r.kind === 'binds') { this.all.set(HallNames.number(r.who), { since: 0, led: r.goes !== 'binds' }); }
    if (r.kind !== 'frees') { return; }
    const n = HallNames.number(r.who), one = this.all.get(n);
    if (one && r.burnt) { one.gone = 0; } else { this.all.delete(n); }
  }
  on(ms: number): void {
    for (const [n, one] of this.all) {
      one.since += ms / 1000;
      if (one.gone !== undefined) { one.gone += ms / 1000; }
      if (WebSpell.over({ gone: one.gone ?? 0, fire: [0, 0] })) { this.all.delete(n); }
    }
  }
  shown(rats: ReadonlyMap<number, Rat>, you: Point, still: boolean): Shown {
    return FireParts.all([FireParts.nothing, ...[...this.all].flatMap(([n, { since, led, gone }]) => {
      const rat = rats.get(n), { round, up } = HallTaken.of[rat?.kind ?? 'rat'], at = rat && HallFalls.at(rat, still);
      if (!at) { return []; }
      const hand: Held = { at: you, up: 0.9 }, on: Held = { at, up }, { wide, sag } = HallRopes.is;
      const rope: Rope = { from: hand, to: on, wide, sag, flung: 0, own: [7, 20], frays: false };
      const web = { key: `rope/${n}`, at, far: 1, knots: led ? [hand] : [], ropes: led ? [rope] : [], films: [],
        caught: [{ key: `${n}`, at, round, tall: Math.min(up * 1.6, 1.7), since }],
        ...gone !== undefined && { gone, fire: at } };
      return [still ? WebSpell.still(web, since) : WebSpell.at(web, since)];
    })]);
  }
}
