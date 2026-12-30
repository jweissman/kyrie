import type { CampaignView } from '../campaign-view';
import { EntityIndex, ModuleWriter, Spatial, type Entity } from 'kyr-lang';
import { Advancement } from '../rules/advancement';
import { CompanyRecall } from './company-recall';
import { HomeTown } from './home-town';
import { Knowing } from './knowing';
import { KnownWays } from './known-ways';
import type { Screen } from './screen-types';
import { Leaves } from './leaves'; import { Marks } from './marks';
import type { Candidate } from './promotion';
import type { Choice } from './choice-list';
import { TalkFocus } from './talk-focus';

// Where a company that needs a bed is led (and a hungry one, where it is fed: needs): one a step from here it can pay
// for, at night or hurt; and a hurt company in a settlement is never led nothing (hurt counts as night and weariness
// do; see Affordances.served): where no bed is a step away, a rest it can take here, and else the way out it came by.
// A mage at two of five hit points, home from the barrow to a store she had talked out, had been led nothing.
interface Offered { schema: ReadonlyMap<string, string>; args: ReadonlyMap<string, string[]> }
type Abed = { night: boolean; weary: boolean; hurt: ReadonlySet<string>; emptied?: 'bed' | 'dusk' };
// One of the company with a level earned and not yet taken: a night's lodging takes it (Advancement.train).
export interface Earned { who: string; you: boolean; level: number }
export class CompanyLodging {
  // Where a bed is to be had from here, in a settlement at night, weary or hurt, when no one here offers one: whoever
  // offers lodging, where they are, through a door or across the town (RL1, T176: OR-7534).
  // Or by day, hurt (Outing.needing), with a level earned to be taken by it (grown, OR-11141), or with nothing else on,
  // a site emptied until first light (EmptyBelow, OR-10570): needed.
  // The company's own room first, whoever lets a bed where it stands (OR-8543: a loft bought, and at night the
  // innkeeper's pallet led to).
  // home: the bed is the company's own.
  static bed(campaign: CampaignView, screen: Screen, schema: ReadonlyMap<string, string>, needed = false):
    { bed?: string; home?: true } {
    const w = campaign.world, { daylight, weary, hungry } = screen.expedition, late = daylight === 'night' || weary;
    if (!(late || needed)) { return {}; }
    const near = this.near(screen), own = this.own(campaign), kept = near.find(d => own.has(d.id));
    if (own.has(screen.place.id)) { return {}; }
    if (kept) { return { bed: kept.id, home: true }; }
    // Then a bed already the company's (services.kyr's onTheHouse), before any that is paid for: a keeper had said
    // "Tonight's bed is paid for", and at night the page led to the shrine's, for coin (OR-12602).
    const owed = this.owed(campaign), given = owed.has(screen.place.id) ? undefined : near.find(d => owed.has(d.id));
    if (given) { return { bed: given.id }; }
    if (!w.relates('offers') || !w.relates('serviceOf') || this.let(schema)) { return {}; }
    const bed = this.host(campaign, near, (late || hungry) && !this.kept(schema));
    return bed ? { bed } : {};
  }
  // The nearest place a bed is let. Only one the company can pay for: one too dear had been led to as "a bed for the
  // night", and nothing there to take (round 8, M: a hayloft at a hamlet's yard, the purse short). Else, by the rules'
  // work_keep, where an evening's work is taken for one, by a company not above it (works: worn, hungry or
  // benighted, and none taken here).
  private static host(campaign: CampaignView, near: { id: string }[], works: boolean): string | undefined {
    const w = campaign.world, company = campaign.playerActor ?? 'party';
    const paid = this.rooms(campaign, true), bed = near.find(d => paid.has(d.id));
    if (bed || !works) { return bed?.id; }
    const above = campaign.module.queries.some(q => q.name === 'genteel')
      && w.test(ModuleWriter.call('genteel', company)), worked = this.rooms(campaign, false);
    return above ? undefined : near.find(d => worked.has(d.id))?.id;
  }
  // Where whoever gives the company a bed is.
  private static owed(campaign: CampaignView): Set<string | undefined> {
    return this.stand(campaign, this.giving(campaign));
  }
  private static giving(campaign: CampaignView): string[] {
    const w = campaign.world, company = campaign.playerActor ?? 'party';
    return !w.relates('onTheHouse') ? [] : w.related('onTheHouse')
      .filter(r => r.args[1] === company && w.test(ModuleWriter.call('able', r.args[0]!))).map(r => r.args[0]!);
  }
  // Every room the company knows of with a bed it can have, its own, one given it or one it has the fee of: where it
  // saw whoever lets it, or by their sign, never where they have gone since with nobody to tell it.
  static beds(campaign: CampaignView): string[] {
    return [...this.own(campaign), ...[...this.giving(campaign), ...this.hosts(campaign)]
      .flatMap(id => CompanyRecall.shop(campaign, id) ?? [])];
  }
  // And with a healer whose fee it has: one it has met or was told of, as the world has it (services.kyr's knowsOne).
  // One it knows nothing of is asked after (Homeward.asking).
  static healers(campaign: CampaignView): string[] {
    return this.hosts(campaign, true, 'healing').flatMap(id => CompanyRecall.where(campaign, id) ?? []);
  }
  private static rooms(campaign: CampaignView, paid: boolean): Set<string | undefined> {
    return this.stand(campaign, this.hosts(campaign, paid));
  }
  private static stand(campaign: CampaignView, who: string[]): Set<string | undefined> {
    const w = campaign.world;
    return new Set(who.map(id => w.one('at', id)).filter(Boolean));
  }
  // A step from here: through a door, or across the town.
  static near(screen: Screen): { id: string }[] {
    return [...screen.exits.filter(e => e.local).map(e => e.destination), ...screen.around ?? []];
  }
  // Whether a night's keep is worked for here.
  private static kept(schema: ReadonlyMap<string, string>): boolean { return [...schema.values()].includes('work_keep'); }
  // Whether a bed is let here.
  static let(schema: ReadonlyMap<string, string>): boolean {
    return [...schema.values()].some(k => k.startsWith('take_lodging'));
  }
  // Where the company's needs lead from here: a bed, and where a hungry company can eat.
  // One worn as well sleeps where it is fed, so the bed is the one place. Else rations it can pay for, a step from
  // here; else a bed, whose host feeds it; else, out in the country, the first town it has been in.
  // up: it stays up for its aim's hour, which any bed would sleep past (NightAhead).
  static needs(campaign: CampaignView, screen: Screen, at: Offered & { needed: boolean; up: boolean }):
    { bed?: string; food?: string; home?: true } {
    const { hungry, weary } = screen.expedition, bed = at.up ? {} : this.bed(campaign, screen, at.schema, at.needed);
    if (!hungry || this.fed(at) || (weary && !at.up && (bed.bed || this.let(at.schema)))) { return bed; }
    const sold = Knowing.provisions(campaign), food = this.near(screen).find(d => sold.has(d.id))?.id
      ?? (at.up || this.let(at.schema) ? undefined : this.bed(campaign, screen, at.schema, true).bed);
    const town = food || this.let(at.schema) ? undefined : this.town(campaign, screen);
    return { ...bed, ...food ? { food } : town ? { food: town, ...weary && !at.up ? { bed: town } : {} } : {} };
  }
  // The first town the company has been in, from out of it: the way from here that goes into it, else the town itself,
  // journeyed to.
  private static town(campaign: CampaignView, screen: Screen): string | undefined {
    if (screen.path.some(p => p.kind === 'settlement')) { return undefined; }
    const { byId } = EntityIndex.of(campaign.module.entities), town = HomeTown.of(campaign);
    const way = town && screen.exits.find(e => !e.blocked
      && Spatial.ancestry(byId, e.destination.id).some(x => x.id === town));
    return way ? way.destination.id : town;
  }
  // Whether something done here feeds the company: rations sold to it, food in its pack, found, or put by for it.
  private static fed(at: Offered): boolean { return [...at.schema.keys()].some(c => this.feeds(c, at)); }
  static feeds(command: string | undefined, at: Offered): boolean {
    return this.eaten.has(at.schema.get(command ?? '') ?? '') || this.packs(command, at);
  }
  // What a company in want of food is led to: one whose pack is bare, and that is not hungry, to rations alone. For the
  // way below (lots) as many at once as it lacks, where it can have them; else one, for the meal (OR-13425).
  static meal(leaves: Choice[], at: Offered & { needs: { bare?: true; lots?: true } }): Choice | undefined {
    const { bare, lots } = at.needs, lot = bare ?? lots ? leaves.find(c => this.lot(c.command, at)) : undefined;
    return lot ?? leaves.find(c => !this.lot(c.command, at)
      && (bare ? this.packs(c.command, at) : this.feeds(c.command, at)));
  }
  private static lot(command: string | undefined, { schema }: Offered): boolean {
    return schema.get(command ?? '') === 'buy_lot';
  }
  // Food for the pack: rations sold to it.
  private static packs(command: string | undefined, at: Offered): boolean {
    return this.lot(command, at)
      || (at.schema.get(command ?? '') === 'buy_goods' && !!at.args.get(command!)?.includes('rations'));
  }
  private static readonly eaten: ReadonlySet<string> = new Set(['eat_item', 'find_food', 'cast_line', 'take_put_by',
    'heroes_feast_meal', 'wish_meal', 'miracle_meal', 'limited_wish_meal']);
  // Who of the company has a level to take, the one who plays before the rest; none for the fallen, who take none.
  static earned(campaign: CampaignView): Earned | undefined {
    const { partyIds } = campaign.readout, store = campaign.creatureStore;
    for (const id of partyIds) {
      const c = store.has(id) ? store.peek(id) : undefined;
      if (c && c.state.hp > 0 && c.state.experience >= Advancement.threshold(c.base.level + 1)) {
        return { who: c.name.split(', ')[0]!, you: id === partyIds[0], level: c.base.level + 1 };
      }
    }
    return undefined;
  }
  // Whether the company has a night to go to at all: a room it keeps, or a host whose fee it has.
  static payable(campaign: CampaignView): boolean {
    return !!this.own(campaign).size || !!this.owed(campaign).size || !!this.hosts(campaign).length;
  }
  // Who lets a bed, or heals, whose fee the company has; or, not paid, has not. Not one who is in no state to, as the
  // rules ask it of them (able), nor who will have none of it, unless they can be brought round (cold).
  private static hosts(campaign: CampaignView, paid = true, kind = 'lodging'): string[] {
    const w = campaign.world;
    if (!w.relates('offers') || !w.relates('serviceOf')) { return []; }
    const purse = w.number(ModuleWriter.call('quantity', campaign.playerActor ?? 'party', 'gold'));
    return w.related('offers').filter(r => w.test(ModuleWriter.call('serviceOf', r.args[1]!, kind))
      && w.number(ModuleWriter.call('fee', r.args[1]!)) <= purse === paid && w.test(ModuleWriter.call('able', r.args[0]!))
      && (!this.is(campaign, 'refusesService', r.args[0]!) || this.is(campaign, 'soured', r.args[0]!)))
      .map(r => r.args[0]!);
  }
  private static is(campaign: CampaignView, relation: string, host: string): boolean {
    const w = campaign.world;
    return w.relates(relation) && w.test(ModuleWriter.call(relation, host, campaign.playerActor ?? 'party'));
  }
  // Whoever lets a bed here in a house cold to the company for what it is, and can be brought round (roles.kyr's
  // soured).
  static cold(campaign: CampaignView): { cold?: string } {
    const cold = Knowing.caring(campaign).find(c => c.kind === 'lodging' && this.is(campaign, 'soured', c.who));
    return cold ? { cold: cold.who } : {};
  }
  // What is had of whoever is talked with toward a bed: the bed; with no coin for one, the evening's work that is taken
  // for it; or, of a cold host, what brings them round, first what the company's own calling notices in the house, then
  // coin, then work. The page had led kite's warrior in from the green of Brookfast for a bed nine times over, and,
  // no bed being let her there, out again each time (OR-11777).
  static had(leaves: readonly Choice[], at: Offered & { needs: { cold?: string } }): Choice | undefined {
    return this.first(leaves, at, [...TalkFocus.lodging, 'work_keep']) ?? this.round(leaves, at, at.needs.cold);
  }
  static round(leaves: readonly Choice[], at: Offered, cold: string | undefined): Choice | undefined {
    return cold ? this.first(leaves.filter(c => !!at.args.get(c.command ?? '')?.includes(cold)), at, this.rounds)
      : undefined;
  }
  private static readonly rounds = ['show_wrong', 'miracle_welcome', 'limited_wish_welcome', 'wish_welcome', 'pay_last', 'carry_water'];
  private static first(leaves: readonly Choice[], { schema }: Offered, kinds: readonly string[]): Choice | undefined {
    return kinds.flatMap(k => leaves.find(c => schema.get(c.command ?? '') === k) ?? [])[0];
  }
  // The first place an aim's step goes to, or where whoever or whatever it goes to is known to be; and whether that
  // lies out of the settlement or site the company stands in (in open country, every other place does), so that a
  // night here comes before it. Or the way there goes out of it: from the woods a company was led to the shrine for the
  // night, and at the shrine straight back to the woods, for the stair it goes to is the town's own (gold-rounds, s0's
  // thief; OR-13096).
  static setting(campaign: CampaignView, here: string, next: readonly string[]): { to?: string; out: boolean } {
    const byId = EntityIndex.of(campaign.module.entities).byId;
    const to = next.map(id => byId.get(id)?.space ? id : CompanyRecall.where(campaign, id)).find(Boolean);
    if (!to) { return { out: false }; }
    const there = this.area(byId, to), stood = this.area(byId, here);
    return { to, out: to !== here && (there === undefined || there !== stood
      || !!KnownWays.way(campaign, here, id => id === to)?.legs.some(l => this.area(byId, l.to) !== stood)) };
  }
  // The settlement or site a place lies in.
  private static area(byId: Map<string, Entity>, place: string): string | undefined {
    return Spatial.ancestry(byId, place).find(e => e.space?.kind === 'settlement' || e.space?.kind === 'site')?.id;
  }
  // One of the company whom a bed would do good at any hour: with a level earned and not yet taken.
  static grown(this: void, m: Screen['party'][number]): boolean { return m.hp > 0 && !!m.toward?.ready; }
  // The rooms the company keeps (the rules' keepsRoom: a room let by the week, a loft bought outright).
  private static own(campaign: CampaignView): Set<string> {
    const w = campaign.world, company = campaign.playerActor ?? 'party';
    return new Set(w.relates('keepsRoom') ? w.related('keepsRoom').filter(r => r.args[0] === company).map(r => r.args[1]!) : []);
  }
  // What a bed is led for, in its host's talk (abed), of the way to it (toBed), and beside a way whose label says the
  // bed (beside: DailyNeeds).
  static abed(needs: Abed): string { return this.words[this.reason(needs)].abed; }
  static toBed(needs: Abed): string { return this.words[this.reason(needs)].toBed; }
  static beside(needs: Abed): string { return this.words[this.reason(needs)].beside; }
  private static readonly words = {
    night: { abed: 'for the night', toBed: 'a bed for the night', beside: 'for the night' },
    emptied: { abed: 'until first light', toBed: 'a bed until first light', beside: 'until first light' },
    weary: { abed: 'a rest for the weary', toBed: 'a bed, against weariness', beside: 'against weariness' },
    grown: { abed: 'to take the level earned', toBed: 'a bed, to take the level earned', beside: 'to take the level earned' } };
  private static reason(needs: Abed): keyof typeof CompanyLodging.words {
    return needs.night ? 'night' : needs.weary || needs.hurt.size ? 'weary' : needs.emptied ? 'emptied' : 'grown';
  }
  // Whoever lets a bed, led to for the bed itself, never for the next thing there is to ask them (OR-10347).
  static letting(c: Candidate, why: 'night' | 'hungry' = 'night'): Candidate {
    const met = c.leaves?.[why];
    return met ? Leaves.word(c, met) : c;
  }
  // A rest that rests: not one with nothing to eat (care.kyr's rest_unfed), which only says that it cannot be had. It
  // had been led to over and over: at Lugh's shrine, 28 times running (the repetition census's s0 gold-follower), and
  // in the pit under the mill, once Morrow's men had the company's food (OR-10885).
  static mends(c: Pick<Candidate, 'kind' | 'does'>): boolean {
    return (c.kind === 'rest' || c.kind === 'camp') && c.does !== 'rest_unfed';
  }
  // The rest that rests here, and none beside a danger, which will not wait for it: a thief hurt under the Delvers'
  // hall lay down again by the mud elementals that had broken her first rest, led to it by the way home, which had
  // asked nothing of who stood there, and never got up (OR-13287). The one rule, for whoever leads a company to rest.
  static resting(cands: readonly Candidate[], { people }: Partial<Pick<Screen, 'people'>>): Candidate | undefined {
    return people?.some(p => Marks.threat(p)) ? undefined : cands.find(c => this.mends(c));
  }
}
