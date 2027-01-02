import { RegionIds } from '../region-ids';
import type { CampaignView } from '../campaign-view'; import type { CampaignEvent } from '../record';
import { type Operator, WorldReads, EntityIndex, ModuleWriter, ObservationText } from 'kyr-lang';
import { ReadoutReads } from '../campaign/readout-reads';
import { Membership } from '../campaign/membership';
import type { Creature } from '../creature';
import { Roles } from '../ports/roles';
import { type CalendarStart, FictionalTime } from '../time';
import type { Screen } from './screen-types';

// One who leads on a floor of a dungeon, or by whom its cache is told of: where they are, and whether they are beaten.
export interface FloorHolder { id: string; floor: string; name: string; at?: string; beaten: boolean }
// known: the fact that tells of the cache is known; laden: whoever keeps it still has some of it.
export interface FloorsRead { leaders: FloorHolder[]; caches: (FloorHolder & { known: boolean; laden: boolean })[] }
// On what terms somebody goes with the company, or would, as the world has them (people.kyr's byTheWeek, hiredUntil,
// onShare), for CompanyTerms to say. here: where the company is, and whether it is a bad place to be left in; home:
// where they were asked along; at: where they are themselves; until, now: watches, by the calendar's start.
export interface Bargain { who: string; pronoun?: string; hire: number; weekly: boolean; andShare: boolean;
  onShare: boolean; owed: boolean; asks: boolean; until: number; now: number; start?: CalendarStart; coin: number;
  bad: boolean; here?: string; home?: { id: string; label: string }; at?: { id: string; label: string } }
export interface Moment { world: CampaignView['world']; parts: readonly unknown[] }
// The campaign as a player's reading of it turns on (OR-740; platform-separation.md, the fifth review's step 1), one
// immutable value for as long as none of it changes, from which the rows, what is perceived and what is withheld are
// derived once each (reading). Its parts, each compared by identity or value:
// - the world, and the acts on offer in it (Campaign.offered: a command under way or the game ended give a new list);
// - the installation (the modules installed: a new one is a new reading);
// - the clock (the watch and its minutes), whether the company still stands, and the aim followed (which the player
//   changes without changing the world, PL-06);
// - the log (its length and last entry) and the creatures' records (their store and its version).
// Each cache had kept a key of its own beside what it derived, so that a part one forgot was an invalidation missed;
// here there is one key, and a reading keyed by it is dropped with it.
// What a reading derived turns on the campaign's parts besides the world, which no reading of the world's names can
// tell (WorldReads): one used again inside a reading under way (a part kept by the world's reads) is read there as
// everything is (WorldReads.all), so that nothing kept holds it past a change it cannot see. Worked out inside one, it
// is read there as it is worked out. (None is used again so on the golden walk: test/small/world-caches.)
export class CampaignReading {
  private static readonly kept = new WeakMap<CampaignView, CampaignReading>();
  private readonly readings = new Map<string, unknown>();
  private constructor(readonly campaign: CampaignView, readonly world: CampaignView['world'], readonly offered: readonly Operator[],
    readonly parts: readonly unknown[]) {}
  // The reading of the campaign as it is now: the one kept while none of its parts has changed, else a new one.
  static of(campaign: CampaignView, keeping: boolean): CampaignReading {
    const world = campaign.world, parts = this.parts(campaign), kept = this.kept.get(campaign);
    if (kept && keeping && !campaign.command && !campaign.fighting && kept.world === world
      && CampaignReading.same(kept.parts, parts)) { return kept; }
    const offered = campaign.offered();
    if (kept && keeping && kept.world === world && this.offers(kept.offered, offered)
      && CampaignReading.same(kept.parts, parts)) {
      return kept;
    }
    const now = new CampaignReading(campaign, world, offered, Object.freeze(parts));
    this.kept.set(campaign, now);
    return now;
  }
  // The reading kept, where it still holds without asking what is on offer (a reading worked out for this world
  // already), else none.
  static held(campaign: CampaignView): CampaignReading | undefined {
    const kept = this.kept.get(campaign);
    return kept && !campaign.command && !campaign.fighting && kept.world === campaign.world
      && CampaignReading.same(kept.parts, this.parts(campaign)) ? kept : undefined;
  }
  // What a reader derives from the campaign as it is now without asking what is on offer (a journey's leg: OR-5412),
  // the last kept for each name while its world (held weakly: a world kept had kept every memo of it, a turn's heap
  // more) and the reading's parts (and what else it names) are the same.
  static derived<T>(campaign: CampaignView, name: string, by: readonly unknown[], derive: () => T): T {
    const world = campaign.world, parts = [...this.parts(campaign), ...by];
    let at = this.deriving.get(campaign);
    if (!at) { at = new Map(); this.deriving.set(campaign, at); }
    const kept = at.get(name);
    if (kept?.world.deref() === world && CampaignReading.same(kept.parts, parts)) {
      WorldReads.all();
      return kept.value as T;
    }
    const value = derive();
    at.set(name, { world: new WeakRef(world), parts, value });
    return value;
  }
  // The campaign as it stands now, and whether it stands so still: for whoever holds what was worked out from it by
  // means of their own, for as long as a frame (ChartPlans).
  static moment(campaign: CampaignView): Moment { return { world: campaign.world, parts: this.parts(campaign) }; }
  static stands(campaign: CampaignView, at: Moment): boolean {
    return at.world === campaign.world && this.same(at.parts, this.parts(campaign));
  }
  private static readonly deriving = new WeakMap<CampaignView, Map<string, { world: WeakRef<object>;
    parts: readonly unknown[]; value: unknown }>>();
  private static parts(campaign: CampaignView): unknown[] {
    const { creatureStore: creatures } = campaign, log = campaign.history;
    return [campaign.installations.length, campaign.elapsed, campaign.minutes ?? 0, campaign.running,
      campaign.following?.id ?? '', log.length, log.at(-1) as CampaignEvent | undefined, creatures, creatures.version];
  }
  // The same list on offer, or none either time (Campaign.offered gives a new empty list for each ask while a command
  // is under way: every frame of a fight had been a revision of its own, and what is perceived worked out for each).
  private static offers(a: readonly Operator[], b: readonly Operator[]): boolean {
    return a === b || (!a.length && !b.length);
  }
  static same(a: readonly unknown[], b: readonly unknown[]): boolean {
    return a.length === b.length && a.every((x, i) => x === b[i]);
  }
  // Who plays, by the member they are in the world (not the company that acts), and whether they have come alone.
  static player(campaign: CampaignView): { you: string; lone: boolean } | undefined {
    const ids = campaign.readout.partyIds;
    const you = ids[0] === undefined ? undefined : EntityIndex.of(campaign.module.entities).bodied(ids[0])?.id;
    return you === undefined ? undefined : { you, lone: ids.length === 1 };
  }
  // A member's qualities as they are held, by their place in the world: what the word for each is said from.
  static scores(campaign: CampaignView, member: string): Creature['base'] | undefined {
    const id = EntityIndex.of(campaign.module.entities).byId.get(member)?.creatureId ?? member;
    return ReadoutReads.creature(campaign, id)?.base;
  }
  // The role somebody of the world's has at heart (bonds.kyr's roleOf), said once they know the company.
  static role(campaign: CampaignView, id: string): string | undefined {
    return campaign.world.relates('roleOf') ? Roles.of(campaign.world.one('roleOf', id)) : undefined;
  }
  // One hurt past mending, whom the company can still speak with: how they lie, as their story says it (bonds.kyr).
  static dying({ world }: CampaignView, who: string): { dying?: string } {
    const how = world.relates('dying') ? world.related('dying', who)[0]?.args[1] : undefined;
    return how ? { dying: ObservationText.label(world, how) } : {};
  }
  // A member's pronouns as the world gives them: their own; the ones they had before they joined (joinedAs); or the
  // company's, for whoever began it, as creation says the hero's of it (VoiceContext.pronoun). With Aled or Wenna
  // along, "she, her" had been "they" on the hero's own sheet (careful-reader-v3-8, #44, #45, #90: OR-10879).
  static pronoun(campaign: CampaignView, member: string): string | undefined {
    const world = campaign.world, company = campaign.playerActor;
    if (!world.relates('pronouns')) { return undefined; }
    const own = Membership.pronouns(world, member), joined = world.relates('joinedAs') && world.one('joinedAs', member);
    const first = company && ReadoutReads.inhabitants(campaign, company)?.[0];
    const began = !joined && !!first
      && EntityIndex.of(campaign.module.entities).byId.get(member)?.creatureId === first;
    return own ?? (began ? Membership.pronouns(world, company!) : undefined);
  }
  // How whoever leads on each floor of a dungeon stands, and whatever tells of its cache, as they are declared
  // (passages.kyr's leadsFloor and floorCache): what the floors' rows are made of (Floors), which say none of it before
  // the company has met them or found it.
  static floors(campaign: CampaignView): FloorsRead {
    const actor = campaign.playerActor ?? 'party';
    return { leaders: this.holders(campaign.world, 'leadsFloor'), caches: this.holders(campaign.world, 'floorCache')
      .map(c => ({ ...c, known: campaign.world.test(ModuleWriter.call('knows', actor, c.id)),
        laden: this.first(campaign.world, 'deepCarried', c.id) })) };
  }
  private static holders(world: CampaignView['world'], relation: string): FloorHolder[] {
    return world.related(relation).map(({ args: [who, floor] }) => {
      const id = who!, at = world.one('at', id);
      return { id, floor: floor!, name: ObservationText.label(world, id), ...at ? { at } : {},
        beaten: ['dead', 'routed'].some(state => world.test(ModuleWriter.call(state, id)))
          || this.first(world, 'yielded', id) };
    });
  }
  private static first(world: CampaignView['world'], relation: string, id: string): boolean {
    return world.related(relation).some(r => r.args[0] === id);
  }
  // Those of the company before one of them, or all of it, for one not of it: each read by its stamp (ReadoutReads), so
  // that a sheet told apart from theirs is kept while none of them changes (OR-12761).
  static before(campaign: CampaignView, id: string): Creature[] {
    const all = ReadoutReads.inhabitants(campaign, campaign.playerActor ?? 'party') ?? [], at = all.indexOf(id);
    return (at < 0 ? all : all.slice(0, at)).flatMap(m => ReadoutReads.creature(campaign, m) ?? []);
  }
  static bargain(campaign: CampaignView, who: string): Bargain {
    const { world } = campaign, company = campaign.playerActor ?? 'party', here = world.one('at', company);
    const start = campaign.readout.calendar, pronoun = this.pronoun(campaign, who), at = this.placed(world, 'at', who);
    const home = this.placed(world, 'hiredAt', who);
    return { who, hire: this.much(world, 'hire', who), weekly: this.so(world, 'byTheWeek', who),
      andShare: this.so(world, 'andShare', who), onShare: this.so(world, 'onShare', who, company),
      owed: this.so(world, 'owedAtParting', who, company), asks: this.so(world, 'asksShare', who, company),
      until: this.much(world, 'hiredUntil', who), now: campaign.readout.elapsed,
      coin: this.much(world, 'quantity', company, 'gold'), bad: !!here && this.so(world, 'badToWait', here),
      ...start ? { start } : {}, ...pronoun ? { pronoun } : {}, ...here ? { here } : {}, ...home ? { home } : {},
      ...at ? { at } : {} };
  }
  // Of the rules' of people, which a world made without them has none of (a kept fixture's).
  private static so(world: CampaignView['world'], relation: string, ...args: string[]): boolean {
    return world.relates('byTheWeek') && world.test(ModuleWriter.call(relation, ...args));
  }
  private static much(world: CampaignView['world'], measure: string, ...args: string[]): number {
    return world.measures(measure) ? world.number(ModuleWriter.call(measure, ...args)) : 0;
  }
  private static placed(world: CampaignView['world'], relation: string, who: string): Bargain['at'] {
    const id = world.relates(relation) ? world.one(relation, who) : undefined;
    return id ? { id, label: ObservationText.label(world, id) } : undefined;
  }
  // Whoever would come along by the week or for a share, wherever they are.
  static hires({ world }: CampaignView): Pick<Bargain, 'who' | 'weekly' | 'andShare'>[] {
    return !world.relates('byTheWeek') ? [] : world.related('byTheWeek').map(({ args: [who] }) =>
      ({ who: who!, weekly: true, andShare: world.test(ModuleWriter.call('andShare', who!)) }));
  }
  // Whom one of the party joined it as; none of whoever began it.
  // How a thing stands, by the name of its state within its module (SeenAbroad).
  static state({ world }: CampaignView, id: string): string | undefined {
    const state = world.one('state', id);
    return state && RegionIds.bare(state);
  }
  static joined(campaign: CampaignView, ref: string | undefined): string | undefined {
    return ref && campaign.world.relates('joinedAs') ? campaign.world.one('joinedAs', ref) : undefined;
  }
  // Whoever was told to wait for the company, and still can.
  static waiting(campaign: CampaignView): string[] {
    const { world } = campaign, company = campaign.playerActor;
    return !company || !world.relates('waitsHere') ? [] : world.related('waitsHere').filter(r => r.args[1] === company)
      .map(r => r.args[0]!).filter(who => world.test(ModuleWriter.call('able', who)));
  }
  // When the company next must eat, and whether that is within the hour for having gone below: the hour had moved from
  // eight in the evening to ten past one, and nothing said why (careful-reader-v3-13, P114; OR-12767).
  static meal(world: CampaignView['world'], company: string, at: number, now: number):
    Pick<Screen['expedition'], 'nextMeal' | 'mealAt' | 'hungryWork'> {
    const sooner = at > now && at <= now + 6 && world.relates('hungryWork')
      && world.test(ModuleWriter.call('hungryWork', company));
    return { nextMeal: FictionalTime.clock(at), mealAt: at, ...sooner ? { hungryWork: true } : {} };
  }
  // Whether the campaign still stands as this reading read it (its world and parts the same): a reading kept past a
  // command (Commanded.projection) is read only while it does (ScreenModel.of).
  get holds(): boolean {
    return this.world === this.campaign.world && CampaignReading.same(this.parts, CampaignReading.parts(this.campaign));
  }
  reading<T>(name: string, derive: () => T): T {
    if (!this.readings.has(name)) { this.readings.set(name, derive()); return this.readings.get(name) as T; }
    WorldReads.all();
    return this.readings.get(name) as T;
  }
  // A reading of this one and of what it is read with (a screen of it, the command it is told from), by their
  // identity: worked out once for each.
  keyed<T>(name: string, by: readonly unknown[], derive: () => T): T {
    const kept = this.reading(name, () => new Map<unknown, unknown>());
    let at = kept;
    for (const k of by.slice(0, -1)) {
      if (!at.has(k)) { at.set(k, new Map<unknown, unknown>()); }
      at = at.get(k) as Map<unknown, unknown>;
    }
    const last = by.at(-1);
    if (!at.has(last)) { at.set(last, derive()); return at.get(last) as T; }
    WorldReads.all();
    return at.get(last) as T;
  }
}
