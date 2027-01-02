import { Content } from '../content';
import { HallBands } from './hall-bands';
import { HallClock } from './hall-clock';
import { HallLevels } from './hall-levels';
import { HallNames } from './hall-names';
import { HallSpace } from './hall-space';
import type { Body, FoeKind, Place, Receipt } from './hall-types';

// What whoever plays leans on, as the crowd sees it.
type Leans = 'fire' | 'guard' | 'many' | 'runs' | 'stands';
interface Answer { kind: FoeKind; about: boolean }

// Past the books' last level the crowd answers how whoever plays fights (DR-737): more and more come of the one kind
// that is hard for it. Whoever does one thing alone has soon nobody but those about them; whoever changes has them gone
// again, and others come.
export class HallAnswers {
  // Who is hard for each: bows, for whoever has a wall of fire about them; a club, which no pane bears; a pack of
  // wolves, for likenesses, which are soon struck away; whoever runs is cut off by wolves; and whoever stands is come
  // up to by gnolls.
  private static readonly hard: Readonly<Record<Leans, FoeKind>> = { fire: 'archer', guard: 'ogre', many: 'wolf',
    runs: 'wolf', stands: 'gnoll' };
  // How many seconds from one band to the next, from which share of all they do a thing is leant on, and for about how
  // many seconds what was done is thought of; how many are in a band at first, and for how many levels one more; and
  // the most of a kind there are at once.
  private static readonly every = 7 * HallClock.ticks;
  private static readonly lately = 1 - 1 / (20 * HallClock.ticks);
  private static readonly bands: Readonly<Partial<Record<FoeKind, { band: number; each: number; most: number }>>> = {
    archer: { band: 3, each: 3, most: 12 }, ogre: { band: 1, each: 5, most: HallBands.ogres },
    wolf: { band: 5, each: 1, most: 24 }, gnoll: { band: 3, each: 2, most: 16 } };
  private static fiery?: ReadonlySet<string>;
  // How much harm was done of late, and how much of it by fire; how many blows came to them, and how many of those were
  // turned; how much of their pace they made; and whether there were likenesses of them.
  private did = { harm: 0, fire: 0, blows: 0, turned: 0, went: 0, ticks: 0, many: 0 };
  private was?: Place;
  private static fire(ability: string): boolean {
    this.fiery ??= new Set(['burning', ...Content.abilities.filter(a =>
      a.effects.some(e => 'damageType' in e && e.damageType === 'fire')).map(a => a.id)]);
    return this.fiery.has(ability);
  }
  // What a tick had in it. many: how many likenesses there were.
  sees(receipts: readonly Receipt[], { at, pace }: Body, many: number): void {
    const { did, was = at } = this;
    for (const key of Object.keys(did) as (keyof typeof did)[]) { did[key] *= HallAnswers.lately; }
    for (const r of receipts) {
      if (r.kind === 'turned') { did.turned++; did.blows++; }
      if (r.kind !== 'harms') { continue; }
      if (r.who === HallNames.you) { did.blows++; continue; }
      const harm = Math.min(r.harm, r.had);
      did.harm += harm;
      if (HallAnswers.fire(r.with)) { did.fire += harm; }
    }
    did.ticks++;
    did.went += Math.min(1, HallSpace.far(was, at) * HallClock.ticks / (pace || 1));
    did.many += many ? 1 : 0;
    this.was = at;
  }
  // What they lean on most now: each as a share of what there was to do so with.
  get leans(): Leans {
    const { harm, fire, blows, turned, went, ticks, many } = this.did, all: readonly [Leans, number][] = [
      ['fire', fire / (harm || 1)], ['guard', turned / (blows || 1)], ['many', many / (ticks || 1) * 0.6],
      ['runs', went / (ticks || 1) * 0.55], ['stands', (ticks - went) / (ticks || 1) * 0.5]];
    return all.reduce((a, b) => b[1] > a[1] ? b : a)[0];
  }
  // Who comes for it in this tick, from all sides.
  come(tick: number, level: number, here: (kind: FoeKind) => number): Answer[] {
    const past = HallLevels.past(level);
    if (!past || tick % HallAnswers.every) { return []; }
    const kind = HallAnswers.hard[this.leans], { band, each, most } = HallAnswers.bands[kind]!;
    return Array.from({ length: Math.min(band + Math.floor(past / each), Math.max(0, most - here(kind))) },
      () => ({ kind, about: true }));
  }
  // The last crowd (HallRun.last): so many of each, in the order that they come.
  static readonly last: readonly (readonly [FoeKind, number])[] = [['wolf', 30], ['archer', 14], ['ogre', 8],
    ['gnoll', 26], ['goblin', 30]];
}
