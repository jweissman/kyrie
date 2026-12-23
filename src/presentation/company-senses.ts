import type { CampaignView } from '../campaign-view';
import { ModuleWriter, ObservationText, type Entity, type Objective,
  type Observation, type Predicate, type World } from 'kyr-lang';
import type { Ways } from '../process';
import { RegionIds } from '../region-ids';
import { AimWords } from './aim-words';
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
// A telling of where the map of the land is had (mapTellings): the act, who tells it, and where it is to be had.
export type MapTelling = { act: string; teller?: string; toward: string[] };
export class CompanySenses {
  // Where the map of the land is to be had (MapEarned): where one who draws maps stands, where the company can pay
  // them (buying), and every library.
  static mapSources(campaign: CampaignView, buying: boolean): Set<string> {
    const w = campaign.world;
    const drawers = buying && w.relates('drawsMaps')
      ? w.related('drawsMaps').flatMap(r => w.one('at', r.args[0]!) ?? []) : [];
    const kept = w.relates('library') ? w.related('library').map(r => r.args[0]!) : [];
    return new Set([...drawers, ...kept]);
  }
  // The tellings of where the map of the land is had that the company has not yet been told (MapEarned.sought,
  // OR-8852): each act that teaches a fact leading to where one who draws maps stands, or to a library; who tells it
  // (toldBy); and where it is to be had: where the grounds it asks are seen while not known (an observation there
  // teaches them: the map pinned up by the inn's door), else where its teller stands.
  static mapTellings(campaign: CampaignView): MapTelling[] {
    const w = campaign.world;
    if (!w.relates('leadsTo')) { return []; }
    const sources = this.mapSources(campaign, true);
    const facts = new Set(w.related('leadsTo').filter(l => sources.has(l.args[1]!)).map(l => l.args[0]!)
      .filter(f => !this.known(campaign, f)));
    if (!facts.size) { return []; }
    return campaign.module.actions.flatMap(a => {
      const fact = a.success.find(c => c.kind === 'assert' && c.call.name === 'knows' && facts.has(c.call.args[1] ?? ''));
      if (fact?.kind !== 'assert') { return []; }
      const by = a.success.find(c => c.kind === 'assert' && c.call.name === 'toldBy' && c.call.args[2] === fact.call.args[1]);
      const teller = by?.kind === 'assert' ? by.call.args[1] : undefined;
      const unknown = this.grounds(a.requires).filter(g => !this.known(campaign, g));
      const seen = (campaign.module.observations ?? []).filter(o => o.teaches && unknown.includes(o.teaches) && o.place)
        .map(o => o.place!);
      const at = teller && w.one('at', teller);
      return [{ act: a.id, ...teller ? { teller } : {}, toward: unknown.length ? seen : at ? [at] : [] }];
    });
  }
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
  static heardWays(cands: readonly Candidate[], campaign?: CampaignView, screen?: Pick<Screen, 'exits'>): Set<string> {
    if (!campaign || !screen) { return new Set(); }
    const to = new Map(screen.exits.filter(e => !e.crosses).map(e => [e.id, e.destination.id]));
    const untaken = cands.filter(c => c.kind === 'way' && !c.visited && !c.barred && to.has(c.exit ?? ''));
    const heard = untaken.filter(c => this.heardOnly(campaign, to.get(c.exit!)!));
    return new Set(heard.length < untaken.length ? heard.map(c => c.choice) : []);
  }
  private static known(campaign: CampaignView, fact: string): boolean {
    const w = campaign.world;
    return w.test(ModuleWriter.call('knows', campaign.playerActor ?? 'party', fact));
  }
  // The facts an act asks the one who does it to know.
  private static grounds(p: Predicate): string[] {
    if (p.kind === 'and' || p.kind === 'or') { return [...this.grounds(p.left), ...this.grounds(p.right)]; }
    return p.kind === 'call' && p.name === 'knows' && p.args[0] === 'actor' && p.args[1] ? [p.args[1]] : [];
  }
  // Whether the company could pay what someone asks to join it (people.kyr's recruit: quantity(actor, gold) >= hire):
  // one it cannot pay is not advertised until it can (Companions; OR-8851).
  static affordable(w: World, actor: string, who: string): boolean {
    if (!w.measures('hire')) { return true; }
    return w.number(ModuleWriter.call('hire', who)) <= w.number(ModuleWriter.call('quantity', actor, 'gold'));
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
  // way toward it; once in that town, only to a room that says whose it is (Finnan's house), never the lane he keeps
  // on, which nobody has said (OR-881, OR-10897).
  static toldFrom(campaign: CampaignView, o: Objective, who: string, here: string): string | undefined {
    const at = this.toldAt(campaign, o, who), w = campaign.world;
    if (!at || AimWords.holding(w, at) !== AimWords.holding(w, here)) { return at; }
    const [name] = ObservationText.entity(w, who)?.name.split(', ') ?? [];
    return name && ObservationText.entity(w, at)?.name.includes(name) ? at : undefined;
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
  // Where someone offers healing (services.kyr's offers, serviceOf … healing), whose dressing binds the wounds of
  // whoever lies senseless (FieldResolver): where they stand.
  static healers(campaign: CampaignView): Set<string> {
    const w = campaign.world, call = ModuleWriter.call;
    if (!w.relates('offers') || !w.relates('serviceOf')) { return new Set(); }
    return new Set(w.related('offers').filter(f => w.test(call('serviceOf', f.args[1]!, 'healing')))
      .flatMap(f => w.one('at', f.args[0]!) ?? []));
  }
  // Those of these things that grow (a stand of willow, meadowsweet), where anything does.
  static growing(campaign: CampaignView, things: Iterable<string>): Set<string> {
    const w = campaign.world;
    if (!w.module.relations.some(r => r.name === 'grows')) { return new Set(); }
    return new Set([...things].filter(t => w.test(ModuleWriter.call('grows', t))));
  }
  // Where someone or something keeps, as their author set them (Person … at …: a trader's shop, a priest's shrine),
  // never where they stand now: read once for each module.
  private static readonly keeps = new WeakMap<object, Map<string, string>>();
  static kept(module: CampaignView['module'], id: string): string | undefined {
    let at = this.keeps.get(module);
    if (!at) {
      at = new Map(module.initial.flatMap(c => c.kind === 'assert' && c.call.name === 'at'
        ? [[c.call.args[0]!, c.call.args[1]!] as const] : []));
      this.keeps.set(module, at);
    }
    return at.get(id);
  }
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
}
