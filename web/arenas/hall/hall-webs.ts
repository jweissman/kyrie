import type { Point } from 'kyr-cartographer';
import type { Happening } from '../../../src/survival/hall-types';
import { FireParts, type Shown } from '../../effects/spells/fire-parts';
import { WebHung, type Hung } from '../../effects/spells/web-hung';
import { WebSpell, type Caught } from '../../effects/spells/web-spell';
import { HallFalls } from './hall-falls';
import type { Rat } from './hall-rats';
import { HallTaken } from './hall-taken';

// bound: whom it had as it went, and for how long it had had them.
interface Web { hung: Hung; since: number; gone?: number; fire?: Point; bound?: ReadonlyMap<number, number> }

// The webs there are (HallWeb), as the page carries them by the frame: each hung once, on what stands near it, and for
// how long each has had whoever it holds; which all that is seen of them is a function of.
export class HallWebs {
  private all = new Map<number, Web>();
  private held = new Map<number, number>();
  // clear: whether there is nothing to hang a rope on between two places.
  constructor(private readonly clear: (from: Point, to: Point) => boolean) {}
  get any(): boolean { return this.all.size > 0; }
  told(r: Happening): void {
    if (r.kind === 'spins') {
      const at: Point = [...r.at];
      this.all.set(r.web, { hung: WebHung.hung(`web/${r.web}`, at, r.far, this.wall.bind(this, at, r.far)), since: 0 });
    }
    const web = r.kind === 'frays' && this.all.get(r.web);
    if (web) { Object.assign(web, { gone: 0, bound: new Map(this.held) });
    if (r.burnt) { web.fire = r.from ? [...r.from] : web.hung.at; } }
  }
  // How far off something stands, from the middle of one.
  private wall(at: Point, far: number, [x, y]: Point): number | undefined {
    for (let out = 0.5; out < far * 1.35; out += 0.25) {
      if (!this.clear(at, [at[0] + x * out, at[1] + y * out])) { return out; }
    }
    return undefined;
  }
  on(ms: number, rats: ReadonlyMap<number, Rat>): void {
    for (const [id, web] of this.all) {
      web.since += ms / 1000;
      if (web.gone !== undefined) { web.gone += ms / 1000; }
      if (WebSpell.over(web)) { this.all.delete(id); }
    }
    for (const n of this.held.keys()) { if (!rats.get(n)?.held) { this.held.delete(n); } }
    for (const [n, { held }] of rats) { if (held) { this.held.set(n, (this.held.get(n) ?? 0) + ms / 1000); } }
  }
  private caught({ hung: { at, far }, bound = this.held }: Web, rats: ReadonlyMap<number, Rat>,
    still: boolean): Caught[] {
    return [...bound].flatMap(([n, since]) => {
      const rat = rats.get(n), { round, up } = HallTaken.of[rat?.kind ?? 'rat'];
      const on = rat && rat.dead === undefined && HallFalls.at(rat, still);
      return on && Math.hypot(on[0] - at[0], on[1] - at[1]) <= far + 0.5
        ? [{ key: `${n}`, at: on, round, tall: Math.min(up * 1.6, 1.7), since }] : [];
    });
  }
  // Those that are in sight.
  shown(rats: ReadonlyMap<number, Rat>, still: boolean,
    [l, t, r, b]: readonly [number, number, number, number]): Shown {
    let out = FireParts.nothing;
    for (const one of this.all.values()) {
      const { hung, since, gone, fire, hung: { at: [x, y], far } } = one, most = far * 1.4;
      if (x + most < l || x - most > r || y + most < t || y - most - 2 > b) { continue; }
      const web = { ...hung, caught: this.caught(one, rats, still), ...gone !== undefined && { gone }, fire };
      out = FireParts.both(out, still ? WebSpell.still(web, since) : WebSpell.at(web, since));
    }
    return out;
  }
}
