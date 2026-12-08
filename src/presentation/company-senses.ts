import type { Campaign } from '../campaign/campaign';
import { ModuleWriter, ObservationText, type Entity, type Objective, type Observation, type World } from 'kyr-lang';
import type { PassageModel } from './passage-model';
import { AimWords } from './aim-words';
import type { CardTable } from './screen-types';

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
  // Where the map of the land is to be had (MapEarned): where one who draws maps stands, where the company can pay
  // them (buying), and every library.
  static mapSources(campaign: Campaign, buying: boolean): Set<string> {
    const w = campaign.world;
    const drawers = buying && w.relates('drawsMaps')
      ? w.related('drawsMaps').flatMap(r => w.one('at', r.args[0]!) ?? []) : [];
    const kept = w.relates('library') ? w.related('library').map(r => r.args[0]!) : [];
    return new Set([...drawers, ...kept]);
  }
  // The hand at a card table the company sits at, as it sees it (the arcana's rules keep it: data/rules/arcana.kyr):
  // the tricks each side has taken, the dealer's leader face up, the company's own, and the cards it carries.
  static table(campaign: Campaign, id: string): CardTable | undefined {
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
  static persona(campaign: Campaign, member: string, words: readonly string[]): Record<string, number> | undefined {
    const w = campaign.world;
    if (!w.measures('persona')) { return undefined; }
    const held = Object.fromEntries(words.map(a => [a, w.number(ModuleWriter.call('persona', member, `persona_${a}`))]));
    return Object.values(held).every(v => v > 0) ? held : undefined;
  }
  static capable(campaign: Campaign, actor: string, capability: string): boolean {
    const w = campaign.world;
    return w.relates('capable') && w.test(ModuleWriter.call('capable', actor, capability));
  }
  // Where each of these stands, by place: a few lookups, not every fact of where everyone is.
  static standing(campaign: Campaign, who: Iterable<string>): Map<string, string[]> {
    const at = new Map<string, string[]>(), w = campaign.world;
    for (const id of who) { const p = w.one('at', id); if (p) { at.set(p, [...at.get(p) ?? [], id]); } }
    return at;
  }
  // The ways on from each place, as the company would find them (a shut door, a guarded way, one wanting a skill): a
  // model of them made by the caller's own (the ui folder's PassageModel, which this part does not import: the
  // folders' cycle, test/small/cycles).
  static passages(campaign: Campaign, model: new (world: World, actor: string, byId: Map<string, Entity>) =>
    PassageModel): PassageModel | undefined {
    const actor = campaign.playerActor;
    return actor ? new model(campaign.world, actor, new Map(campaign.module.entities.map(e => [e.id, e]))) : undefined;
  }
  // Whether the company knows someone (has met them and been told their name), and how it names them.
  static acquainted(campaign: Campaign, who: string): boolean {
    const w = campaign.world;
    return w.relates('acquainted') && w.test(ModuleWriter.call('acquainted', who, campaign.playerActor ?? 'party'));
  }
  // Where an aim's words say someone is found, where it says them as a stranger, by who and where they are ("Find
  // Ianto, the fuel boatman at Reedbridge": AimWords), the place the company was told of; else nowhere (OR-950).
  static toldAt(campaign: Campaign, o: Objective, who: string): string | undefined {
    return AimWords.strangers(campaign.world, o).includes(who) ? AimWords.whereabouts(campaign.world, who)[0]
      : undefined;
  }
  // Whether someone is the company's own family (kin: the drover's son's mother), known before the life's first day.
  static family(campaign: Campaign, who: string): boolean {
    const w = campaign.world;
    return w.relates('kin') && w.test(ModuleWriter.call('kin', campaign.playerActor ?? 'party', who));
  }
  static label(campaign: Campaign, who: string): string { return ObservationText.label(campaign.world, who); }
  // The one of the company, awake, who brings what a sight wants noticing (see Narrator.noticed): a companion and a
  // member, never a traveller of the country not yet joined.
  static noticer(campaign: Campaign, brings: string): string | undefined {
    const w = campaign.world, company = campaign.playerActor;
    const known = new Set(w.module.relations.map(r => r.name));
    if (!company || !known.has('companion') || !known.has('memberOf')) { return undefined; }
    return w.related('brings').find(r => r.args[1] === brings && w.test(ModuleWriter.call('companion', r.args[0]!))
      && w.test(ModuleWriter.call('memberOf', r.args[0]!, company)) && w.test(ModuleWriter.call('awake', r.args[0]!)))
      ?.args[0];
  }
  // Whether one of the company has their wounds bound where they lie (care.kyr's woundsBound; OR-6020).
  static bound(campaign: Campaign, member: string): boolean {
    const w = campaign.world;
    return w.relates('woundsBound') && w.test(ModuleWriter.call('woundsBound', member));
  }
  // Where someone offers healing (services.kyr's offers, serviceOf … healing), whose dressing binds the wounds of
  // whoever lies senseless (FieldResolver): where they stand.
  // What the company holds, where the world keeps a purse.
  static purse(campaign: Campaign): number | undefined {
    const w = campaign.world;
    return w.measures('quantity') ? w.number(ModuleWriter.call('quantity', campaign.playerActor ?? 'party', 'gold'))
      : undefined;
  }
  // purse: only those whose fee the company can pay, where the purse is weighed.
  static healers(campaign: Campaign, purse?: number): Set<string> {
    const w = campaign.world;
    if (!w.relates('offers') || !w.relates('serviceOf')) { return new Set(); }
    return new Set(w.related('offers').filter(f => this.serves(campaign, f.args[1]!, ['healing'], purse))
      .flatMap(f => w.one('at', f.args[0]!) ?? []));
  }
  // Whether someone offers healing or a bed (services.kyr's healing, lodging) for what the purse holds, by who they
  // are.
  // bed: a bed counts, not healing alone.
  static helps(campaign: Campaign, who: string, at: { purse?: number; bed: boolean }): boolean {
    const w = campaign.world, kinds = at.bed ? ['healing', 'lodging'] : ['healing'];
    return w.relates('offers') && w.relates('serviceOf') && w.related('offers')
      .some(f => f.args[0] === who && this.serves(campaign, f.args[1]!, kinds, at.purse));
  }
  private static serves(campaign: Campaign, service: string, kinds: string[], purse?: number): boolean {
    const w = campaign.world, call = ModuleWriter.call;
    return kinds.some(kind => w.test(call('serviceOf', service, kind)))
      && (purse === undefined || !w.measures('fee') || w.number(call('fee', service)) <= purse);
  }
  // Those of these things that grow (a stand of willow, meadowsweet), where anything does.
  static growing(campaign: Campaign, things: Iterable<string>): Set<string> {
    const w = campaign.world;
    if (!w.module.relations.some(r => r.name === 'grows')) { return new Set(); }
    return new Set([...things].filter(t => w.test(ModuleWriter.call('grows', t))));
  }
  // Where someone or something keeps, as their author set them (Person … at …: a trader's shop, a priest's shrine),
  // never where they stand now: read once for each module.
  private static readonly keeps = new WeakMap<object, Map<string, string>>();
  static kept(module: Campaign['module'], id: string): string | undefined {
    let at = this.keeps.get(module);
    if (!at) {
      at = new Map(module.initial.flatMap(c => c.kind === 'assert' && c.call.name === 'at'
        ? [[c.call.args[0]!, c.call.args[1]!] as const] : []));
      this.keeps.set(module, at);
    }
    return at.get(id);
  }
  // Each observation as its author wrote it, by its id: read once for each module.
  private static readonly cached = new WeakMap<Campaign['module'], Map<string, Observation>>();
  static observations(campaign: Campaign): Map<string, Observation> {
    let defs = this.cached.get(campaign.module);
    if (!defs) {
      defs = new Map((campaign.module.observations ?? []).map(o => [o.id, o]));
      this.cached.set(campaign.module, defs);
    }
    return defs;
  }
}
