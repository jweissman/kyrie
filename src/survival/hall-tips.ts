import type { ArenaAbility } from 'kyr-lang';
import { HallClock } from './hall-clock';
import { HallQuiver, type Arrow, type HeadName, type Substance } from './hall-quiver';
import { HallRules } from './hall-rules';
import { HallSpace } from './hall-space';
import type { Armed } from './hall-standing';
import type { ArmId, Body, FoeKind, Place } from './hall-types';

// An arrow as it comes down: which way it went, a word of its own for the dice, and to whom it came, if to anybody.
interface Came { shaft: number; way: Place; when: string; foe?: Body }
type Struck = Required<Came>;
// Thorns that stand in the floor: where, until which tick, and when they next prick.
interface Thorns { at: Place; until: number }

// What an arrow does besides its own blow, by its head and by what is in its shaft (DR-739, OR-14375): each does a
// thing of its own to whoever it strikes, or to all who stand by them, and none is the same with another colour. What
// lasts, and every save and resistance, is the rules'; who stands near enough, and how long one is lame, is the hall's.
export class HallTips {
  // How far about what goes out of a shaft comes to, in squares.
  private static readonly far = { fire: 1.2, force: 1.3, light: 1.7, air: 1.3, water: 1.2, growth: 0.9,
    lightning: 4 } as const;
  // For how many seconds one is lame by a barb, held by roots, blinded, turned on the rest, raised, and wet; and for
  // how long thorns stand.
  private static readonly lasts = { barb: 2.5, roots: 1.6, light: 1.5, mind: 3, death: 6, wet: 5, thorns: 3 } as const;
  // For how many rounds a wound bleeds, poison works, and acid clings.
  private static readonly rounds = { bleed: 3, poisoned: 4, acid: 2 } as const;
  // How many squares one is thrown by a blunt head, by force, and by wind.
  private static readonly throws = { blunt: 2, force: 2.4, air: 1.3 } as const;
  // How much of its pace is left one who is lame, who is wet, and who stands in thorns.
  private static readonly lame = { barb: 0.45, wet: 0.75, thorns: 0.5 } as const;
  // By how much acid eats armour; how many lightning leaps to; how many of the dead are up at once; how many patches of
  // thorns there are at the most; and how many ticks from one prick to the next.
  private static readonly is = { eats: 2, leaps: 2, woken: 3, patches: 8, pricks: 12 } as const;
  // Who has iron on them, or in their hand.
  private static readonly iron: ReadonlySet<FoeKind | undefined> = new Set(['goblin', 'gnoll', 'archer', 'trapper',
    'adept'] as const);
  private static readonly spark = HallTips.act('arrow_lightning', 'lightning', '1d6');
  private static readonly thorn = HallTips.act('arrow_thorns', 'piercing', '1d2');
  arrow: Arrow = HallQuiver.arrow([]);
  // How many times as much its head does, and its shaft.
  private head = 1;
  private shaft = 1;
  private readonly lamed = new Map<Body, number>();
  private readonly wet = new Map<Body, number>();
  private thorns: Thorns[] = [];
  private tick = 0;
  constructor(private readonly around: Armed) {}
  private static act(id: string, damageType: 'lightning' | 'piercing', expression: string): ArenaAbility {
    return { id, name: 'Arrow', effects: [{ kind: 'damage', target: 'enemy', damageType, triggers: false,
      amount: { kind: 'deem', expression } }] };
  }
  holds(arms: readonly ArmId[]): void {
    this.arrow = HallQuiver.arrow(arms);
    this.head = HallQuiver.twice(arms, 'head') ? 2 : 1;
    this.shaft = HallQuiver.twice(arms, 'shaft') ? 2 : 1;
  }
  on(tick: number): void {
    this.tick = tick;
    for (const [foe, until] of this.lamed) {
      if (tick >= until) { this.lamed.delete(foe); foe.lame = undefined; }
    }
    for (const [foe, until] of this.wet) { if (tick >= until) { this.wet.delete(foe); } }
    this.thorns = this.thorns.filter(t => t.until > tick);
    if (tick % HallTips.is.pricks === 0) { for (const one of this.thorns) { this.pricks(one); } }
  }
  // It has hurt somebody, who may be down by it.
  strikes(struck: Struck): void {
    const { foe, shaft } = struck, { arrow } = this, up = HallRules.up(foe.fighter);
    if (up && arrow.head !== 'plain' && arrow.head !== 'bodkin') {
      this.heads(arrow.head, struck);
      this.tells(shaft, arrow.head, foe.at, { on: [foe] });
    }
    if (arrow.shaft && (up || HallTips.still.has(arrow.shaft))) { this.shafts(arrow.shaft, struck); }
  }
  // It is in the floor or a wall, and whatever goes out all round goes out there.
  comes(shaft: number, at: Place): void {
    const { arrow } = this, struck = { shaft, way: [0, 1] as Place, when: `floor:${shaft}` };
    if (arrow.head === 'pitch' && this.head > 1) { this.around.fire(at, 0.6); this.burns(at, 0.6, struck.when); }
    if (arrow.shaft && HallTips.out.has(arrow.shaft)) { this.goes(arrow.shaft, at, struck); }
  }
  // What goes out all round from wherever one comes down; and what does its work whether the one who is struck is up
  // after it or not.
  private static readonly out: ReadonlySet<Substance> = new Set(['fire', 'force', 'light', 'water', 'growth', 'air']);
  private static readonly still: ReadonlySet<Substance> = new Set([...this.out, 'death', 'lightning']);
  private heads(head: Exclude<HeadName, 'plain' | 'bodkin'>, { foe, way, when }: Struck): void {
    const { around, head: many } = this, { rounds, throws, lasts, lame } = HallTips;
    switch (head) {
      // Any arrow may leave one that bleeds; this leaves two.
      case 'broad':
        for (const wound of ['bleed', 'bleeding']) { around.lays(foe, wound, rounds.bleed * many); }
        return;
      case 'blunt': around.heaves(foe, way, { squares: throws.blunt * many }); return;
      case 'barbed': this.lames(foe, lame.barb, lasts.barb * many); return;
      case 'venomed': around.lays(foe, 'poisoned', rounds.poisoned * many); return;
      case 'pitch': around.lights(foe, when);
    }
  }
  private shafts(shaft: Substance, struck: Struck): void {
    const { foe } = struck, { around, shaft: many } = this, { lasts, rounds, is } = HallTips;
    switch (shaft) {
      case 'cold': this.freezes(struck); break;
      case 'acid':
        around.lays(foe, 'acid_clinging', rounds.acid * many);
        foe.fighter.equipment.armorAc = Math.max(0, foe.fighter.equipment.armorAc - is.eats);
        break;
      case 'shadow': foe.dim = many; break;
      case 'mind': around.sides(foe, lasts.mind * many); break;
      case 'earth': this.lames(foe, 0, lasts.roots * many); break;
      case 'lightning': this.leaps(struck); return;
      case 'death': this.wakes(struck); return;
      default: this.goes(shaft, foe.at, struck); return;
    }
    this.tells(struck.shaft, shaft, foe.at, { on: [foe] });
  }
  // What goes out of it all round.
  private goes(shaft: Substance, at: Place, struck: Came): void {
    const { around, shaft: many } = this, { far, lasts } = HallTips;
    switch (shaft) {
      case 'fire': this.bursts(at, struck); return;
      case 'growth': this.grows(struck.shaft, at); return;
      case 'force': this.blows(at, { shaft, far: far.force, squares: HallTips.throws.force * (many > 1 ? 1.5 : 1) },
        struck); return;
      case 'air': this.blows(at, { shaft, far: far.air, squares: HallTips.throws.air * many }, struck); return;
      case 'light': {
        const all = this.near(at, far.light);
        for (const one of all) { around.strays(one, lasts.light * many); around.lays(one, 'dazzled', 2 * many); }
        this.tells(struck.shaft, shaft, at, { on: all, far: far.light }); return;
      }
      case 'water': { this.drenches(at, far.water * many, struck); return; }
      default: throw new Error(`Nothing goes out of ${shaft}`);
    }
  }
  private near(at: Place, far: number): Body[] {
    return this.around.foes().filter(f => HallSpace.far(f.at, at) - f.round < far);
  }
  private bursts(at: Place, { shaft, when }: Came): void {
    const far = HallTips.far.fire * (this.shaft > 1 ? 1.5 : 1);
    this.tells(shaft, 'fire', at, { on: this.near(at, far), far });
    this.around.fire(at, far);
    this.burns(at, far, when);
  }
  private burns(at: Place, far: number, when: string): void {
    for (const foe of this.near(at, far)) { this.around.lights(foe, when); }
  }
  // Each goes deeper; whoever is frozen already is broken. Water has it go twice as deep.
  private freezes({ foe, way: [x, y], when }: Struck): void {
    const { around } = this;
    if (around.cold(foe) < 3) { around.chills(foe, this.shaft * (this.wet.has(foe) ? 2 : 1)); return; }
    around.cracks(foe, { when, from: [foe.at[0] - x, foe.at[1] - y] });
  }
  // To the nearest who have iron on them, or are wet.
  private leaps({ shaft, foe, when }: Struck): void {
    const on = this.near(foe.at, HallTips.far.lightning)
      .filter(f => f !== foe && HallRules.up(f.fighter) && (HallTips.iron.has(f.kind) || this.wet.has(f)))
      .sort((a, b) => HallSpace.far(a.at, foe.at) - HallSpace.far(b.at, foe.at))
      .slice(0, HallTips.is.leaps * this.shaft);
    this.tells(shaft, 'lightning', foe.at, { on });
    for (const one of on) {
      this.around.strikes(one, { when: `${when}:${one.fighter.id}`, way: HallSpace.way(foe.at, one.at), back: 0.3,
        act: HallTips.spark, with: 'lightning' });
    }
  }
  private blows(at: Place, { shaft, far, squares }: { shaft: 'force' | 'air'; far: number; squares: number },
    { shaft: id, foe, way }: Came): void {
    const all = this.near(at, far).filter(f => HallRules.up(f.fighter));
    this.tells(id, shaft, at, { on: all, far });
    for (const one of all) { this.around.heaves(one, one === foe ? way : HallSpace.way(at, one.at), { squares }); }
  }
  private drenches(at: Place, far: number, { shaft }: Came): void {
    const all = this.near(at, far), { lasts, lame } = HallTips;
    this.tells(shaft, 'water', at, { on: all, far });
    for (const one of all) {
      one.fighter.statuses = one.fighter.statuses.filter(s => s.id !== 'burning');
      this.wet.set(one, this.tick + lasts.wet * HallClock.ticks);
      this.lames(one, lame.wet, lasts.wet);
    }
  }
  private wakes({ shaft, foe }: Struck): void {
    if (HallRules.up(foe.fighter)) { return; }
    if (this.around.wakes(foe, { seconds: HallTips.lasts.death, most: HallTips.is.woken * this.shaft })) {
      this.tells(shaft, 'death', foe.at, { on: [foe] });
    }
  }
  private grows(shaft: number, at: Place): void {
    const { is: { patches }, lasts: { thorns }, far: { growth: far } } = HallTips;
    if (this.thorns.some(t => HallSpace.far(t.at, at) < far / 2)) { return; }
    const lasts = thorns * this.shaft;
    this.thorns = [...this.thorns, { at, until: this.tick + lasts * HallClock.ticks }].slice(-patches);
    this.tells(shaft, 'growth', at, { on: [], far, lasts });
  }
  private pricks({ at }: Thorns): void {
    for (const foe of this.near(at, HallTips.far.growth)) {
      this.lames(foe, HallTips.lame.thorns, 0.5);
      this.around.strikes(foe, { when: `thorns:${this.tick}:${at.join()}`, way: HallSpace.way(at, foe.at), back: 0,
        act: HallTips.thorn, with: 'thorns' });
    }
  }
  // The worse of two, for as long as the longer of them.
  private lames(foe: Body, to: number, seconds: number): void {
    const until = this.tick + Math.round(seconds * HallClock.ticks);
    foe.lame = Math.min(foe.lame ?? 1, to);
    this.lamed.set(foe, Math.max(this.lamed.get(foe) ?? 0, until));
  }
  private tells(shaft: number, of: HeadName | Substance, at: Place, { on, far, lasts }: { on: readonly Body[];
    far?: number; lasts?: number }): void {
    this.around.say({ kind: 'tells', shaft, of, at, on: on.map(f => f.fighter.id), ...far && { far },
      ...lasts && { lasts } });
  }
}
