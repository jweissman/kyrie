import type { GreatName } from '../rules/signatures';
import { HallAim } from './hall-aim';
import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { Around } from './hall-standing';
import type { Body, Called, Place, SpellId } from './hall-types';

// How one goes. far: how far about it tells, in squares; balls: how many come down, and apart: how many seconds from one
// to the next; lasts: how many seconds each is in the air; force: how much of the spell each has; back: how far past
// its edge it throws them. line: they come down one beyond another, from so far off, by so much. thick: each comes
// where most of them are, and not where the last did. above: they come out of the sky. stays: for how many seconds
// fire stands there then, from one telling to the next, and with how much of its force. ring: it stands in a ring so
// thick, about whoever let it go, and nothing flies.
interface Way { ability: SpellId | GreatName; far: number; balls: number; apart: number; lasts: number; force: number; back: number;
  line?: readonly [from: number, step: number]; thick?: true; above?: true;
  stays?: { lasts: number; tells: number; force: number }; ring?: number }
interface Ball { id: number; way: Way; to: Place; at: number }
interface Fire { id: number; way: Way; at: Place; from: number; until: number }

// What whoever plays lets go by their own hand, where that is not every missile at once (HallShots.signed): Fireball in
// one of three ways, and the great spells (DR-741, OR-14379). None of it does them any harm, wherever it comes down.
export class HallCalled {
  private static readonly ways: Readonly<Record<Called['what'], Way>> = {
    vast: { ability: 'fireball', far: 7, balls: 1, apart: 0, lasts: 0.55, force: 1, back: 1.5 },
    string: { ability: 'fireball', far: 2.3, balls: 7, apart: 0.12, lasts: 0.22, force: 1, back: 0.8, line: [3, 2.2] },
    stays: { ability: 'fireball', far: 3.6, balls: 1, apart: 0, lasts: 0.45, force: 0.5, back: 0,
      stays: { lasts: 8, tells: 0.6, force: 0.25 } },
    wall_of_fire: { ability: 'wall_of_fire', far: 5, balls: 1, apart: 0, lasts: 0, force: 1, back: 0, ring: 0.9,
      stays: { lasts: 10, tells: 0.4, force: 1 } },
    meteor_swarm: { ability: 'meteor_swarm', far: 5, balls: 4, apart: 0.45, lasts: 0.9, force: 1, back: 3, thick: true,
      above: true },
  };
  // How near, and how far off, the first can come down; and from where one out of the sky is seen to come, from there.
  private static readonly off = { least: 3, most: 11 } as const;
  private static readonly sky: Place = [5, -13];
  // So that none has the number of a ball that goes off by itself (HallFireball).
  private many = 1e6;
  private readonly aim: HallAim;
  private balls: Ball[] = [];
  private fires: Fire[] = [];
  constructor(private readonly around: Around) { this.aim = new HallAim(around); }
  // For how many seconds something of it goes on telling on them.
  static lasts(what: Called['what']): number { return this.ways[what].stays?.lasts ?? 0; }
  lets({ what, to, here, seeks }: Called, tick: number): void {
    const way = HallCalled.ways[what], { player: { at }, sees } = this.around;
    this.around.say({ kind: 'signs', at, what });
    if (way.ring) { this.stands(way, at, tick); return; }
    const first = here ? at : (seeks && this.aim.thickest(this.aim.seen(Math.min(...sees(), HallCalled.off.most)), way.far)?.at)
      || this.pointed(to, HallSpace.far(at, to));
    for (const [n, one] of this.places(way, first).entries()) {
      const id = ++this.many, sent = tick + Math.round(n * way.apart * HallClock.ticks);
      const from: Place = way.above ? [one[0] + HallCalled.sky[0], one[1] + HallCalled.sky[1]] : at;
      this.balls.push({ id, way, to: one, at: sent + Math.round(way.lasts * HallClock.ticks) });
      this.around.say({ kind: 'hurls', ball: id, at: from, to: one, far: way.far, lasts: way.lasts + n * way.apart,
        ...way.above && { above: true } });
    }
  }
  on(tick: number): void {
    for (const ball of this.balls.filter(b => tick >= b.at)) { this.bursts(ball, tick); }
    for (const fire of this.fires) {
      if ((tick - fire.from) % Math.round(fire.way.stays!.tells * HallClock.ticks) === 0) { this.tells(fire, tick); }
      if (tick >= fire.until) { this.around.say({ kind: 'ceases', id: fire.id, ability: fire.way.ability }); }
    }
    this.fires = this.fires.filter(f => tick < f.until);
  }
  // Where one points, as far off as it can come down, or up to the wall that is before it.
  private pointed(to: Place, off: number): Place {
    const { player: { at }, ground } = this.around, { least, most } = HallCalled.off;
    for (let far = Math.max(least, Math.min(most, off)); far > 0.5; far -= 0.5) {
      const place = HallSpace.toward(at, to, far);
      if (ground.clear(at, place)) { return place; }
    }
    return at;
  }
  // Where each of them comes down.
  private places({ balls, line, thick, far }: Way, first: Place): Place[] {
    const { player: { at }, ground } = this.around, out: Place[] = [];
    if (line) {
      const [from, step] = line, to = HallSpace.far(at, first) > 0.1 ? first : [at[0] + 1, at[1]] as Place;
      for (let n = 0; n < balls; n++) {
        const place = HallSpace.toward(at, to, from + n * step);
        if (!ground.clear(at, place)) { break; }
        out.push(place);
      }
      return out.length ? out : [first];
    }
    out.push(first);
    while (thick && out.length < balls) { out.push(this.next(out, far)); }
    return out;
  }
  // Where most of them are who are not near any other, or a little aside of the first.
  private next(had: readonly Place[], far: number): Place {
    const all = this.around.foes().filter(f => this.seen(f) && had.every(h => HallSpace.far(h, f.at) > far * 0.9));
    const best = this.aim.thickest(all, far), [x, y] = had[0]!, turn = had.length * 2.1;
    return best?.at ?? this.around.ground.stood([x + Math.cos(turn) * far, y + Math.sin(turn) * far], 0.3);
  }
  private seen({ at: [x, y] }: Body): boolean {
    const { player: { at }, sees } = this.around, [wide, tall] = sees();
    return Math.abs(x - at[0]) <= wide && Math.abs(y - at[1]) <= tall;
  }
  private bursts(ball: Ball, tick: number): void {
    const { around } = this, { id, way, way: { ability, far, force, back }, to } = ball;
    this.balls = this.balls.filter(b => b !== ball);
    around.say({ kind: 'bursts', ball: id, at: to, far });
    for (const foe of around.foes()) {
      const off = HallSpace.far(foe.at, to);
      if (off - foe.round > far || !around.ground.clear(to, foe.at)) { continue; }
      around.falls(ability, foe, { when: `called:${id}`, force, from: to, ...back && { back: Math.max(0, far - off) + back } });
    }
    around.fire(to, far, ability);
    if (way.stays) { this.stands(way, to, tick); }
  }
  private stands(way: Way, at: Place, tick: number): void {
    const id = ++this.many, { lasts } = way.stays!;
    this.fires.push({ id, way, at, from: tick, until: tick + lasts * HallClock.ticks });
    this.around.say({ kind: 'casts', id, ability: way.ability, at, far: way.far, lasts });
  }
  private tells({ id, way: { ability, far, ring, stays }, at }: Fire, tick: number): void {
    const { around } = this;
    for (const foe of around.foes()) {
      const off = HallSpace.far(foe.at, at);
      if (off - foe.round > far || (ring && off + foe.round < far - ring) || !around.ground.clear(at, foe.at)) { continue; }
      around.falls(ability, foe, { when: `called:${id}:${tick}`, force: stays!.force, from: at });
    }
    around.fire(at, far, ability);
  }
}
