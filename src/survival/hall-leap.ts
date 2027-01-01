import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { Armed } from './hall-standing';
import type { Place } from './hall-types';

// The signature of one who fights with arms (DR-737, OR-14369): into the thickest of them, over the heads of the rest.
// Nothing touches them on the way; and where they come down all who are near are struck as by a charge, and thrown from
// there. Whoever plays is moved by the page, as in all their going: it is told where to, and how long it takes.
export class HallLeap {
  // How far they go at the most, in squares, and how long that takes, in seconds: at the least, and for each square;
  // how far about them it tells, and how much further for a level; and how far back it throws. own: how near a place
  // is no place but a way; wide: how far to either side of that is still that way, as the cosine of an angle.
  private static readonly is = { far: 8, lasts: 0.34, each: 0.03, about: 2.3, more: 0.04, back: 3.4, own: 1.5,
    wide: 0.25 } as const;
  private lands?: { tick: number; at: Place } | undefined;
  constructor(private readonly around: Armed) {}
  get aloft(): boolean { return !!this.lands; }
  // Toward a place, and as near to it as there is a clear way and room to stand. Where that is no further off than
  // their own feet they have only said which way, and go to where the most of them stand together that way.
  begins(told: Place, tick: number): void {
    const { player: { at, round }, ground, say } = this.around, { is } = HallLeap;
    const toward = HallSpace.far(at, told) < is.own ? this.thickest(HallSpace.way(at, told)) ?? told : told;
    const [x, y] = HallSpace.way(at, toward);
    let to: Place = at;
    for (let far = Math.min(is.far, HallSpace.far(at, toward)); far > 0.2; far -= 0.4) {
      const place: Place = [at[0] + x * far, at[1] + y * far];
      if (ground.clear(at, place) && HallSpace.far(ground.stood(place, round), place) < 0.05) { to = place; break; }
    }
    const lasts = is.lasts + is.each * HallSpace.far(at, to);
    this.lands = { tick: tick + Math.round(lasts * HallClock.ticks), at: to };
    say({ kind: 'leaps', at, to, lasts });
  }
  private thickest([x, y]: Place): Place | undefined {
    const { player: { at }, foes } = this.around, { far, wide, about } = HallLeap.is;
    const all = foes().map(f => f.at).filter(place => {
      const [dx, dy] = HallSpace.way(at, place), off = HallSpace.far(at, place);
      return off > 1 && off < far && x * dx + y * dy > wide;
    });
    const many = all.map(place => all.filter(p => HallSpace.far(p, place) < about).length);
    return all[many.indexOf(many.reduce((a, b) => a > b ? a : b, 0))];
  }
  on(tick: number): void {
    const { lands, around: { foes, level, strikes, say } } = this, { about, more, back } = HallLeap.is;
    if (!lands || tick < lands.tick) { return; }
    this.lands = undefined;
    const { at } = lands, far = about + more * level(),
      all = foes().filter(f => HallSpace.far(at, f.at) - f.round < far);
    say({ kind: 'treads', at, far, met: all.length });
    for (const foe of all) {
      strikes(foe, { when: `${tick}:leap:${foe.fighter.id}`, way: HallSpace.way(at, foe.at), back, act: 'charge' });
    }
  }
}
