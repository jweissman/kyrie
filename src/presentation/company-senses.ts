import type { Campaign } from '../campaign/campaign';
import { ModuleWriter, ObservationText, type Entity, type Objective, type Observation, type Operator, type Predicate,
  type World } from 'kyr-lang';
import type { PassageModel } from '../ui/passage-model';
import { AimWords } from './aim-words';
import type { CardTable } from '../ui/screen-types';

// What the company perceives of itself and of what is about it, for the narrator and the glance's perception (OR-741,
// the knowledge door's slice of narration and perception): a part of the one door (see Knowing), read of the world
// here and nowhere else in those parts. It tells
// - what the one who plays is capable of (a skill, a perk, a gift), which sets how far the company perceives;
// - where those it could perceive along its ways stand, and the ways on as the company would find them;
// - whom the company knows by name, and how it names them;
// - which of the company, awake, brings what a sight wants noticing;
// - which things perceived are growing things;
// - what each observation is, as its author wrote it (its aspect, anchor, what it teaches and who would notice it);
// - who, standing somewhere, would be a danger were the company there (a danger perceived off along a way).
export class CompanySenses {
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
  // Who standing at a place would be a danger were the company there (the Atlas's danger perceived off along a way: a
  // ranger's reach, data/rules/atlas.mercy): those an act that begins a fight (one whose resolution is a combat with
  // one of its parameters: the shared rules' attack) could be done against, its author's condition holding with the
  // company as its actor and that place as its site, the company's being there and in reach aside. Read from what the
  // world would do, never from a name, a role or a kind, as Companions reads who could join; kept for each world as
  // it stands, by place, and asked only of the places the company's ways reach.
  private static readonly perils = new WeakMap<object, Map<string, string[]>>();
  static dangers(campaign: Campaign, place: string): string[] {
    const w = campaign.world, actor = campaign.playerActor;
    if (!actor) { return []; }
    const kept = this.perils.get(w) ?? this.perils.set(w, new Map()).get(w)!, known = kept.get(place);
    if (known) { return known; }
    const fights = this.fights(campaign), ours = new Set(w.relates('travelsWith')
      ? w.related('travelsWith').filter(r => r.args[1] === actor).map(r => r.args[0]!) : []);
    const who = (this.inhabiting(campaign).get(place) ?? []).filter(g => g !== actor && !ours.has(g)
      && fights.some(f => w.test(f.requires, { actor, [f.opponent]: g, site: place })));
    kept.set(place, who);
    return who;
  }
  // Where each of the world's inhabitants stands, by place: for each world as it stands.
  private static readonly inhabited = new WeakMap<object, Map<string, string[]>>();
  private static inhabiting(campaign: Campaign): Map<string, string[]> {
    const w = campaign.world, kept = this.inhabited.get(w);
    if (kept) { return kept; }
    const at = this.standing(campaign, Object.keys(campaign.readout.inhabitants));
    this.inhabited.set(w, at);
    return at;
  }
  // The acts that begin a fight, each with the parameter fought and its condition, the company's being there aside:
  // read once for each module.
  private static readonly fought = new WeakMap<object, { opponent: string; requires: Predicate }[]>();
  private static fights(campaign: Campaign): { opponent: string; requires: Predicate }[] {
    const module = campaign.module, kept = this.fought.get(module);
    if (kept) { return kept; }
    const made = [...campaign.schemaList, ...module.actions].flatMap((op: Operator) => {
      const opponent = op.resolve?.name === 'combat' ? op.resolve.args[0] : undefined, parameters = op.parameters ?? [];
      return opponent && parameters.some(p => p.name === opponent) && parameters.some(p => p.name === 'actor')
        ? [{ opponent, requires: this.there(op.requires, opponent) }] : [];
    });
    this.fought.set(module, made);
    return made;
  }
  // A condition with the company's being there and in reach as held (at(actor, site), reaches(actor, opponent)).
  private static there(p: Predicate, opponent: string): Predicate {
    if (p.kind === 'call') {
      const here = (p.name === 'at' && p.args[0] === 'actor' && p.args[1] === 'site')
        || (p.name === 'reaches' && p.args[0] === 'actor' && p.args[1] === opponent);
      return here ? { kind: 'boolean', value: true } : p;
    }
    if (p.kind === 'not') { return { kind: 'not', value: this.there(p.value, opponent) }; }
    return p.kind === 'and' || p.kind === 'or'
      ? { ...p, left: this.there(p.left, opponent), right: this.there(p.right, opponent) } : p;
  }
}
