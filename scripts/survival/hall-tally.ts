import { HallClock } from '../../src/survival/hall-clock';
import type { HallFight } from '../../src/survival/hall-fight';
import { HallNames } from '../../src/survival/hall-names';
import { HallSpace } from '../../src/survival/hall-space';
import type { Place, Receipt, SpellId } from '../../src/survival/hall-types';
import { HallWeb } from '../../src/survival/hall-web';

// stopped: of what a ward is for. nothing: it met them, and no one could tell.
const ends = ['harmed', 'fell', 'burning', 'held', 'cold', 'thrown', 'stopped', 'nothing'] as const;
export type End = typeof ends[number];
// One casting: where it lies, and how far about, if it does; and whether it has met anybody.
interface Casting { at?: Place; far: number; met: boolean }
// One whom it met: since when, and what has come of it.
interface Met { who: string; from: number; ends: Set<End> }

// What came of each casting of one spell, as anybody could tell who watched the hall (HallWorth): who was met by it,
// and what had become of them some seconds later. Of a ward, a casting is a blow, a stone or a spell that comes at
// whoever has it, and is met if it is stopped.
export class HallTally {
  static readonly ends: readonly End[] = ends;
  // For how many seconds after they were met what becomes of them is laid to it.
  private static readonly after = 3;
  private static readonly wards: Readonly<Partial<Record<SpellId, 'blow' | 'shot' | 'spell'>>> = {
    force_shield: 'blow', protection_from_arrows: 'shot', invulnerability: 'spell' };
  private castings: Casting[] = [];
  private cast = 0;
  private met = 0;
  private open: Met[] = [];
  private whom = 0;
  private readonly sum: Record<string, number> = {};
  // The bolts that are on their way, and the balls that have been seen to roll.
  private bolts = new Map<number, Casting>();
  private balls = new Set<number>();
  // What is in the air toward whoever plays, and of which kind.
  private shots = new Map<number, 'shot' | 'spell'>();
  constructor(private readonly spell: SpellId) {}
  // Another run begins.
  begins(): void {
    for (const one of this.open) { this.ends(one); }
    [this.castings, this.open, this.bolts, this.balls, this.shots] = [[], [], new Map(), new Set(), new Map()];
  }
  private begun(at?: Place, far = 0): Casting {
    const one = { ...at && { at }, far, met: false };
    this.cast++;
    this.castings.push(one);
    return one;
  }
  on(fight: HallFight, all: readonly Receipt[]): void {
    const { tick, slots: { balls } } = fight;
    for (const { id } of balls) { if (!this.balls.has(id)) { this.balls.add(id); this.begun(); } }
    for (const r of all) { if (HallTally.wards[this.spell]) { this.wards(r); } else { this.goes(r, fight); } }
    for (const one of this.open) { this.stands(one, fight); }
    const over = this.open.filter(o => tick - o.from >= HallTally.after * HallClock.ticks);
    for (const one of over) { this.ends(one); }
    this.open = this.open.filter(o => !over.includes(o));
  }
  // What goes off, and whom it comes to.
  private goes(r: Receipt, fight: HallFight): void {
    const { spell } = this;
    if (r.kind === 'casts' && r.ability === spell) { this.begun(r.at, r.line ? 0 : r.far); }
    if (r.kind === 'fans' && spell === 'burning_hands') { this.begun(); }
    if (r.kind === 'hurls' && spell === 'fireball') { this.begun(); }
    if (r.kind === 'spins' && spell === 'web') { this.begun(r.at, r.far); }
    if (r.kind === 'looses' && r.ability === spell) { this.bolts.set(r.bolt, this.begun()); }
    if (r.kind === 'lands' && this.bolts.has(r.bolt)) { this.meets(r.on, fight, this.bolts.get(r.bolt)); }
    if (r.kind === 'touches' && r.ability === spell) { this.meets(r.who, fight); }
    // A note tells on nobody by itself: it breaks whoever is frozen, and throws the others.
    if (spell === 'shatter' && (r.kind === 'flies' || r.kind === 'splits')) { this.meets(r.who, fight); }
    // Who is only crossed by a line is chilled by it and no more.
    if (r.kind === 'chills' && r.deep) { this.meets(r.who, fight); this.comes(r.who, 'cold'); }
    if (r.kind === 'harms' && r.who !== HallNames.you) {
      if (r.with === spell) { this.comes(r.who, 'harmed'); }
      if (r.kills) { this.comes(r.who, 'fell'); }
    }
    if (r.kind === 'falls') { this.comes(r.who, 'fell'); }
    if (r.kind === 'catches') { this.comes(r.who, 'burning'); }
    if (r.kind === 'flies') { this.comes(r.who, 'thrown'); }
  }
  private comes(who: string, end: End): void {
    for (const one of this.open) { if (one.who === who) { one.ends.add(end); } }
  }
  // Somebody is met by a casting: of those that lie there by the one that they are in, and else by the last there was.
  private meets(who: string, { tick, foes }: HallFight, by?: Casting): void {
    const foe = foes.find(f => f.fighter.id === who);
    const one = by ?? (foe && this.castings.findLast(c => c.at && c.far && HallSpace.far(c.at, foe.at) < c.far + 1))
      ?? this.castings.at(-1);
    if (!one) { return; }
    if (!one.met) { one.met = true; this.met++; }
    if (this.open.some(o => o.who === who)) { return; }
    this.whom++;
    this.open.push({ who, from: tick, ends: new Set() });
  }
  // What can be seen of one and is told by nobody.
  private stands({ who, ends }: Met, { foes }: HallFight): void {
    const foe = foes.find(f => f.fighter.id === who);
    if (!foe) { return; }
    if (HallWeb.has(foe) || foe.fighter.statuses.some(s => s.id === 'slipped')) { ends.add('held'); }
    if (foe.flung) { ends.add('thrown'); }
  }
  private ends({ ends }: Met): void {
    for (const end of ends.size ? ends : ['nothing' as const]) { this.sum[end] = (this.sum[end] ?? 0) + 1; }
  }
  // What comes at whoever plays, and whether their ward stops it.
  private wards(r: Receipt): void {
    const of = HallTally.wards[this.spell];
    if (r.kind === 'throws') { this.shots.set(r.stone, r.ability ? 'spell' : 'shot'); }
    if (of === 'blow' && r.kind === 'turned') { this.stops(true); }
    if (of === 'blow' && r.kind === 'harms' && r.who === HallNames.you && r.with === 'melee') { this.stops(false); }
    if (r.kind !== 'hangs' && r.kind !== 'dies' && (r.kind !== 'breaks' || r.in === 'wall')) { return; }
    if (this.shots.get(r.stone) === of && (r.kind !== 'breaks' || r.in === 'body')) { this.stops(r.kind !== 'breaks'); }
  }
  private stops(stopped: boolean): void {
    this.cast++;
    if (!stopped) { return; }
    this.met++;
    this.whom++;
    this.sum.stopped = (this.sum.stopped ?? 0) + 1;
  }
  sums(): { cast: number; met: number; whom: number; ends: Readonly<Record<string, number>> } {
    this.begins();
    return { cast: this.cast, met: this.met, whom: this.whom, ends: this.sum };
  }
}
