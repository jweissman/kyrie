import { HallClock } from './hall-clock';
import { HallRules } from './hall-rules';
import type { Body, Bolt, Ground, Happening, Place, Receipt, Slot } from './hall-types';

// A fight in a hall with nothing drawn (OR-14202; DR-683): somebody who goes where they are taken, spells that go off
// by themselves at whoever is nearest, and foes who come on and strike. It goes by ticks of one length, and a round of
// the rules goes by in a second. The hall says where everybody is and what is in the way; the rules settle the rest
// (HallRules). The same key, and the same places gone to, make the same end.
export class HallFight {
  static readonly ticks = HallClock.ticks;
  // How near another a body comes, past the width of both, and how far off a blow lands.
  private static readonly close = 0.35;
  private static readonly blow = 0.6;
  // How much further than its reach a thing will fly after somebody who goes away from it.
  private static readonly after = 1.25;
  foes: Body[];
  bolts: Bolt[] = [];
  tick = 0;
  private readonly rules: HallRules;
  private readonly slots: readonly Slot[];
  // The tick at which each slot can go off again, and at which each foe can strike again.
  private readonly ready: number[];
  private readonly rested: Record<string, number> = {};
  private receipts: Receipt[] = [];
  private many = 0;
  constructor(key: string, private readonly ground: Ground, readonly player: Body, { foes, slots }:
    { foes: readonly Body[]; slots: readonly Slot[] }) {
    this.foes = [...foes];
    this.slots = slots;
    this.ready = slots.map(() => 0);
    this.rules = new HallRules(key, [player, ...foes].map(b => b.fighter));
  }
  // Whether whoever plays is down.
  get over(): boolean { return !HallRules.up(this.player.fighter); }
  // One more foe, come in by a door.
  enters(foe: Body): void { this.foes.push(foe); this.rules.enters(foe.fighter); }
  // The next tick, whoever plays being where they have walked to, and striking if they have. What happened in it.
  on(at: Place, strikes = false): readonly Receipt[] {
    this.receipts = [];
    if (this.over) { return this.receipts; }
    this.tick++;
    this.player.at = at;
    if (this.tick % HallFight.ticks === 0) { this.rules.passes(); this.told(); }
    this.casts();
    if (strikes) { this.struck(); }
    for (const bolt of this.bolts) { this.flies(bolt); }
    this.bolts = this.bolts.filter(b => b.left > 0);
    for (const foe of this.foes) { this.comes(foe); }
    return this.receipts;
  }
  private say(what: Happening): void { this.receipts.push({ ...what, tick: this.tick }); }
  static far(a: Place, b: Place): number { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  // Each slot that is ready goes off, if there is anybody to go off at. It waits for somebody, and is not wasted.
  private casts(): void {
    const { player: { fighter, at }, tick } = this;
    if (!HallRules.able(fighter)) { return; }
    for (const [n, { ability, pace, reach, every }] of this.slots.entries()) {
      const foe = tick >= this.ready[n]! ? this.nearest(at, reach) : undefined;
      if (!foe) { continue; }
      const id = ++this.many, to = foe.fighter.id;
      this.ready[n] = tick + every * HallFight.ticks;
      this.bolts.push({ id, ability, to, at, left: reach * HallFight.after, pace: pace / HallFight.ticks });
      this.say({ kind: 'looses', bolt: id, ability, by: fighter.id, to, at });
    }
  }
  // A blow of theirs at the nearest that is near enough, once a round. It can be struck at nobody, and is not wasted.
  private struck(): void {
    const { player: { fighter, at, round }, tick } = this, { id } = fighter;
    if (!HallRules.able(fighter) || tick < (this.rested[id] ?? 0)) { return; }
    const foe = this.nearest(at, Infinity);
    if (!foe || HallFight.far(at, foe.at) - round - foe.round > HallFight.blow) { return; }
    this.rested[id] = tick + HallFight.ticks;
    this.say({ kind: 'swings', who: id });
    this.rules.does(fighter, 'melee', foe.fighter.id, tick);
    this.told();
  }
  // The nearest foe that can be seen from a place, no further off than so many squares.
  private nearest(at: Place, reach: number): Body | undefined {
    const near = this.foes.map(foe => [foe, HallFight.far(at, foe.at)] as const).filter(([, far]) => far <= reach)
      .sort((a, b) => a[1] - b[1]);
    return near.find(([foe]) => this.ground.clear(at, foe.at))?.[0];
  }
  // A bolt goes after the one it was loosed at, whichever way they go, and is stopped by a wall.
  private flies(bolt: Bolt): void {
    const foe = this.foes.find(f => f.fighter.id === bolt.to);
    if (!foe) { this.stops(bolt, 'nobody'); return; }
    const far = HallFight.far(bolt.at, foe.at), by = Math.min(bolt.pace, far),
      to = HallFight.toward(bolt.at, foe.at, by);
    if (!this.ground.clear(bolt.at, to)) { this.stops(bolt, 'wall'); return; }
    [bolt.at, bolt.left] = [to, bolt.left - by];
    if (far - by <= foe.round) { this.lands(bolt, foe); } else if (bolt.left <= 0) { this.stops(bolt, 'reach'); }
  }
  private static toward(from: Place, to: Place, by: number): Place {
    const part = by / (this.far(from, to) || 1);
    return [from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part];
  }
  private stops(bolt: Bolt, by: 'wall' | 'reach' | 'nobody'): void {
    bolt.left = 0;
    this.say({ kind: 'stopped', bolt: bolt.id, by, at: bolt.at });
  }
  private lands(bolt: Bolt, foe: Body): void {
    bolt.left = 0;
    this.say({ kind: 'lands', bolt: bolt.id, on: foe.fighter.id, at: bolt.at });
    this.rules.does(this.player.fighter, bolt.ability, foe.fighter.id, bolt.id);
    this.told();
  }
  // Nearer by a tick's walking; or a blow, once a round, by one who is near enough.
  private comes(foe: Body): void {
    const { player: { at, round, fighter }, tick } = this, { id } = foe.fighter;
    if (!foe.pace || this.over || !HallRules.able(foe.fighter)) { return; }
    const far = HallFight.far(foe.at, at) - round - foe.round;
    if (far > HallFight.close) {
      foe.at = this.ground.stood(HallFight.toward(foe.at, at, Math.min(foe.pace / HallFight.ticks, far)), foe.round);
    }
    if (far > HallFight.blow || tick < (this.rested[id] ?? 0) || !this.ground.clear(foe.at, at)) { return; }
    this.rested[id] = tick + HallFight.ticks;
    this.say({ kind: 'swings', who: id });
    this.rules.does(foe.fighter, 'melee', fighter.id, tick);
    this.told();
  }
  // What the rules have just said is told, and whoever is down by it has fallen.
  private told(): void {
    for (const event of this.rules.taken()) { this.say({ kind: 'rules', event }); }
    for (const { fighter, mends } of this.foes.filter(b => !HallRules.up(b.fighter))) {
      if (mends) {
        Object.assign(fighter, { hp: fighter.maxHp, statuses: [], nonlethal: 0 });
        this.say({ kind: 'mends', who: fighter.id });
        continue;
      }
      this.foes = this.foes.filter(b => b.fighter !== fighter);
      this.rules.leaves(fighter);
      this.say({ kind: 'falls', who: fighter.id });
    }
    if (this.over) { this.say({ kind: 'falls', who: this.player.fighter.id }); }
  }
}
