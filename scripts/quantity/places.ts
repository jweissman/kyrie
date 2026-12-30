import type { Campaign } from '../../src/campaign/campaign';
import type { CampaignEvent } from '../../src/record/command-event';
import { EntityIndex, ModuleWriter, Spatial } from 'kyr-lang';
import { NoviceCountry, type Country } from '../novice-country';

// Measure 1 as the owner rules it (24 November, OR-321): "more dense combat in specific, easy-to-find locations which
// quests return you to periodically and which reward multiple expeditions", and "roads having a little more danger".
// Where a company stands is one of three: a combat place (inside a site, or under a town: the undertown and the deep
// site below it), a road (out in the country, not in a town or a site), or a town.
export type Ground = 'place' | 'road' | 'town';
// One expedition into a combat place: from going in to coming out, the fights begun and whether it brought anything
// home (coin gained, or a valuable taken up).
export interface Expedition { place: string; fights: number; reward: boolean }
// A walk's time and fights by ground, and its expeditions; and, of its time and fights at combat places, those in the
// first dungeon (below: the ground under a town, its undertown and the deep site below it), the core loop's own, with
// the nights slept above for the fights fought there (nights; spent: it has fought there, and not slept since).
export interface Grounds { place: { minutes: number; fights: number }; road: { minutes: number; fights: number };
  expeditions: Expedition[]; below?: { minutes: number; fights: number; nights?: number; spent?: boolean } }
export class QuantityPlaces {
  static empty(): Grounds {
    return { place: { minutes: 0, fights: 0 }, road: { minutes: 0, fights: 0 }, expeditions: [],
      below: { minutes: 0, fights: 0 } };
  }
  static below(c: Campaign, at: string): boolean { return !!this.place(c, at)?.endsWith(':below'); }
  // Which side of the ground a move is made on, as the outings count their routine: the crypt under a village's church
  // is below, as its deep is (OR-13588).
  static side(c: Campaign, at: string): 'below' | 'above' { return this.below(c, at) ? 'below' : 'above'; }
  // The combat place a place is in (its site, or the ground under its town), if any.
  static place(c: Campaign, at: string): string | undefined {
    const up = Spatial.ancestry(EntityIndex.of(c.module.entities).byId, at);
    // Under a town, its undertown and the deep site below it are one place: the first dungeon, gone down into from it.
    const site = up.find(e => e.space?.kind === 'site'), town = up.find(e => e.space?.kind === 'settlement');
    // (The deep site under a town is its catacombs', RegionUndertown's `<town>_ud_site`; a hall in a town is a site.)
    if (town && (site?.id.endsWith('_ud_site') || (!site && (up[0]?.space?.depth ?? 0) > 0))) { return `${town.id}:below`; }
    return site?.id;
  }
  static ground(c: Campaign, at: string): Ground {
    if (this.place(c, at)) { return 'place'; }
    return NoviceCountry.containing(c, at, 'settlement') ? 'town' : 'road';
  }
  // A turn's time, put to the ground it began on, and its fights, each to the ground it was fought on; and an
  // expedition begun, gone on or ended.
  static turn(c: Campaign, g: Grounds, at: { from: string; to: string; minutes: number; events: CampaignEvent[];
    gold: number }) {
    const ground = this.ground(c, at.from), fought = this.fought(at.from, at.events, c.playerActor);
    // (Hours slept at a combat place are no hours among its fights: OR-12497.)
    if (ground === 'road' || (ground === 'place' && !this.slept(at.events))) { g[ground].minutes += at.minutes; }
    if (g.below && this.below(c, at.from)) { g.below.minutes += at.minutes; }
    for (const where of fought) {
      const on = this.ground(c, where);
      if (on !== 'town') { g[on].fights++; }
      if (g.below && this.below(c, where)) { g.below.fights++; }
    }
    if (g.below) {
      this.night(g.below, { minutes: at.minutes, events: at.events, town: ground === 'town',
        fought: fought.some(where => this.below(c, where)),
        abroad: [at.from, ...this.legs(at.events)].some(p => this.ground(c, p) === 'road') });
    }
    const was = this.place(c, at.from), now = this.place(c, at.to), open = g.expeditions.at(-1);
    const reward = at.gold > 0 || at.events.some(e => e.changes.some(x => /^\+ ownedItem\(/.test(x)
      && this.valuable(c, x)));
    if (was && open && open.place === was) {
      open.fights += fought.length;
      open.reward ||= reward;
    }
    if (now && now !== was) { g.expeditions.push({ place: now, fights: 0, reward: false }); }
  }
  // The night slept in the town for the fights below it is the first dungeon's, as those fights are: one night to each
  // time it fought there, and none once it has taken a road or slept where it fought (OR-12097: a1's three nights at
  // the inn, after its six fights below, had been 23 of its 29 hours off the dungeon).
  static night(below: NonNullable<Grounds['below']>, turn: { town: boolean; abroad: boolean; minutes: number;
    fought: boolean; events: readonly Pick<CampaignEvent, 'action'>[] }): void {
    const slept = turn.events.some(e => this.beds.test(e.action)), spent = !!below.spent && !turn.abroad;
    if (spent && slept && turn.town) { below.nights = (below.nights ?? 0) + turn.minutes; }
    below.spent = turn.fought || (spent && !slept);
  }
  // The places a turn's steps went to, in order.
  private static legs(events: readonly Pick<CampaignEvent, 'action'>[]): string[] {
    return events.flatMap(e => /^go\(.*?([^,\s]+)\)/.exec(e.action)?.[1] ?? []);
  }
  // Every way to sleep the night: a bed taken, a room of one's own, a rest in a safe room, a camp.
  private static readonly beds = /^(?:rest|rest_unfed|camp|sleep_own_room|take_lodging\w*)\(/;
  // Whether a turn went in sleep, in a safe room or a camp made.
  static slept(events: readonly Pick<CampaignEvent, 'action'>[]): boolean {
    return events.some(e => e.action.startsWith('rest(') || e.action.startsWith('camp('));
  }
  // Where each of a turn's fights was fought: where the company had come to by then. One met on coming in is of the
  // place come into (a1's crawler and dogs, four rooms and seven into the workings under the town, had been two fights
  // of the cellar those turns began in, and so of the town: 2.33 combats a game day off the first dungeon).
  static fought(from: string, events: readonly Pick<CampaignEvent, 'action' | 'changes' | 'combat'>[], actor = 'party'):
    string[] {
    const out: string[] = [];
    let at = from;
    for (const e of events) {
      // One met as a step ends is met where the step goes, though it drove the company back before the step was told.
      if (e.combat.some(x => x.type === 'initiative')) { out.push(/^go\(.*?([^,\s]+)\)/.exec(e.action)?.[1] ?? at); }
      const come = e.changes.map(x => /^\+ at\(([^,]+),\s*([^)]+)\)/.exec(x)).find(m => m?.[1] === actor);
      at = come?.[2] ?? at;
    }
    return out;
  }
  private static valuable(c: Campaign, change: string): boolean {
    const item = /^\+ ownedItem\(([^,]+),/.exec(change)?.[1], kind = item && c.world.one('itemKind', item);
    return !!kind && c.world.test(ModuleWriter.call('valuable', kind));
  }
  // The combat places of a first country that quests return a company to: a combat place within four hours of the
  // start with three bands or more in it, which two of the country's aims or more send the company to (its jobs,
  // bounties, the next part of a job done there, the way on below).
  static returned(c: Campaign, country: Country): string[] {
    const far = NoviceCountry.distances(c, country.start), bands = new Map<string, number>();
    const near = new Map<string, number>();
    for (const [g, members] of Object.entries(c.readout.inhabitants)) {
      const at = c.world.one('at', g), place = at && this.place(c, at);
      if (!place || g === c.playerActor || !members.length || c.world.test(ModuleWriter.call('peaceable', g))) { continue; }
      bands.set(place, (bands.get(place) ?? 0) + 1);
    }
    for (const [at, minutes] of far) {
      const place = this.place(c, at);
      if (place && minutes < (near.get(place) ?? Infinity)) { near.set(place, minutes); }
    }
    const sent = new Map<string, number>();
    for (const o of c.module.objectives ?? []) {
      const places = new Set([...o.toward ?? [], ...o.route ? [o.route] : []].map(p => this.place(c, p))
        .filter((p): p is string => !!p));
      for (const p of places) { sent.set(p, (sent.get(p) ?? 0) + 1); }
    }
    return [...bands].filter(([p, n]) => n >= 3 && (near.get(p) ?? Infinity) <= 240 && (sent.get(p) ?? 0) >= 2)
      .map(([p]) => p).sort();
  }
}
