import type { Point } from 'kyr-cartographer';
import { HallNames } from '../../../src/survival/hall-names';
import type { Happening } from '../../../src/survival/hall-types';
import type { Piece } from '../../effects/spells/piece';
import { FireParts, type Held, type Shown } from '../../effects/spells/fire-parts';
import { Noose } from '../../effects/spells/noose';
import type { Rope } from '../../effects/spells/web-hung';
import { WebSpell } from '../../effects/spells/web-spell';
import { HallFalls } from './hall-falls';
import type { Rat } from './hall-rats';
import { HallTaken } from './hall-taken';

// Somebody in a rope: for how long, in seconds; whether it goes to the hand of whoever plays; and for how long it has
// been burnt through, if it is.
// round: it goes round many of them, as one noose.
interface Roped { since: number; led: boolean; round: boolean; gone?: number }

// The rope of whoever plays (HallLine) as it is seen: turned about whoever it holds, and from there to their hand where
// it was flung. It is laid as the ropes of a web are (WebSpell), but of hemp (webSilk).
export class HallRopes {
  private readonly all = new Map<number, Roped>();
  // How thick it is, and how much it hangs.
  private static readonly is = { wide: 0.12, sag: 0.3, hemp: 200, flung: 3 } as const;
  // And of the one that goes round many.
  private static readonly round = { ...this.is, wide: 0.14, sag: 0.2 } as const;
  clear(): void { this.all.clear(); }
  told(r: Happening): void {
    if (r.kind === 'binds') { this.all.set(HallNames.number(r.who), { since: 0, led: r.goes === 'heaves', round: r.goes === 'lassoes' }); }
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
  private static hemp(all: readonly Piece[]): Piece[] {
    return all.map(({ form: [from, to, much, own] = [0, 0, 1, 0], ...p }) => p.of === 'webSilk'
      ? { ...p, form: [from, to, much, own + this.is.hemp] } : { ...p, form: [from, to, much, own] });
  }
  // All whom it went round together are in one noose.
  private noose(rats: ReadonlyMap<number, Rat>, you: Point, still: boolean): Shown[] {
    const all = [...this.all].filter(([, one]) => one.round && one.gone === undefined);
    const at = all.flatMap(([n]) => { const rat = rats.get(n); return rat ? [HallFalls.at(rat, still)] : []; });
    return at.length ? [Noose.about(at, { at: you, up: 0.9 }, HallRopes.round, still ? 1 : all[0]![1].since)] : [];
  }
  // The end that is left over of it, where it binds somebody: it lies on the floor before them.
  private static loose([x, y]: Point, n: number): Rope {
    const turn = 0.6 + n * 1.9 % 1.9, far = 0.95;
    const end: Point = [x + Math.cos(turn) * far, y + Math.sin(turn) * far];
    return { from: { at: [x, y + 0.08], up: 0.12 }, to: { at: end, up: 0.02 }, wide: this.is.wide, sag: 0.35, flung: 0,
      own: [7, 52], frays: true };
  }
  shown(rats: ReadonlyMap<number, Rat>, you: Point, still: boolean): Shown {
    return FireParts.all([FireParts.nothing, ...this.noose(rats, you, still),
      ...[...this.all].filter(([, o]) => !o.round || o.gone !== undefined)
        .flatMap(([n, { since: had, led, gone }]) => {
      const rat = rats.get(n), since = had * HallRopes.is.flung, { round, up } = HallTaken.of[rat?.kind ?? 'rat'], at = rat && HallFalls.at(rat, still);
      if (!at) { return []; }
      const hand: Held = { at: you, up: 0.9 }, on: Held = { at, up }, { wide, sag } = HallRopes.is;
      const rope: Rope = { from: hand, to: on, wide, sag, flung: 0, own: [7, 20], frays: false };
      // The hand is no knot, which whoever is held would pull away from it.
      const web = { key: `rope/${n}`, at, far: 1, knots: [], ropes: [led ? rope : HallRopes.loose(at, n)], films: [],
        caught: [{ key: `${n}`, at, round, tall: Math.min(up * 1.6, 1.7), since, whole: !led }],
        ...gone !== undefined && { gone, fire: at } };
      // It is flung far quicker than a web is hung: they are held by it for no longer than that takes.
      const all = still ? WebSpell.still(web, since) : WebSpell.at(web, since);
      return [{ ...all, under: HallRopes.hemp(all.under), among: HallRopes.hemp(all.among) }];
    })]);
  }
}
