import { Charms, type CharmName, type SlotName } from '../rules/charms';
import type { MasteryName } from '../rules/masteries';
import { HallArts } from './hall-arts';
import { HallCast } from './hall-cast';
import { HallClock } from './hall-clock';
import { HallFight } from './hall-fight';
import { HallFraming } from './hall-framing';
import { HallLessons } from './hall-lessons';
import { HallOffers } from './hall-offers';
import { HallPlaces, type Goes } from './hall-places';
import { HallSelf } from './hall-self';
import { HallSignature } from './hall-signature';
import type { ArmId, Body, FoeKind, Ground, Hand, Offered, Place, Receipt, SpellId, Standing } from './hall-types';

// What a film is of: a spell with what is grafted on it, and another beside it, or a charm alone in a slot, or an art
// of arms, learned once or again. twice: the signature is let go again.
// signs: the spell in the signature's place. tool: a thing that stands in a place, as one that is found does.
interface Subject { slot: SlotName; spell?: SpellId | undefined; beside?: SpellId; grafts: CharmName[];
  arms?: readonly ArmId[] | undefined; alone?: CharmName; twice?: true;
  signs?: string | undefined; tool?: string }
// One thing that is seen in a tick.
type Seen = Readonly<{ kind: string }>;
// As whoever plays is, whom it is for: where they stand, with nothing near; their level, what is grafted on each of
// their spells, and the spell in the signature's place; and into which place one would go that they learned now.
// way: the charm of the signature's place itself. without: the same film without what it is of, which is what it is
// measured against.
export interface Filming { level: number; start: Place; grafts?: Record<string, CharmName[]>;
  signs?: string | undefined; way?: CharmName; at?: SlotName; without?: boolean }
// How whoever plays goes, in squares a second, across; where the foes stand, from them, and how much of their pace they
// go at; when the signature is let go, in seconds; how many squares at the most are
// seen across it; how long it lasts; and what they are, if they are not rats. lit: after how long what is beside it is
// there as well, in seconds, where that is for what the other leaves.
interface Scene { goes: number; foes: readonly Place[]; kind?: FoeKind; slow?: number; signs?: number; across?: number;
  lasts?: number; lit?: number }

// A few seconds of a fight with one thing that can be chosen and nothing else (DR-725), by the same rules as the run it
// is chosen in, so that what it does is seen before it is taken. Whoever plays has all they have there, but is not
// hurt.
export class HallFilm {
  // How tall the picture of one is, to its width.
  private static readonly tall = 5 / 8;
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
  private static readonly crowds: readonly Place[] = [[5, -1.6], [5.8, -2.2], [5.9, -1], [6.7, -1.7], [-5, 1.5],
    [-5.7, 0.8], [-5.9, 2.1], [-6.7, 1.4]];
  // And so far off from one another that not the widest ball is over both.
  private static readonly asunder: readonly Place[] = [[7.5, -2.6], [8.3, -3.2], [8.4, -2], [9.2, -2.7], [-7.5, 2.4],
    [-8.2, 1.7], [-8.4, 3], [-9.2, 2.3]];
  // Two crowds of five, one to either side, and no further off than most spells go.
  private static readonly pairs: readonly Place[] = [1, -1].flatMap(way => [[5, 0], [5.6, -0.9], [5.7, 0.9],
    [6.5, -0.4], [6.6, 0.6]].map(([x, y]): Place => [x! * way, y!]));
  // Four of them, one in each corner.
  private static readonly fours: readonly Place[] = [[5.6, 3], [5.6, -3], [-5.6, 3], [-5.6, -3]].flatMap(([x, y]) =>
    [[0, 0], [0.9, 0.3], [0.3, 0.9], [-0.6, 0.6], [0.6, -0.6]].map(([a, b]): Place => [x! + a!, y! + b!]));
  // Many of them on one side, near enough one another for whatever goes on from one of them to the next.
  private static readonly file: readonly Place[] = [[4.2, 0], [4.9, -1], [5, 1], [5.5, 0.2], [5.9, -1.9], [5.9, 1.9],
    [6.3, -0.7], [6.4, 1], [6.9, 0.1], [7.3, -1.6], [7.4, 1.8], [7.8, -0.5], [8, 0.8], [8.6, 0]];
  // A few of them close together, and not far off.
  private static readonly close: readonly Place[] = [[3.9, 0], [4.3, -1.1], [4.4, 1.1], [5, -0.3], [5.2, 0.8],
    [5.5, -1.2], [6, 0.2]];
  // And so that some of them are left, for the others to be thrown into.
  private static readonly parted: readonly Place[] = [[3, 1.5], [3.4, 0.7], [3.8, 1.9], [4.1, 1.2], [2.9, 2.2],
    [6.3, -1.4], [6.9, -0.8], [6.9, -2], [7.5, -1.4]];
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
    missile: { goes: 0, foes: this.file, slow: 0.4, across: 14, lasts: 2.4 },
    servant: { goes: 2.6, foes: [...this.ahead, [11, -0.4], [11.6, 0.9]], slow: 0.5, lasts: 2.6 }, 
    field: { goes: 1.2, foes: this.behind, across: 17, lasts: 3.4 },
    ball: { goes: 0, foes: this.crowds, slow: 0.3, across: 21 },
    // A small one after another is seen on many who are near one another.
    'lightning_bolt often': { goes: 0, foes: [...this.file, ...this.round(3)], slow: 0.3, across: 15, lasts: 3.2 },
    'ball often': { goes: 0, foes: this.file, slow: 0.3, across: 15, lasts: 3.2 },
    reaction: { goes: 0, foes: this.sides, lasts: 2.6 }, ward: { goes: 0, foes: this.near, lasts: 2.5 },
    area: { goes: 0, foes: this.sides, across: 16, lasts: 2.8 }, cone: { goes: 0, foes: this.sides, lasts: 2.6 },
    invulnerability: { goes: 0, foes: [[4.4, -1.3], [4.8, 1.2], [-4.5, 0.3]], kind: 'adept', across: 13, lasts: 3.6 },
    protection_from_arrows: { goes: 0, foes: [[4.6, -1.2], [5, 1], [-4.8, 0.5], [-4.4, -1.3]], kind: 'archer',
      across: 13, lasts: 3.4 },
    ray: { goes: 0, foes: HallFilm.ahead, slow: 0.5, across: 13, lasts: 3 },
    grease: { goes: 0, foes: HallFilm.ahead, across: 13, lasts: 3.4 },
    shatter: { goes: 0, foes: HallFilm.ahead, slow: 0.3, across: 13 },
    'shatter more': { goes: 0, foes: HallFilm.fours, slow: 0.2, across: 17 },
    cone_of_cold: { goes: 0, foes: HallFilm.pairs, slow: 0.5, across: 17 },
    answers: { goes: 0, foes: [...this.near, [-3.4, 0.4], [-3.8, -0.6], [6.4, 0.4]], across: 13, lasts: 3 },
    'answers chain': { goes: 0, foes: [[1, 0.3], ...this.ahead, ...this.round(9), ...this.round(11)], slow: 0.2,
      across: 17, lasts: 9 },
    // A ward takes as much as it throws back only from many; and a web is seen for as long as it has to burn.
    'force_shield echo': { goes: 0, foes: [...this.round(1.6), ...this.round(2.4), ...this.round(3.2)], kind: 'goblin',
      across: 11, lasts: 5 },
    'invulnerability echo': { goes: 0, foes: [[4.4, -1.3], [4.8, 1.2], [-4.5, 0.3], [-4.9, -1.2]], kind: 'adept',
      across: 13, lasts: 5.4 },
    'protection_from_arrows echo': { goes: 0, foes: [[4.6, -1.2], [5, 1], [-4.8, 0.5], [-4.4, -1.3]], kind: 'archer',
      across: 13, lasts: 4.4 },
    'web echo': { goes: 0.5, foes: this.behind, slow: 0.6, across: 17, lasts: 5 },
    'web return': { goes: 0.3, foes: [...this.behind, [-4.6, 3.2], [-8.8, 3.6], [-9.6, -2.4], [-5.6, -3.4]], slow: 0.3, across: 16,
      lasts: 2.6 },
    'answers echo': { goes: 0, foes: [...this.near, [-3.4, 0.4], [-3.8, -0.6], [6.4, 0.4]], across: 13, lasts: 5 },
    'trails echo': { goes: 1.2, foes: [...this.near, ...this.sides, [-3.4, 0.4]], across: 15, lasts: 5 },
    trails: { goes: 2.2, foes: [...this.near, ...this.sides, [-3.4, 0.4]], across: 15, lasts: 3.6 },
    thorns: { goes: 0, foes: [...this.near, [-3.4, 0.4], [-3.8, -0.6]], lasts: 2.6 },
    'thorns more': { goes: 0, foes: [...this.round(2.4), ...this.round(5)], lasts: 3.2 },
    // With two charms it comes to most of those who are near already.
    'thorns third': { goes: 0, foes: [...this.round(2.4), ...this.round(3.6), ...this.round(4.8), ...this.round(6)], lasts: 3.2 },
    // What goes on from where it burst is seen where there is another crowd not far from there.
    'ball fork': { goes: 0, foes: this.asunder, slow: 0.3, across: 21 },
    'ball chain': { goes: 0, foes: [...this.asunder, [6.4, 4.2], [7.2, 4.9], [6.1, 5.3], [7, 3.9]], slow: 0.2, across: 21 },
    'outburst chain': { goes: 0, foes: [...this.near, [-3.4, 0.4], ...this.sidesAt(8), ...this.sidesAt(10)],
      slow: 0.9, across: 17, lasts: 3 },
    'flaming_sphere chain': { goes: 1.2, foes: [...this.ahead, ...this.round(9), ...this.round(11)],
      slow: 0.2, across: 17, lasts: 7 },
    // Two that have parted burst later than one.
    'flaming_sphere third': { goes: 1.2, foes: [...this.ahead, ...this.round(9), ...this.round(11)],
      slow: 0.2, across: 17, lasts: 8.6 },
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
    // A rope is seen about somebody who is large enough, and who is not brought down by the first throw.
    // They gather as somebody comes, and fly once there are three.
    orbits: { goes: 0, foes: [[9, 0.3], [9.6, -0.5], [10, 0.9], [-9.4, 0.5]], slow: 0.15, across: 15, lasts: 7 },
    volley: { goes: 0, foes: [...this.near, [-3.4, 0.4], [-3.8, -0.6], [0.3, 3.6]], slow: 0.3, across: 11, lasts: 3 },
    heaves: { goes: 0, foes: this.file, kind: 'goblin', slow: 0.7, across: 11, lasts: 3 },
    lassoes: { goes: 0, foes: this.parted, kind: 'goblin', slow: 0.25, across: 11, lasts: 1.4 },
    binds: { goes: 0, foes: [[1.9, 0.5], [-2.3, 0.7]], kind: 'goblin', across: 6.5, lasts: 2.8 },
    flings: { goes: 0, foes: this.close, slow: 0.3, across: 11, lasts: 3.4, lit: 1.3 },
    pools: { goes: 0, foes: this.close, slow: 0.3, across: 11, lasts: 3.6, lit: 1.6 },
    breaks: { goes: 0, foes: [...this.near, [-3.4, 0.4], [-3.8, -0.6]], across: 11, lasts: 3.8, lit: 2 },
    signature: { goes: 2.4, foes: [...this.ahead, ...this.crowds, ...this.late], slow: 0.5, signs: 0.3, across: 11 },
  };
  private readonly fight: HallFight;
  private readonly scene: Scene;
  private tick = 0;
  private readonly twice: boolean;
  // Whether it is a film of the first spell of all, without that.
  private readonly bare: boolean;
  // All that they have comes to stand in its place.
  private readonly holds: () => void;
  // has: what whoever plays has in it, where that is not all it is a film of.
  constructor(private readonly start: Place, level: number, private readonly of: Subject, has: Subject = of) {
    const { spell, slot, grafts, arms: [arm] = [] } = of, calling = arm ? 'warrior' : 'mage';
    const you = HallCast.you(start, calling), self = new HallSelf(you, calling);
    const first = HallCast.spells(), missile = (spell === 'magic_missile' && slot !== 'aura') || (!spell && slot === 'signature');
    this.twice = !!has.twice;
    this.bare = spell === HallLessons.own && !has.spell;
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
      slots: missile && !this.bare ? [{ ...first.slot, many, cast }] : [], armed: !!arm });
    this.fight.arms?.holds(has.arms ?? []);
    this.fight.level = level;
    const stands = slot === 'signature' ? undefined : has.tool ?? has.spell;
    const { slots } = this.fight;
    this.holds = slots.holds.bind(slots, [stands, has.beside], {
      ...spell && { grafts: { [spell]: has.grafts } },
      ...has.signs && { signs: has.signs }, ...has.alone && { slots: { [slot]: has.alone } } },
    stands ? { [stands]: slot } : {});
    if (!scene.lit) { this.holds(); return; }
    this.fight.slots.holds([stands], {}, stands ? { [stands]: slot } : {});
  }
  // The scene for one of them: by what it is, and more of it; or how it goes off in its place; or its family.
  private static shown({ spell, tool, slot, grafts, arms: [arm, again] = [] }: Subject): Scene {
    if (tool) { return this.scenes[HallPlaces.goes(tool, slot)]!; }
    if (slot === 'signature') { return this.scenes.signature!; }
    const { scenes } = this, name = spell ?? arm ?? slot;
    // A ward is seen as it ever is, by whoever it is for.
    const goes = spell && !(slot === 'reaction' && HallLessons.family(spell) === 'ward') && HallPlaces.goes(spell, slot);
    const family = spell && HallLessons.family(spell), often = scenes[`${spell} ${goes}`] ?? scenes[`${family} ${goes}`];
    if (often) { return often; }
    const kind = goes && scenes[goes] ? [goes] : [name, family], on = `${grafts.at(-1)}`;
    const more = (grafts.length || again) && kind.map(k => (grafts.length > 2 ? scenes[`${k} third`] : undefined)
      ?? scenes[`${k} ${on}`] ?? scenes[`${k} more`]).find(Boolean);
    return more || (goes && scenes[goes]) || scenes[name] || (family && scenes[family])
      || { goes: 0, foes: this.sides };
  }
  // One of the things that are offered, as a film of itself.
  static of(offers: Offered, how: Filming, n: number): HallFilm | undefined {
    const one = this.subjects(offers, how)[n], own = one?.slot === 'signature' ? one.spell : undefined;
    const subject = one && { ...one, signs: own ?? how.signs };
    return subject && new HallFilm(how.start, how.level, subject,
      how.without ? this.less(subject, how.signs) : subject);
  }
  // A spell or a tool that one has, in one of its places.
  static thing(of: string, slot: SlotName, how: Filming): HallFilm {
    return HallLessons.has(of) ? this.spell(of, slot, how) : this.tool(of, slot, how);
  }
  // With all that is grafted on it. The first spell is let go by the hand where no other is.
  private static spell(spell: SpellId, slot: SlotName, { start, level, grafts = {}, way, without }: Filming): HallFilm {
    const signs = slot === 'signature', of: Subject = { slot, spell, grafts: grafts[spell] ?? [],
      ...signs && spell !== HallLessons.own && { signs: spell }, ...signs && way && { alone: way } };
    return new HallFilm(start, level, of, without ? { slot, grafts: [] } : of);
  }
  // A tool, in one of its places; and one that is for a fire, with a fire beside it: a small one, which
  // does not hide what it is there to light.
  private static tool(tool: string, slot: SlotName, { start, level, without }: Filming): HallFilm {
    const { [HallPlaces.goes(tool, slot)]: beside } = this.fires;
    const of: Subject = { slot, tool, grafts: [], ...beside && { beside } };
    return new HallFilm(start, level, of, without ? { ...of, tool: '' } : of);
  }
  private static readonly fires: Partial<Record<Goes, SpellId>> = { flings: 'burning_hands',
    pools: 'burning_hands', breaks: 'burning_hands' };
  private static subjects({ spells, charm, slots = [], masteries, again = [] }: Offered,
    { grafts = {}, at }: Filming): Subject[] {
    return masteries ? masteries.map(m => this.mastered(m))
      : [...charm ? slots.map(({ slot, spell, charm: own = charm }): Subject => spell
        ? { slot, spell, grafts: [...grafts[spell] ?? [], own] } : { slot, grafts: [], alone: own }) : [],
      ...spells.map((one): Subject => HallArts.is(one)
        ? { slot: 'area', arms: again.includes(one) ? [one, one] : [one], grafts: [] }
        : { slot: at ?? HallLessons.slot(one), spell: one, grafts: [] })];
  }
  // How long all of those together are, in ticks.
  static long(offers: Offered, how: Filming): number {
    const all = this.subjects(offers, how);
    return HallOffers.heads(offers).reduce((sum, n) => sum + this.ticks(this.shown(all[n]!)), 0);
  }
  private static ticks({ lasts = 3.6 }: Scene): number { return lasts * HallClock.ticks; }
  // At which tick of one the most is seen of what it is a film of: where what comes of it in a fifth of a second is
  // least like what would come without it. Nothing, where the two are the same throughout.
  static tells(of: readonly (readonly Seen[])[], without: readonly (readonly Seen[])[]): number | undefined {
    const apart = of.map((receipts, n) => this.apart(receipts, without[n] ?? [])), long = HallClock.ticks / 5;
    const near = apart.map((_, n) => apart.slice(n, n + long).reduce((all, one) => all + one, 0));
    const most = near.reduce((a, b) => Math.max(a, b), 0);
    if (most > 0) { return Math.min(of.length - 1, near.indexOf(most) + long / 2); }
    // As much comes of it, but not the same: a little after it begins to be otherwise.
    const first = of.findIndex((receipts, n) => JSON.stringify(receipts) !== JSON.stringify(without[n]));
    return first < 0 ? undefined : Math.min(of.length - 1, first + HallClock.ticks / 2);
  }
  // How many more there are of each kind of thing in the one than in the other, either way.
  private static apart(a: readonly Seen[], b: readonly Seen[]): number {
    const many = new Map<string, number>();
    for (const { kind } of a) { many.set(kind, (many.get(kind) ?? 0) + 1); }
    for (const { kind } of b) { many.set(kind, (many.get(kind) ?? 0) - 1); }
    return [...many.values()].reduce((all, one) => all + Math.abs(one), 0);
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
  // All that can be seen in it at a tick, of which so much came: what happens somewhere, and not past the edge of the
  // picture; a blow that is turned; a web that burns; and the panes and the likenesses that stand there.
  seen(receipts: readonly Receipt[]): Seen[] {
    const { standing: { panes = [], likenesses = [] } } = this;
    return [...receipts.filter(r => r.kind === 'turned' || ('at' in r && this.within(r.at))
      || (r.kind === 'frays' && this.within(r.from))),
      ...panes.map(() => ({ kind: 'pane' })),
      ...likenesses.filter(l => this.within(l.at)).map(() => ({ kind: 'likeness' }))];
  }
  private within(at: unknown): boolean {
    const { at: [x, y], across } = this;
    return Array.isArray(at) && Math.abs(at[0] as number - x) < across / 2
      && Math.abs(at[1] as number - y) < across * HallFilm.tall / 2;
  }
  // How many ticks there are of it.
  get lasts(): number { return HallFilm.ticks(this.scene); }
  private get across(): number { return this.scene.across ?? 9; }
  // Whatever is told of it is framed by this, and whoever is nearest as it begins, so that somebody is there from the
  // first of it.
  get framing(): HallFraming {
    const framing = new HallFraming(this.across, HallFilm.tall), { at: [x, y], foes } = this;
    const [first] = foes.map(({ at }): Place => [at[0] - x, at[1] - y])
      .sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
    if (first) { framing.begins(first); }
    return framing;
  }
  get foes(): readonly Body[] { return this.fight.foes; }
  get corpses(): readonly Body[] { return this.fight.corpses; }
  get at(): Place { return this.fight.player.at; }
  get standing(): Standing {
    const { fight: { tick, slots: { balls, panes, orbs, likenesses }, player: { fighter, pace } } } = this;
    return { tick, hp: fighter.hp, of: fighter.maxHp, level: 1, got: 0, needs: 1, pace, ready: 0, bleeds: false,
      balls, panes, orbs, likenesses };
  }
  // The next tick of it.
  on(): readonly Receipt[] {
    const { scene: { goes, signs, lit }, fight, fight: { player: { fighter } } } = this;
    const { start: [x, y] } = this, gone = ++this.tick / HallClock.ticks;
    const again = this.twice && signs !== undefined && Math.abs(gone - signs - 1) < 0.01;
    const hand: Hand = !this.bare && (gone === signs || again) ? { signs: [x + 3, y] } : {};
    fighter.hp = fighter.maxHp;
    if (this.tick === (lit ?? 0) * HallClock.ticks) { this.holds(); }
    return fight.on([x + gone * goes, y], hand);
  }
}
