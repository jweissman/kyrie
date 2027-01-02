import { Charms, type Charmed, type SlotName } from '../rules/charms';
import { HallArrows } from './hall-arrows';
import { HallArrow } from './hall-arrow';
import { HallBlast } from './hall-blast';
import { HallDecoys } from './hall-decoys';
import { HallDouble } from './hall-double';
import { HallEmbers } from './hall-embers';
import { HallFireball } from './hall-fireball';
import { HallFlames } from './hall-flames';
import { HallGlobe } from './hall-globe';
import { HallGrounds } from './hall-grounds';
import { HallImages } from './hall-images';
import { HallLessons } from './hall-lessons';
import { HallLine } from './hall-line';
import { HallMissiles } from './hall-missiles';
import { HallOrbs } from './hall-orbs';
import { HallOutburst } from './hall-outburst';
import { HallPlaces } from './hall-places';
import { HallRays } from './hall-rays';
import { HallShatter } from './hall-shatter';
import { HallSkins } from './hall-skins';
import { HallSphere } from './hall-sphere';
import type { Around, Passing, Stands, Target } from './hall-standing';
import { HallStroke } from './hall-stroke';
import { HallThorns } from './hall-thorns';
import type { Body, Likeness, Place, Rolling, Signed, SpellId, VesselId } from './hall-types';
import { HallVessel, type Stock } from './hall-vessel';
import { HallWard } from './hall-ward';
import { HallWeb } from './hall-web';

// What stands in the slots of whoever plays besides the missile (OR-14260, DR-727), as their Creature has them: spells
// of the books, each of which goes off by itself as its family does and as what is grafted on it has it; and in a slot
// that has no spell, a charm alone, which works on whoever plays.
export class HallSlots {
  readonly standing = new Map<string, Stands>();
  private readonly double = new HallDouble();
  private static readonly often = 0.4;
  private held: Charmed = {};
  // What each that stands there was made with, so that it is made again when that has changed.
  private readonly made = new Map<string, string>();
  private readonly stocks = new Map<string, Stock>();
  constructor(private readonly around: Around) {}
  // The spells and the tools that stand there now: each that is new begins, and each that is gone is over.
  // where: in which place each stands, where that is not the one it was made for.
  holds(spells: readonly (string | undefined)[], charmed: Charmed = {},
    where: Readonly<Record<string, SlotName>> = {}): void {
    const { slots = {}, grafts = {} } = this.held = charmed;
    const wanted = new Map<string, string>();
    for (const id of spells) {
      if (id && (HallLessons.is(id) || where[id])) { wanted.set(id, [where[id] ?? '', ...grafts[id] ?? []].join()); }
    }
    for (const slot of ['area', 'aura', 'reaction'] as const) {
      if (slots[slot]) { wanted.set(`${slot}:${slots[slot]}`, ''); }
    }
    for (const [id, one] of this.standing) {
      if (wanted.get(id) !== this.made.get(id)) { this.standing.delete(id); one.ends?.(); }
    }
    for (const [id, how] of wanted) {
      // The first spell goes off by itself as one goes (HallShots).
      const here = this.standing.has(id) || (id === HallLessons.own && where[id] === 'primary');
      const one = here ? undefined : HallLessons.has(id) ? this.spell(id, where[id])
        : where[id] ? this.tool(id, where[id]) : this.alone(id);
      this.made.set(id, how);
      if (!one) { continue; }
      if (where[id] && HallPlaces.goes(id, where[id]) === 'answers') { one.answering = true; }
      if (where[id] === 'primary') { one.pace = HallSlots.often; }
      this.standing.set(id, one);
    }
  }
  private spell(id: SpellId, slot?: SlotName): Stands {
    const { around } = this, family = HallLessons.family(id), cast = Charms.cast(family, this.held.grafts?.[id]);
    const goes = slot ? HallPlaces.goes(id, slot) : 'itself';
    if (goes === 'thorns') { return new HallThorns(id, around, cast); }
    if (goes === 'outburst') { return new HallOutburst(id, around, cast); }
    if (HallRays.is(id)) { return new HallRays(id, around, cast); }
    if (HallBlast.is(id)) { return new HallBlast(id, around, cast); }
    if (HallGrounds.is(id)) { return new HallGrounds(id, around, cast, goes === 'trails'); }
    if (id === 'shatter') { return new HallShatter(id, around, cast); }
    switch (family) {
      case 'ray': return new HallStroke(id, around, cast);
      case 'missile': return id !== HallLessons.own ? new HallArrow(id, around, cast)
        : goes === 'orbits' ? new HallOrbs(around, cast) : new HallMissiles(around, cast);
      case 'cone': return new HallFlames(id, around, cast);
      case 'servant': return new HallSphere(id, around, cast, goes === 'rolls');
      case 'field': return new HallWeb(around, cast, goes === 'trails');
      case 'ward': return id === 'invulnerability' ? new HallGlobe(id, around, cast)
        : id === 'protection_from_arrows' ? new HallArrows(id, around, cast) : new HallWard(id, around, cast);
      case 'ball': return slot === 'primary' ? new HallEmbers(id, around, cast) : new HallFireball(id, around, cast);
      default: return new HallWard(id, around, cast);
    }
  }
  private tool(id: string, slot: SlotName): Stands | undefined {
    const { around, stocks } = this, goes = HallPlaces.goes(id, slot), kind = HallPlaces.kind(id);
    if (kind !== 'vessel') { return kind === 'line' ? new HallLine(id, around, goes) : undefined; }
    // In another place there is no more of it than there was; and of one that was used up, all there is in the next.
    const stock = stocks.get(id)?.left ? stocks.get(id)! : { left: HallVessel.most };
    stocks.set(id, stock);
    return new HallVessel(id as VesselId, around, goes, stock);
  }
  // How much there is yet in each vessel that was ever in a place, and is not used up; and so much in each again,
  // before it stands anywhere.
  get left(): Record<string, number> {
    return Object.fromEntries([...this.stocks].flatMap(([id, { left }]) => left ? [[id, left]] : []));
  }
  fills(left: Readonly<Record<string, number>> = {}): void {
    for (const [id, much] of Object.entries(left)) { this.stocks.set(id, { left: much }); }
  }
  // A charm alone in a slot, where there is a way for it in the hall yet.
  private alone(id: string): Stands | undefined {
    const { around } = this;
    return id === 'area:fork' ? new HallDecoys(around) : id === 'aura:fork' ? new HallImages(around) : undefined;
  }
  private of<T extends Stands>(kind: abstract new (...of: never[]) => T): T | undefined {
    for (const one of this.standing.values()) { if (one instanceof kind) { return one; } }
    return undefined;
  }
  // The spell that is always about whoever plays, for whoever strikes them.
  get about(): string | undefined { return this.of(HallThorns)?.ability; }
  has(slot: SlotName, charm: string): boolean { return this.held.slots?.[slot] === charm; }
  burns(at: Place, far: number): void { for (const one of this.standing.values()) { one.burns?.(at, far); } }
  on(tick: number): void {
    this.double.on(tick);
    for (const one of this.standing.values()) { one.on(tick); }
    this.feeds(tick);
  }
  // Images about one, and likenesses that run out from one, are good for each other (DR-733): an image that is struck
  // steps out as a likeness, which casts as whoever plays does; and one that nobody has caught comes home as an image.
  private get feed(): [HallImages, HallDecoys] | undefined {
    const images = this.of(HallImages), decoys = this.of(HallDecoys);
    return images && decoys ? [images, decoys] : undefined;
  }
  private feeds(tick: number): void {
    const [images, decoys] = this.feed ?? [];
    if (!images || !decoys) { return; }
    for (const at of decoys.homes()) {
      images.joins(tick);
      this.around.say({ kind: 'joins', who: images.ability, at });
    }
  }
  // All whom a foe might take for whoever plays, and which these are of all there have been (HallBeliefs).
  targets(): { all: readonly Target[]; stood: string } {
    const images = this.of(HallImages), decoys = this.of(HallDecoys);
    return { all: [...images?.targets ?? [], ...decoys?.targets ?? []],
      stood: images?.many ? `image/${images.stood}` : `likeness/${decoys?.stood}` };
  }
  // One of them has been struck, and bursts.
  struck(id: string, tick: number): void {
    const decoys = this.of(HallDecoys), of = this.of(HallImages)?.struck(id), at = of ?? decoys?.struck(id);
    if (!at) { return; }
    this.around.say({ kind: 'shivers', who: id, at, left: this.targets().all.length });
    if (of) { decoys?.steps(tick, of); }
  }
  // The signature has been let go, from a place.
  signed(at: Place, tick: number): void {
    if (this.has('signature', 'fork')) { this.double.signed(at, tick); }
  }
  // What stands in its place, which is the first spell of all until there is another.
  get signs(): Signed {
    const { slots, grafts, signs } = this.held, spell = signs && HallLessons.has(signs) ? signs : HallLessons.own;
    const on = grafts?.[spell] ?? [];
    const sphere = HallPlaces.goes(spell, 'signature') === 'sphere';
    // What is on a missile each of the many has for itself, and what is on a sphere is for the whole of it.
    return { spell, sphere, skins: HallSkins.of(spell, slots?.signature, sphere ? on : []),
      large: HallPlaces.large(spell) * (1 + on.filter(c => c === 'widen').length / 2) };
  }
  // Somebody strikes at whoever plays, whether it tells on them or not.
  blown(by: Body, tick: number): void { for (const one of this.standing.values()) { one.blown?.(by, tick); } }
  // Whether somebody is bound by anything there.
  binds(one: Body): boolean {
    for (const own of this.standing.values()) { if (own.binds?.(one)) { return true; } }
    return false;
  }
  // Whether a ward takes a blow that somebody strikes.
  turns(by: Body): boolean { return !!this.of(HallWard)?.turns(by) || !!this.of(HallOrbs)?.takes(by); }
  // Where a spell of somebody's dies on its way, if there is a globe to stop it.
  stops(spell: Passing): Place | undefined { return this.of(HallGlobe)?.stops(spell); }
  // Where what is shot stops in the air, if there is a ward that stops it.
  // by: whose it is, if it can go back to them.
  hangs(from: Place, to: Place, by?: Body): Place | undefined { return this.of(HallArrows)?.hangs(from, to, by); }
  // Whoever casts besides whoever plays, and all who look like them.
  get doubles(): readonly Likeness[] { return this.double.all; }
  // And those who cast a missile at a time and nothing else.
  get lesser(): readonly Place[] { return this.feed ? this.targets().all.map(l => l.at) : []; }
  get likenesses(): readonly Likeness[] {
    return [...this.double.all.map(({ id, as, at }) => ({ id, as, at })), ...this.of(HallImages)?.shown ?? [],
      ...this.of(HallDecoys)?.shown ?? []];
  }
  get orbs(): readonly number[] { return this.of(HallOrbs)?.shown ?? []; }
  get panes(): readonly number[] { return this.of(HallWard)?.shown ?? []; }
  get balls(): readonly Rolling[] {
    return (this.of(HallSphere)?.all ?? []).map(({ id, at, round }) => ({ id, at, round }));
  }
  get webs(): readonly Place[] { return this.of(HallWeb)?.all.map(w => w.at) ?? []; }
}
