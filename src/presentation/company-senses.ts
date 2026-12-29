import { Beginnings } from './beginnings';
import type { CampaignView } from '../campaign-view';
import { LineIndex, ModuleWriter, ObservationText, type Entity, type Objective,
  type Observation, type World } from 'kyr-lang';
import { PlaceShelter } from '../place-shelter';
import type { Ways } from '../process';
import { ToldWitness, type CampaignEvent } from '../record';
import { RegionIds } from '../region-ids';
import { AimWords } from './aim-words';
import { CampaignReading } from './campaign-reading';
import { CompanyRecall } from './company-recall';
import type { Candidate } from './promotion';
import type { CardTable, Screen } from './screen-types';

// What the company perceives of itself and of what is about it, for the narrator and the glance's perception (OR-741,
// the knowledge door's slice of narration and perception): a part of the one door (see Knowing), read of the world
// here and nowhere else in those parts. It tells
// - what the one who plays is capable of (a skill, a perk, a gift), which sets how far the company perceives;
// - where those it could perceive along its ways stand, and the ways on as the company would find them;
// - whom the company knows by name, and how it names them;
// - which of the company, awake, brings what a sight wants noticing;
// - which things perceived are growing things;
// - what each observation is, as its author wrote it (its aspect, anchor, what it teaches and who would notice it).
// - who each of the company is, in their persona's words as the world holds them (core.kyr's persona).
export class CompanySenses {
  // An adventure's way in within the first town's own hex (OR-8125) known by hearsay alone: what a townsperson heard
  // (AdventureHearsay), and neither the town's lead nor the way found (its own fact: RegionGates). It stands on the map
  // and among the ways, there to be gone to, after the place's own (heardWays), and no aim is led there: told of
  // Calamy at the store, a warrior following the page had turned off the old ride before ever seeing the barrow.
  static heardOnly(campaign: CampaignView, place: string): boolean {
    return RegionIds.wayIn(place) && !this.known(campaign, RegionIds.led(place));
  }
  // Of the ways to be taken here, those known so, while a way of the place's own is still to be taken (one within the
  // hex): offered, after it, and neither led with nor a filler of the four. At the charcoal-burners' the way to the
  // Organ Stair, heard of at the inn, had led for being untaken over the way up the barrow's mound, and whoever took
  // the first way not yet taken came to the first dungeon thirty moves later (OR-10726). With the place's own ways
  // taken, it leads as any other way not yet taken does.
  // And always a walk out to a side of the hex (ExitRow.walk), where it is set out on: days there and back, offered
  // after whatever else there is, and led by nothing. Once out on it, the way on is a way like another.
  static heardWays(cands: readonly Candidate[], campaign?: CampaignView, screen?: Pick<Screen, 'exits'>): Set<string> {
    if (!campaign || !screen) { return new Set(); }
    const to = new Map(screen.exits.filter(e => !e.crosses).map(e => [e.id, e.destination.id]));
    const walks = new Set(screen.exits.filter(e => e.walk?.begins).map(e => e.id));
    const out = cands.filter(c => c.kind === 'way' && walks.has(c.exit ?? ''));
    const untaken = cands.filter(c => c.kind === 'way' && !c.visited && !c.barred && to.has(c.exit ?? '')
      && !walks.has(c.exit!));
    const heard = untaken.filter(c => this.heardOnly(campaign, to.get(c.exit!)!));
    return new Set([...out, ...heard.length < untaken.length ? heard : []].map(c => c.choice));
  }
  private static known(campaign: CampaignView, fact: string): boolean {
    const w = campaign.world;
    return w.test(ModuleWriter.call('knows', campaign.playerActor ?? 'party', fact));
  }
  // Whether a seller will not serve the company, as it knows, having met them (Cillian of Valestead, a crowbar on his
  // shelf and every page of his shop led to asking him of something else).
  static refused(campaign: CampaignView, seller: string): boolean {
    const w = campaign.world, party = campaign.playerActor ?? 'party';
    return w.relates('refusesService') && w.test(ModuleWriter.call('refusesService', seller, party))
      && this.met(campaign, seller);
  }
  // Whether the company has seen someone before, or stands beside them.
  static met(campaign: CampaignView, who: string): boolean {
    const w = campaign.world;
    return CompanyRecall.of(campaign).sighted(who) || w.one('at', who) === w.one('at', campaign.playerActor ?? 'party');
  }
  // What a thing of a kind is priced at by a seller the company has met, on the shelf or a good of the module's own:
  // known then, and not before.
  static priced(campaign: CampaignView, { seller, kind }: { seller: string; kind: string }): number | undefined {
    if (!this.met(campaign, seller)) { return undefined; }
    const w = campaign.world, on = w.relates('soldBy') ? w.relatedTo('soldBy', seller).map(r => r.args[0]!)
      .filter(i => w.one('itemKind', i) === kind && w.related('forSale', i).length > 0) : [];
    const had = w.relates('sells') && w.test(ModuleWriter.call('sells', seller, kind))
      && w.number(ModuleWriter.call('quantity', seller, kind)) >= 1;
    return [...on.map(i => w.number(ModuleWriter.call('price', i))),
      ...had ? [w.number(ModuleWriter.call('goodsPrice', seller, kind))] : []].sort((a, b) => a - b)[0];
  }
  // What a seller asks for a kind: that, or, as far as is known away from the counter, a good's price, or its worth.
  static asks(campaign: CampaignView, { seller, kind }: { seller: string; kind: string }): number {
    const priced = this.priced(campaign, { seller, kind });
    if (priced !== undefined) { return priced; }
    const w = campaign.world, asked = ModuleWriter.call('goodsPrice', seller, kind);
    return w.measures('goodsPrice') && w.number(asked) > 0 ? w.number(asked) : campaign.catalog.find(kind)?.value ?? 0;
  }
  // The hand at a card table the company sits at, as it sees it (the arcana's rules keep it: data/rules/arcana.kyr):
  // the tricks each side has taken, the dealer's leader face up, the company's own, and the cards it carries.
  static table(campaign: CampaignView, id: string): CardTable | undefined {
    const world = campaign.world, company = campaign.playerActor;
    if (!company || !world.relates('cardTable') || !world.test(ModuleWriter.call('cardTable', id))) { return undefined; }
    const carried = world.related('arcanum').map(r => r.args[0]!)
      .filter(k => world.test(ModuleWriter.call('holding', company, k)));
    const yours = carried.find(k => world.test(ModuleWriter.call('leads', company, k)));
    const theirs = world.related('dealerLeads').find(r => r.args[0] === id)?.args[1]?.replace(/^.*__/, '');
    return { mine: world.number(ModuleWriter.call('tricksMine', id)), hers: world.number(ModuleWriter.call('tricksHers', id)),
      ...theirs ? { theirs: theirs.replace(/^face_/, '') } : {}, ...yours ? { yours } : {}, carried };
  }
  // Whether someone is capable of something.
  // A member's persona as the world holds it, each word's value; none where it holds none of them.
  static persona(campaign: CampaignView, member: string, words: readonly string[]): Record<string, number> | undefined {
    const w = campaign.world;
    if (!w.measures('persona')) { return undefined; }
    const held = Object.fromEntries(words.map(a => [a, w.number(ModuleWriter.call('persona', member, `persona_${a}`))]));
    return Object.values(held).every(v => v > 0) ? held : undefined;
  }
  // Who plays (CampaignReading.player), and how high a word of theirs stands.
  static player(campaign: CampaignView) {
    const who = CampaignReading.player(campaign);
    return who && { ...who, graded: this.graded.bind(this, campaign, who.you) };
  }
  private static graded(campaign: CampaignView, member: string, word: string): number | undefined {
    return this.persona(campaign, member, [word])?.[word];
  }
  static capable(campaign: CampaignView, actor: string, capability: string): boolean {
    const w = campaign.world;
    return w.relates('capable') && w.test(ModuleWriter.call('capable', actor, capability));
  }
  // Where each of these stands, by place: a few lookups, not every fact of where everyone is.
  static standing(campaign: CampaignView, who: Iterable<string>): Map<string, string[]> {
    const at = new Map<string, string[]>(), w = campaign.world;
    for (const id of who) { const p = w.one('at', id); if (p) { at.set(p, [...at.get(p) ?? [], id]); } }
    return at;
  }
  // The ways on from each place, as the company would find them (a shut door, a guarded way, one wanting a skill): a
  // model of them made by the caller's own (the ui folder's Ways, which this part does not import: the
  // folders' cycle, test/small/cycles).
  static passages(campaign: CampaignView, model: new (world: World, actor: string, byId: Map<string, Entity>) =>
    Ways): Ways | undefined {
    const actor = campaign.playerActor;
    return actor ? new model(campaign.world, actor, new Map(campaign.module.entities.map(e => [e.id, e]))) : undefined;
  }
  // Whether the company knows someone (has met them and been told their name), and how it names them.
  static acquainted(campaign: CampaignView, who: string): boolean {
    const w = campaign.world;
    return w.relates('acquainted') && w.test(ModuleWriter.call('acquainted', who, campaign.playerActor ?? 'party'));
  }
  // Where an aim's words say someone is found, where it says them as a stranger, by who and where they are ("Find
  // Ianto, the fuel boatman at Reedbridge": AimWords), the place the company was told of; else nowhere (OR-950).
  static toldAt(campaign: CampaignView, o: Objective, who: string): string | undefined {
    return AimWords.strangers(campaign.world, o).includes(who) ? AimWords.whereabouts(campaign.world, who)[0]
      : undefined;
  }
  // The same, as a row leads there from where the company stands (here): on the way to the town the words name, any
  // way toward it; once in that town, only to a room that is theirs, as its door says (homeOf: Finnan's house) or its
  // sign (the inn or shop, under a roof, of whoever offers or sells there: with the wager's bell in hand the page had
  // stood fifteen turns on the green, "of no way there from here", beside the inn's door: OR-12163), never the lane
  // they keep on, which nobody has said (OR-881, OR-10897).
  static toldFrom(campaign: CampaignView, o: Objective, who: string, here: string): string | undefined {
    const told = this.toldAt(campaign, o, who), w = campaign.world;
    // Or one it knows by name, never yet seen in this life, where its own town has them (the innkeeper of its home).
    const at = told ?? (this.acquainted(campaign, who) ? AimWords.whereabouts(w, who)[0] : undefined);
    if (!at || AimWords.holding(w, at) !== AimWords.holding(w, here)) { return told; }
    return at !== here && (w.relates('homeOf') && w.test(ModuleWriter.call('homeOf', who, at))
      || this.sign(campaign, who, at)) ? at : undefined;
  }
  // Whether a place is a house of trade with someone's sign over it: under a roof, and they offer a bed or healing
  // there, or sell goods or wares off a shelf.
  private static sign(campaign: CampaignView, who: string, at: string): boolean {
    const w = campaign.world;
    return PlaceShelter.of(campaign, at) === 'indoors'
      && (['offers', 'sells'].some(r => w.relates(r) && w.related(r, who).length > 0)
        || w.relates('soldBy') && w.relatedTo('soldBy', who).length > 0);
  }
  // The house of trade somebody keeps, by their sign over it: none for whoever only stands somewhere.
  static house(campaign: CampaignView, who: string): string | undefined {
    const at = this.kept(campaign.module, who);
    return at && this.sign(campaign, who, at) ? at : undefined;
  }
  // Whether someone is the company's own family (kin: the drover's son's mother), known before the life's first day.
  static family(campaign: CampaignView, who: string): boolean {
    const w = campaign.world;
    return w.relates('kin') && w.test(ModuleWriter.call('kin', campaign.playerActor ?? 'party', who));
  }
  // The company's own family, known before the life's first day: kin(company, someone); kinship(someone, how). Nobody
  // else's: the keeper of the first inn had been led as the company's kin, and as someone it had met, because a
  // traveller of another town was theirs (data/generation/scenes/fellows.kyrt's kin; OR-10591).
  static household(campaign: CampaignView): Set<string> {
    const w = campaign.world, own = campaign.playerActor ?? 'party';
    return new Set([...w.relates('kinship') ? w.related('kinship').map(r => r.args[0]!) : [],
      ...w.relates('kin') ? w.related('kin', own).map(r => r.args[1]!) : []]);
  }
  // Each thing that harms as it stands or once did (a trap set, sprung or made safe), and whether it would now.
  static traps(campaign: CampaignView): Map<string, boolean> {
    const w = campaign.world, out = new Map<string, boolean>();
    for (const { args: [thing, state] } of w.relates('harmsWhen') ? w.related('harmsWhen') : []) {
      out.set(thing!, !!out.get(thing!) || w.test(ModuleWriter.call('state', thing!, state!)));
    }
    return out;
  }
  static label(campaign: CampaignView, who: string): string { return ObservationText.label(campaign.world, who); }
  // The one of the company, awake, who brings what a sight wants noticing (see Narrator.noticed): a companion and a
  // member, never a traveller of the country not yet joined.
  static noticer(campaign: CampaignView, brings: string): string | undefined {
    const w = campaign.world, company = campaign.playerActor;
    const known = new Set(w.module.relations.map(r => r.name));
    if (!company || !known.has('companion') || !known.has('memberOf')) { return undefined; }
    return w.related('brings').find(r => r.args[1] === brings && w.test(ModuleWriter.call('companion', r.args[0]!))
      && w.test(ModuleWriter.call('memberOf', r.args[0]!, company)) && w.test(ModuleWriter.call('awake', r.args[0]!)))
      ?.args[0];
  }
  // Whether one of the company has their wounds bound where they lie (care.kyr's woundsBound; OR-6020).
  static bound(campaign: CampaignView, member: string): boolean {
    const w = campaign.world;
    return w.relates('woundsBound') && w.test(ModuleWriter.call('woundsBound', member));
  }
  // Those of these things that grow (a stand of willow, meadowsweet), where anything does.
  static growing(campaign: CampaignView, things: Iterable<string>): Set<string> {
    const w = campaign.world;
    if (!w.module.relations.some(r => r.name === 'grows')) { return new Set(); }
    return new Set([...things].filter(t => w.test(ModuleWriter.call('grows', t))));
  }
  // Where someone or something keeps, as their author set them (Person … at …: a trader's shop, a priest's shrine),
  // never where they stand now.
  static kept(module: CampaignView['module'], id: string): string | undefined { return Beginnings.of(module).get(id); }
  // Each observation as its author wrote it, by its id: read once for each module.
  private static readonly cached = new WeakMap<CampaignView['module'], Map<string, Observation>>();
  static observations(campaign: CampaignView): Map<string, Observation> {
    let defs = this.cached.get(campaign.module);
    if (!defs) {
      defs = new Map((campaign.module.observations ?? []).map(o => [o.id, o]));
      this.cached.set(campaign.module, defs);
    }
    return defs;
  }
  // Whose coming a happening told was, where it was one's (Arrivals).
  static arrived({ world }: CampaignView, told: string): string | undefined {
    return ToldWitness.whose(world, told);
  }
  // A rule as its author wrote it, for what its words told of (WentBy).
  static rule({ module }: CampaignView, id: string) { return LineIndex.of(module.rules).get(id); }
  // Whose words a rule's are: whoever says them, and whoever they are heard near (bound: whom it stood near).
  private static whose(rule?: { by?: string; anchor?: string; place?: string }, bound?: string): string[] {
    return [...rule?.by ? [rule.by] : [], ...rule?.anchor === 'near' ? [bound ?? rule.place ?? ''] : []];
  }
  // Who has just had words of their own in what an act showed.
  static speakers(campaign: CampaignView, event?: CampaignEvent): Set<string> {
    return new Set((event?.perceptions ?? []).flatMap(p => {
      const [id, bound] = p.id.split('@');
      return this.whose(this.rule(campaign, id!), bound);
    }));
  }
  // Which of them the company has spoken with, or heard speak.
  static spokenWith(campaign: CampaignView, who: ReadonlySet<string>): Set<string> {
    const recall = CompanyRecall.of(campaign), talked = [...who].filter(id => recall.talkedTo(id));
    if (talked.length === who.size) { return new Set(talked); }
    const heard = (campaign.module.rules ?? []).filter(r => (r.by ?? r.anchor) && recall.saw(r.id));
    return new Set([...talked, ...heard.flatMap(r => this.whose(r)).filter(id => who.has(id))]);
  }
}
