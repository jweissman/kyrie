import { Charms, type CharmName, type SlotName } from '../rules/charms';
import type { MasteryName } from '../rules/masteries';
import { HallArts } from './hall-arts';
import { HallCast } from './hall-cast';
import { HallClock } from './hall-clock';
import { HallFight } from './hall-fight';
import { HallLessons } from './hall-lessons';
import { HallOffers } from './hall-offers';
import { HallPlaces } from './hall-places';
import { HallSelf } from './hall-self';
import { HallSignature } from './hall-signature';
import type { ArmId, Body, FoeKind, Ground, Hand, Offered, Place, Receipt, SpellId, Standing } from './hall-types';

// What a film is of: a spell with what is grafted on it, and another beside it, or a charm alone in a slot, or an art
// of arms, learned once or again. twice: the signature is let go again.
// signs: the spell in the signature's place.
interface Subject { slot: SlotName; spell?: SpellId | undefined; beside?: SpellId; grafts: CharmName[];
  arms?: readonly ArmId[] | undefined; alone?: CharmName; twice?: true;
  signs?: string | undefined }
// As whoever plays is, whom it is for: where they stand, with nothing near; their level, what is grafted on each of
// their spells, and the spell in the signature's place; and into which place one would go that they learned now.
// without: the same film without what it is of, which is what it is measured against.
export interface Filming { level: number; start: Place; grafts?: Record<string, CharmName[]>;
  signs?: string | undefined; at?: SlotName; without?: boolean }
// How whoever plays goes, in squares a second, across; where the foes stand, from them, and how much of their pace they
// go at; when the signature is let go, in seconds; how many squares are
// seen across it; how long it lasts; and what they are, if they are not rats.
interface Scene { goes: number; foes: readonly Place[]; kind?: FoeKind; slow?: number; signs?: number; across?: number;
  lasts?: number }

// A few seconds of a fight with one thing that can be chosen and nothing else (DR-725), by the same rules as the run it
// is chosen in, so that what it does is seen before it is taken. Whoever plays has all they have there, but is not
// hurt.
export class HallFilm {
  private static readonly near: readonly Place[] = [[3.4, -0.5], [3.7, 0.6], [4.4, 0]];
  private static readonly open: Ground = { stood: HallFilm.stood, clear: HallFilm.clear };
  private static stood(this: void, at: Place): Place { return at; }
  private static clear(this: void): boolean { return true; }
  // Two little crowds, one to either side.
  private static readonly sides: readonly Place[] = [[4.2, -0.7], [4.6, 0.5], [5.2, -0.1], [-4.4, 0.6], [-4.8, -0.5],
    [-5.4, 0.2]];
  private static readonly ahead: readonly Place[] = [[5, 0], [6.4, -0.7], [6.6, 0.8], [8, 0.1],
    [8.4, -1.3], [8.6, 1.3]];
  private static readonly behind: readonly Place[] = [[-6, 0], [-6.6, 0.8], [-6.8, -0.7], [-7.6, 0.2], [-8, -0.9],
    [-8.4, 1]];
  private static readonly crowds: readonly Place[] = [[7.5, -2.6], [8.3, -3.2], [8.4, -2], [9.2, -2.7], [-7.5, 2.4],
    [-8.2, 1.7], [-8.4, 3], [-9.2, 2.3]];
  // Two crowds of five, one to either side, and no further off than most spells go.
  private static readonly pairs: readonly Place[] = [1, -1].flatMap(way => [[5, 0], [5.6, -0.9], [5.7, 0.9],
    [6.5, -0.4], [6.6, 0.6]].map(([x, y]): Place => [x! * way, y!]));
  // Four of them, one in each corner.
  private static readonly fours: readonly Place[] = [[5.6, 3], [5.6, -3], [-5.6, 3], [-5.6, -3]].flatMap(([x, y]) =>
    [[0, 0], [0.9, 0.3], [0.3, 0.9], [-0.6, 0.6], [0.6, -0.6]].map(([a, b]): Place => [x! + a!, y! + b!]));
  // Those who come after the first have gone.
  private static readonly late: readonly Place[] = [[12.5, -1.6], [13, 1.2], [13.4, 0], [14.6, -0.8], [15, 1], [16, 0],
    [17, -1.2], [17.6, 0.8]];
  // As many as eight all about them, some nearer than others.
  private static round(far: number): Place[] {
    return Array.from({ length: 8 }, (_, i): Place => {
      const turn = i * Math.PI / 4 + 0.3, off = far + i % 3 * 0.9;
      return [Math.cos(turn) * off, Math.sin(turn) * off];
    });
  }
  // A few on either side, so far off.
  private static sidesAt(far: number): Place[] {
    return [[-far, 2.6], [-far - 0.4, 1.8], [-far - 0.8, 2.9], [far, 3], [far + 0.5, 2.2]];
  }
  private static readonly scenes: Readonly<Record<string, Scene>> = {
    missile: { goes: 0, foes: [...this.ahead, [9.6, 0.4], [9.9, -0.7], [10.4, 1]], slow: 0.6, lasts: 2 },
    servant: { goes: 2.6, foes: [...this.ahead, [11, -0.4], [11.6, 0.9]], slow: 0.5, lasts: 2.6 }, 
    field: { goes: 1.2, foes: this.behind, across: 17, lasts: 3.4 },
    ball: { goes: 0, foes: this.crowds, slow: 0.3, across: 21 },
    reaction: { goes: 0, foes: this.sides, lasts: 2.6 }, ward: { goes: 0, foes: this.near, lasts: 2.5 },
    area: { goes: 0, foes: this.sides, across: 12, lasts: 2.8 }, cone: { goes: 0, foes: this.sides, lasts: 2.6 },
    invulnerability: { goes: 0, foes: [[7, -1.6], [7.6, 1.4], [-7, 0.4]], kind: 'adept', across: 17, lasts: 3.6 },
    protection_from_arrows: { goes: 0, foes: [[7.5, -1.4], [8, 1.2], [-7.5, 0.5], [-7, -1.6]], kind: 'archer',
      across: 17, lasts: 3.4 },
    ray: { goes: 0, foes: HallFilm.ahead, slow: 0.5, across: 13, lasts: 3 },
    grease: { goes: 0, foes: HallFilm.ahead, across: 13, lasts: 3.4 },
    shatter: { goes: 0, foes: HallFilm.ahead, slow: 0.3, across: 13 },
    'shatter more': { goes: 0, foes: HallFilm.fours, slow: 0.2, across: 17 },
    cone_of_cold: { goes: 0, foes: HallFilm.pairs, slow: 0.5, across: 17 },
    thorns: { goes: 0, foes: [...this.near, [-3.4, 0.4], [-3.8, -0.6]], lasts: 2.6 },
    'thorns more': { goes: 0, foes: [...this.round(2.4), ...this.round(5)], lasts: 3.2 },
    // What goes on from where it burst is seen where there is another crowd not far from there.
    'ball chain': { goes: 0, foes: [...this.crowds, [6.4, 4.2], [7.2, 4.9], [6.1, 5.3], [7, 3.9]], slow: 0.2, across: 21 },
    'outburst chain': { goes: 0, foes: [...this.near, [-3.4, 0.4], ...this.sidesAt(8), ...this.sidesAt(10)],
      slow: 0.9, across: 17, lasts: 3 },
    'flaming_sphere chain': { goes: 1.2, foes: [...this.ahead, ...this.round(9), ...this.round(11)],
      slow: 0.2, across: 17, lasts: 7 },
    outburst: { goes: 0, foes: [...this.near, [-3.4, 0.4], [-3.8, -0.6], [0.3, 3.6]], across: 11, lasts: 2.6 },
    ice_storm: { goes: 0, foes: HallFilm.crowds, slow: 0.3, across: 21, lasts: 3.4 },
    aura: { goes: 1.2, foes: [...this.sides, ...this.crowds], across: 15, lasts: 3.6 },
    seize: { goes: 1.2, foes: [[1.9, 0], ...this.ahead, [7.4, -0.2], [9.2, 0.3]], slow: 0.7, across: 13, lasts: 3 },
    'seize more': { goes: 1.2, foes: [[1.9, 0], [-1.8, 0.7], [-2.2, -0.8], [-3, 0.2], ...this.ahead, [9.2, 0.3]], slow: 0.7,
      across: 13, lasts: 3 },
    planted: { goes: 0, foes: this.round(2.6), slow: 0.8, across: 11, lasts: 3.2 },
    headlong: { goes: 6.75, foes: [[6, 0.2], [7, -0.6], [7.4, 0.5], [11.4, 0], [12, 0.8], [12.4, -0.7], [16, 0.3],
      [16.6, -0.4]], slow: 0.3, across: 15, lasts: 2.6 },
    sweep: { goes: 0, foes: this.round(2.2), across: 11, lasts: 2.6 },
    parry: { goes: 0, foes: this.near, lasts: 2.8 },
    'parry more': { goes: 0, foes: [[6.5, -1.4], [7, 1.2], [-6.5, 0.5]], kind: 'archer', across: 17, lasts: 3.4 },
    signature: { goes: 2.4, foes: [...this.ahead, ...this.crowds, ...this.late], slow: 0.5, signs: 0.3, across: 12 },
  };
  private readonly fight: HallFight;
  private readonly scene: Scene;
  private tick = 0;
  private readonly twice: boolean;
  // has: what whoever plays has in it, where that is not all it is a film of.
  constructor(private readonly start: Place, level: number, private readonly of: Subject, has: Subject = of) {
    const { spell, slot, grafts, arms: [arm] = [] } = of, calling = arm ? 'warrior' : 'mage';
    const you = HallCast.you(start, calling), self = new HallSelf(you, calling);
    const first = HallCast.spells(), missile = spell === 'magic_missile' || (!spell && slot === 'signature');
    this.twice = !!has.twice;
    for (let n = 1; n < level; n++) { self.rises(); }
    for (const one of [has.spell, has.beside]) { if (one && one !== 'magic_missile') { self.learns(one); } }
    const scene = HallFilm.shown(of);
    // What is done to a ward is seen where there are some on either side.
    this.scene = scene.foes === HallFilm.near && grafts.length ? { ...scene, foes: HallFilm.sides } : scene;
    const { foes: all, kind = 'rat', slow = 1 } = this.scene, foes = all.map(([x, y], n): Body => {
      const foe = HallCast.comes(kind, n, [start[0] + x, start[1] + y]);
      return { ...foe, pace: foe.pace * slow };
    });
    const many = HallCast.missiles(level), cast = Charms.cast('missile', spell === 'magic_missile' ? has.grafts : []);
    this.fight = new HallFight('film', HallFilm.open, you, { foes, signature: { ...first.signature,
      ...HallSignature.grown(level, many) },
      slots: missile ? [{ ...first.slot, many, cast }] : [], armed: !!arm });
    this.fight.arms?.holds(has.arms ?? []);
    this.fight.level = level;
    const stands = slot === 'signature' ? undefined : has.spell;
    this.fight.slots.holds(stands ? [stands, has.beside] : [], { ...spell && { grafts: { [spell]: has.grafts } },
      ...has.signs && { signs: has.signs }, ...has.alone && { slots: { [slot]: has.alone } } },
    stands ? { [stands]: slot } : {});
  }
  // The scene for one of them: by what it is, and more of it; or how it goes off in its place; or its family.
  private static shown({ spell, slot, grafts, arms: [arm, again] = [] }: Subject): Scene {
    if (slot === 'signature') { return this.scenes.signature!; }
    const { scenes } = this, goes = spell && HallPlaces.goes(spell, slot), name = spell ?? arm ?? slot;
    const kind = goes && scenes[goes] ? [goes] : [name, spell && HallLessons.family(spell)], on = `${grafts.at(-1)}`;
    const more = (grafts.length || again) && kind.map(k => scenes[`${k} ${on}`] ?? scenes[`${k} more`]).find(Boolean);
    return more || (goes && scenes[goes]) || scenes[name] || (spell && scenes[HallLessons.family(spell)])
      || { goes: 0, foes: this.sides };
  }
  // One of the things that are offered, as a film of itself.
  static of(offers: Offered, how: Filming, n: number): HallFilm | undefined {
    const one = this.subjects(offers, how)[n], own = one?.slot === 'signature' ? one.spell : undefined;
    const subject = one && { ...one, signs: own ?? how.signs };
    return subject && new HallFilm(how.start, how.level, subject,
      how.without ? this.less(subject, how.signs) : subject);
  }
  private static subjects({ spells, charm, slots = [], masteries, again = [] }: Offered,
    { grafts = {}, at }: Filming): Subject[] {
    return masteries ? masteries.map(m => this.mastered(m))
      : charm ? slots.map(({ slot, spell, charm: own = charm }) => spell
      ? { slot, spell, grafts: [...grafts[spell] ?? [], own] } : { slot, grafts: [], alone: own })
      : spells.map(one => HallArts.is(one)
        ? { slot: 'area', arms: again.includes(one) ? [one, one] : [one], grafts: [] }
        : { slot: at ?? HallLessons.slot(one), spell: one, grafts: [] });
  }
  // How long all of those together are, in ticks.
  static long(offers: Offered, of: (n: number) => HallFilm | undefined): number {
    return HallOffers.heads(offers).reduce((all, n) => all + (of(n)?.lasts ?? 0), 0);
  }
  // At which tick of one the most is seen of what it is a film of: where what comes of it in a fifth of a second is
  // least like what would come without it. Nothing, where the two are the same throughout.
  static tells(of: readonly (readonly Receipt[])[], without: readonly (readonly Receipt[])[]): number | undefined {
    const apart = of.map((receipts, n) => this.apart(receipts, without[n] ?? [])), long = HallClock.ticks / 5;
    const near = apart.map((_, n) => apart.slice(n, n + long).reduce((all, one) => all + one, 0));
    const most = near.reduce((a, b) => Math.max(a, b), 0);
    if (most > 0) { return Math.min(of.length - 1, near.indexOf(most) + long / 2); }
    // As much comes of it, but not the same: a little after it begins to be otherwise.
    const first = of.findIndex((receipts, n) => JSON.stringify(receipts) !== JSON.stringify(without[n]));
    return first < 0 ? undefined : Math.min(of.length - 1, first + HallClock.ticks / 2);
  }
  // How many more there are of each kind of thing in the one than in the other, either way.
  private static apart(...both: [readonly Receipt[], readonly Receipt[]]): number {
    const [a, b] = both.map(all => all.map(r => r.kind === 'rules' ? r.event.type : r.kind));
    return [...new Set([...a!, ...b!])].reduce((all, kind) =>
      all + Math.abs(a!.filter(k => k === kind).length - b!.filter(k => k === kind).length), 0);
  }
  // A subject without the last thing that was chosen of it.
  private static less({ slot, spell, beside, arms, grafts, twice, signs }: Subject, was?: string): Subject {
    if (beside || grafts.length || twice) { return { slot, spell, signs, grafts: grafts.slice(0, -1) }; }
    return { slot, signs: was, grafts: [], arms: arms?.slice(1) };
  }
  // What there is once a limit is gone.
  private static mastered(mastery: MasteryName): Subject {
    return mastery === 'second' ? { slot: 'area', spell: 'fireball', beside: 'burning_hands', grafts: [] }
      : mastery === 'third' ? { slot: 'primary', spell: 'magic_missile', grafts: ['fork', 'chain', 'linger'] }
        : { slot: 'signature', grafts: [], twice: true };
  }
  // How many ticks there are of it.
  get lasts(): number { return (this.scene.lasts ?? 3.6) * HallClock.ticks; }
  get across(): number { return this.scene.across ?? 9; }
  get foes(): readonly Body[] { return this.fight.foes; }
  get corpses(): readonly Body[] { return this.fight.corpses; }
  get at(): Place { return this.fight.player.at; }
  get standing(): Standing {
    const { fight: { tick, slots: { balls, panes, likenesses }, player: { fighter, pace } } } = this;
    return { tick, hp: fighter.hp, of: fighter.maxHp, level: 1, got: 0, needs: 1, pace, ready: 0, bleeds: false,
      balls, panes, likenesses };
  }
  // The next tick of it.
  on(): readonly Receipt[] {
    const { scene: { goes, signs }, fight, fight: { player: { fighter } } } = this;
    const { start: [x, y] } = this, gone = ++this.tick / HallClock.ticks;
    const again = this.twice && signs !== undefined && Math.abs(gone - signs - 1) < 0.01;
    const hand: Hand = gone === signs || again ? { signs: [x + 3, y] } : {};
    fighter.hp = fighter.maxHp;
    return fight.on([x + gone * goes, y], hand);
  }
}
