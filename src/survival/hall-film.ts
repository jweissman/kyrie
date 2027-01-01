import { Charms, type CharmName, type SlotName } from '../rules/charms';
import type { MasteryName } from '../rules/masteries';
import type { SignatureName } from '../rules/signatures';
import type { VirtueName } from '../rules/virtues';
import { HallCast } from './hall-cast';
import { HallClock } from './hall-clock';
import { HallFight } from './hall-fight';
import { HallLessons } from './hall-lessons';
import { HallSelf } from './hall-self';
import { HallVirtues } from './hall-virtues';
import type { Body, FoeKind, Ground, Hand, Offered, Place, Receipt, SpellId, Standing } from './hall-types';

// What a film is of: a spell with what is grafted on it, and another beside it, or a charm alone in a slot. twice: the
// signature is let go again. joined: which of the two makes what the other uses (HallJoins), and goes off first.
// virtue: one that is had, and is played to. lets: a signature in place of the first.
interface Subject { slot: SlotName; spell?: SpellId; beside?: SpellId; grafts: CharmName[]; alone?: CharmName;
  twice?: true; joined?: SpellId; virtue?: VirtueName; lets?: SignatureName }
// How whoever plays goes, in squares a second, across; where the foes stand, from them, and how much of their pace they
// go at; when the signature is let go, in seconds; how many squares are
// seen across it; how long it lasts; what they are, if they are not rats; and how many hit points each has, where that
// is not as its kind does.
interface Scene { goes: number; foes: readonly Place[]; kind?: FoeKind; slow?: number; signs?: number; across?: number;
  lasts?: number; hp?: number }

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
  private static readonly lets: Scene = { goes: 0, foes: [...this.ahead, [3.4, 0.6], [10.5, -0.4], [11.2, 0.9], 
    [12.6, 0.1], [7.5, 2.6],
    [7.8, -2.9]], slow: 0.35, signs: 0.3, across: 21, lasts: 2.6 };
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
    ice_storm: { goes: 0, foes: HallFilm.crowds, slow: 0.3, across: 21, lasts: 3.4 },
    signature: { goes: 2.4, foes: [...this.ahead, ...this.crowds], slow: 0.5, signs: 0.3, across: 12 },
    vast: this.lets, string: this.lets, stays: { ...this.lets, slow: 0.8, lasts: 5 },
    // A virtue is seen at what it rewards, until it is full and has been so for a moment.
    still: { goes: 0, foes: this.sides, slow: 0.5, lasts: 3.6 }, goes: { goes: 5, foes: this.behind, across: 12,
      lasts: 6.6 },
    near: { goes: 0, foes: [...this.near, ...this.sides, ...this.behind], across: 8, lasts: 4.6 },
    whole: { goes: 1, foes: this.crowds, slow: 0.25, across: 17, lasts: 5.4 },
  };
  // At which tick the second of two that are joined stands beside the first.
  private static readonly second = 1.4 * HallClock.ticks;
  // One thing with another of one's own, of which one makes what the other uses: they come thick, and there is time for
  // both.
  private static readonly joined: Scene = { goes: 0, foes: [[3.9, 0], [4.4, 1], [4.6, -0.8], [5.6, 0.5], [5.8, -0.4],
    [6.6, 1],
    [6.9, -1], [7.2, 0.1], [7.9, 0.7], [8.2, -0.6]], kind: 'zombie', slow: 0.5, hp: 36, across: 13, lasts: 5 };
  private readonly fight: HallFight;
  private readonly scene: Scene;
  private tick = 0;
  constructor(private readonly start: Place, level: number, private readonly of: Subject) {
    const { spell, slot, grafts } = of, you = HallCast.you(start), self = new HallSelf(you);
    const first = HallCast.spells(), missile = spell === 'magic_missile' || (!spell && slot === 'signature');
    for (let n = 1; n < level; n++) { self.rises(); }
    for (const one of [spell, of.beside]) { if (one && one !== 'magic_missile') { self.learns(one); } }
    const shows = of.virtue ? HallVirtues.all[of.virtue].does : of.lets ?? spell ?? slot;
    const scene = of.joined ? HallFilm.joined : HallFilm.scenes[shows]
      ?? HallFilm.scenes[spell ? HallLessons.family(spell) : slot] ?? { goes: 0, foes: HallFilm.sides };
    // What is done to a ward is seen where there are some on either side.
    this.scene = scene.foes === HallFilm.near && grafts.length ? { ...scene, foes: HallFilm.sides } : scene;
    const { foes: all, kind = 'rat', slow = 1, hp } = this.scene, foes = all.map(([x, y], n): Body => {
      const foe = HallCast.comes(kind, n, [start[0] + x, start[1] + y]);
      return { ...foe, pace: foe.pace * slow, ...hp && { fighter: { ...foe.fighter, hp, maxHp: hp } } };
    });
    const many = HallCast.missiles(level), cast = Charms.cast('missile', spell === 'magic_missile' ? grafts : []);
    this.fight = new HallFight('film', HallFilm.open, you, { foes, signature: { ...first.signature, times: many },
      slots: missile ? [{ ...first.slot, many, cast }] : [] });
    this.fight.level = level;
    this.fight.virtues.holds(of.virtue && [of.virtue]);
    this.holds(of.joined ? [of.joined] : spell ? [spell, of.beside] : []);
  }
  private holds(those: readonly (SpellId | undefined)[]): void {
    const { of: { spell, slot, grafts, alone }, fight: { slots } } = this;
    slots.holds(those, { ...spell && { grafts: { [spell]: grafts } }, ...alone && { slots: { [slot]: alone } } });
  }
  // One of the things that are offered, as a film of itself. start: a place in the hall with nothing near.
  static of({ spells, charm, slots = [], masteries, works, virtues, signatures }: Offered,
    { level, grafts = {}, start }: { level: number;
    grafts?: Record<string, CharmName[]>; start: Place },
    n: number): HallFilm | undefined {
    const subjects: Subject[] = virtues ? virtues.map(virtue => ({ slot: 'primary', spell: 'magic_missile', grafts: [], virtue }))
      : signatures ? signatures.map(lets => ({ slot: 'signature', grafts: [], lets }))
      : masteries ? masteries.map(m => this.mastered(m))
      : charm ? slots.map(({ slot, spell }) => spell
      ? { slot, spell, grafts: [...grafts[spell] ?? [], charm] } : { slot, grafts: [], alone: charm })
      : spells.map(spell => ({ slot: 'area', spell, grafts: [] }));
    const subject = subjects[n], work = works?.[n];
    return subject && new HallFilm(start, level, !work ? subject
      : { ...subject, beside: work.with, joined: work.makes ? subject.spell! : work.with });
  }
  // What there is once a limit is gone.
  private static mastered(mastery: MasteryName): Subject {
    return mastery === 'second' ? { slot: 'area', spell: 'fireball', beside: 'burning_hands', grafts: [] }
      : mastery === 'third' ? { slot: 'primary', spell: 'magic_missile', grafts: ['fork', 'fork', 'fork'] }
        : { slot: 'signature', grafts: [], twice: true };
  }
  // How many ticks there are of it.
  get lasts(): number { return (this.scene.lasts ?? 3.6) * HallClock.ticks; }
  get across(): number { return this.scene.across ?? 9; }
  get foes(): readonly Body[] { return this.fight.foes; }
  get corpses(): readonly Body[] { return this.fight.corpses; }
  get at(): Place { return this.fight.player.at; }
  get standing(): Standing {
    const { fight: { tick, slots: { balls, panes, likenesses, images }, player: { fighter, pace } } } = this;
    return { tick, hp: fighter.hp, of: fighter.maxHp, level: 1, got: 0, needs: 1, pace, ready: 0, bleeds: false,
      balls, panes, likenesses, images, leant: this.fight.virtues.leant };
  }
  private lets(to: Place): Hand { return this.of.lets ? { lets: { what: this.of.lets, to } } : { signs: to }; }
  // The next tick of it.
  on(): readonly Receipt[] {
    const { scene: { goes, signs }, fight, fight: { player: { fighter } } } = this;
    const { start: [x, y] } = this, gone = ++this.tick / HallClock.ticks;
    const again = this.of.twice && signs !== undefined && Math.abs(gone - signs - 1) < 0.01;
    const hand: Hand = gone === signs || again ? this.lets([x + 6.5, y]) : {};
    fighter.hp = fighter.maxHp;
    if (this.of.joined && this.tick === HallFilm.second) { this.holds([this.of.spell, this.of.beside]); }
    return fight.on([x + gone * goes, y], hand);
  }
}
