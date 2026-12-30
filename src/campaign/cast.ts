import type { ItemCatalog } from '../item-catalog';
import { BandNoun } from '../rules/band-noun';
import { Counted } from '../counted';
import { ProperNames } from '../rules/proper-names';
import { Overlays } from '../overlays';
import { WorldConstructs, Makings, ModuleWriter, type Module, type Person } from 'kyr-lang';
import { Content, type CreatureGenerationContext } from '../content';
import { CharacterFacts } from '../rules/character-facts';

export type Provenance = Record<string, 'authored' | 'generated' | 'default'>;
export interface CastMember { id: string; context: CreatureGenerationContext; gold: number; provenance?: Provenance }

// Who the people of a module are. Authored fields win, generated fields fill what the author left open, defaults fill
// the rest; each field records where it came from. A generator may only contribute fields a person actually has.
export class Cast {
  static readonly fields = ['raceId', 'classId', 'level', 'backgroundId', 'professionId', 'traits', 'gear', 'aspect',
    'template', 'variations'] as const;
  static person(catalog: ItemCatalog, p: Person, generated: Record<string, unknown> = {},
    conflicts: string[] = []): CastMember {
    for (const key of Object.keys(generated)) {
      if (!['name', 'parameters', 'role', 'count'].includes(key) && !(this.fields as readonly string[]).includes(key)) {
        throw new Error(`Generated casting for ${p.id} sets ${key}, which is not a field of a person`);
      }
    }
    const authored = new Set(p.authored ?? []);
    Cast.body(catalog, p, authored);
    const context: Record<string, unknown> = { name: typeof generated.name === 'string' ? generated.name : p.name };
    const provenance: Provenance = { name: typeof generated.name === 'string' ? 'generated' : 'authored' };
    for (const field of this.fields) {
      const mine = (p as unknown as Record<string, unknown>)[field], theirs = generated[field];
      if (authored.has(field)) {
        context[field] = mine; provenance[field] = 'authored';
        if (theirs !== undefined && theirs !== mine) {
          conflicts.push(`${p.id}.${field}: generated ${String(theirs)} ignored; authored ${String(mine)} kept`);
        }
      } else if (theirs != null) { context[field] = theirs; provenance[field] = 'generated'; }
      else if (mine !== undefined) { context[field] = mine; provenance[field] = 'default'; }
    }
    // A people drawn for them that cannot follow the calling written for them gives way to it, as an author's field
    // wins: the walk's curate, drawn of an elf country's people, could not be a cleric (CI on the integration branch).
    const ancestry = CharacterFacts.given.ancestries()[context.raceId as string];
    if (provenance.raceId === 'generated' && authored.has('classId') && ancestry
      && !ancestry.classes.includes(context.classId as string)) {
      context.raceId = (p as unknown as Record<string, unknown>).raceId ?? 'human'; provenance.raceId = 'default';
    }
    // The persona words the author gave them, over what the person template draws (OR-7445).
    if (p.persona) { context.persona = p.persona; provenance.persona = 'authored'; }
    // People of a module are Orsino NPCs: they prepare spells rather than choosing them as a player character does.
    context.prepared = true;
    // Creature constraints: generation may fill them in (a scenario's terrain or body); authored ones win. A species
    // generation chose from the catalog (a den's owlbear) is the creature itself: the author's open constraints ("a
    // creature of the terrain") are met by it.
    const offered = Object.entries((generated.parameters ?? {}) as Record<string, unknown>)
      .filter(([, v]) => v != null);
    const parameters = { ...Object.fromEntries(offered), ...p.creature } as Record<string, unknown>;
    const chosen = typeof generated.raceId === 'string' && catalog.isSpecies(generated.raceId);
    if (Object.keys(parameters).length && !chosen) {
      Object.assign(context, Cast.creature(p.id, parameters, context));
      provenance.raceId = p.creature ? 'authored' : 'generated';
    }
    return { id: `${p.id}_person`, context: context as CreatureGenerationContext, gold: 0, provenance };
  }
  // What `Device` and `Species` claim (OR-4910): a device is one the catalog keeps (data/catalog/devices.json), set
  // where it stands and never a creature; a creature is never written as one. A claim the catalog denies is refused.
  private static body(catalog: ItemCatalog, p: Person, authored: Set<string>) {
    const device = !!p.raceId && catalog.isBody(p.raceId) && !catalog.isSpecies(p.raceId);
    if (!authored.has('raceId') || !p.raceId || !!p.device === device) { return; }
    throw new Error(p.device ? `${p.id}: Device ${p.raceId}, but the catalog keeps no such device; write Species ${p.raceId}`
      : `${p.id}: Species ${p.raceId}, but a ${p.raceId} is a device, not a creature; write Device ${p.raceId}`);
  }
  // What an author's Creature words mean, on the one way a creature is made (its kind and its variations): a body is
  // the kind; a dragon's lineage and maturity, a golem's material and an adaptation are variations (Deem's creature
  // grammar, which once read them, is retired). A terrain alone, with no kind, is not a creature.
  static creature(id: string, words: Record<string, unknown>, context: Record<string, unknown>) {
    const lineage = Cast.said(words, 'lineage'), maturity = Cast.said(words, 'maturity');
    const material = Cast.said(words, 'material');
    const variations = [lineage && `${lineage}_lineage`, maturity && Cast.ages[maturity], material,
      Cast.said(words, 'adaptation')].filter((v): v is string => !!v);
    const raceId = Cast.said(words, 'body') ?? (context.raceId as string | undefined)
      ?? (lineage || maturity ? 'dragon' : material ? 'golem' : undefined);
    if (!raceId) { throw new Error(`${id}: a creature is of a kind (Species, or Creature body)`); }
    const had = context.variations as string[] | undefined ?? [];
    return { raceId, ...variations.length ? { variations: [...new Set([...had, ...variations])] } : {} };
  }
  // A dragon's age in Orsino's words, as the ages a creature can be.
  private static readonly ages: Record<string, string> = { wyrmling: 'young', young: 'young', ancient: 'elder' };
  private static said(words: Record<string, unknown>, key: string): string | undefined {
    const v = words[key];
    return typeof v === 'string' && !['any', 'none'].includes(v) ? v : undefined;
  }
  // Every creature of a person's group: one unless the person Numbers more. Each has its own identity and draws.
  static group(catalog: ItemCatalog, p: Person, generated: Record<string, unknown> = {},
    conflicts: string[] = []): CastMember[] {
    // How many: as the author numbered them, else as generation cast them (a den's one bear or two wolves), else one.
    const first = this.person(catalog, p, generated, conflicts);
    const count = p.count ?? (typeof generated.count === 'number' ? generated.count : 1);
    if (p.names && p.names.length !== count) { throw new Error(`${p.id}: Called names ${p.names.length} of ${count}`); }
    if (count === 1) { return [this.alone(catalog, p, generated, first)]; }
    return Array.from({ length: count }, (_, i) => ({ ...structuredClone(first), id: i ? `${first.id}_${i + 1}` : first.id,
      context: { ...structuredClone(first.context), name: p.names?.[i] ?? this.numbered(catalog, p, generated, i) } }));
  }
  // One drawn for a place, called there by no more than its kind ("the drake"), has its own name where its kind thinks;
  // one an author wrote is called as they called it.
  private static alone(catalog: ItemCatalog, p: Person, generated: Record<string, unknown>,
    one: CastMember): CastMember {
    const kind = generated.raceId as string | undefined;
    if (!kind || !ProperNames.borne(catalog, kind)) { return one; }
    if (!ProperNames.unnamed(catalog, kind, one.context.name)) { return one; }
    return { ...one, context: { ...one.context, name: ProperNames.ofBand(catalog, kind, p.id, 0) } };
  }
  // A band's kind: what its author wrote, else what was drawn for it.
  private static kind(p: Person, generated: Record<string, unknown>): string | undefined {
    return p.authored?.includes('raceId') ? p.raceId : (generated.raceId as string | undefined) ?? p.raceId;
  }
  // Members of a group no one has named are told apart by their role and number ("Cave spider 2"), or, when the
  // role describes the whole group ("a sow bear and her grown cub"), by their kind ("Bear 2"). Of a kind that thinks,
  // each by a name of its own (ProperNames).
  private static numbered(catalog: ItemCatalog, p: Person, generated: Record<string, unknown>, i: number): string {
    const kind = this.kind(p, generated);
    if (ProperNames.borne(catalog, kind)) { return ProperNames.ofBand(catalog, kind!, p.id, i); }
    const bare = this.one(catalog, p, generated);
    // A group its author named as someone's ("Skell's sons") is told by that name, one by one ("The second of Skell's
    // sons"), not by its kind: the barge's fight had been "Human 1", "Human 2" (CO-14).
    if (bare.of && i < Counted.ordinals.length) { return `The ${Counted.ordinals[i]} of ${p.name}`; }
    return `${bare.word.charAt(0).toUpperCase()}${bare.word.slice(1)} ${i + 1}`;
  }
  // What a band's members are numbered by, for whoever tells of one of them (BandNames): none where they are not.
  static called(catalog: ItemCatalog, p: Person, generated: Record<string, unknown> = {}): string | undefined {
    const count = p.count ?? (typeof generated.count === 'number' ? generated.count : 1);
    if (count === 1 || p.names) { return undefined; }
    const { of, word } = this.one(catalog, p, generated);
    return of ? undefined : word;
  }
  // The word for one of them: the role; or, where it says more than one can be called by, one of the band by its name
  // ("two footpads": the footpad), or a beast's kind; and whether the group is named as someone's, or by a word for
  // all of it alone ("the gate-watch"), and so told one by one by that name. A people is nobody's name (the owner, 28
  // December: two thieves on the road had been "Human 1" and "Human 2").
  private static one(catalog: ItemCatalog, p: Person, generated: Record<string, unknown>):
    { word: string; of: boolean } {
    const role = typeof generated.role === 'string' ? generated.role : p.role;
    const folk = Content.playableRaces.includes(p.raceId ?? ''), species = Content.race(catalog, p.raceId ?? '')?.name;
    const unusable = !role || / and |,/.test(role) || role.split(' ').length > 3 || BandNoun.counted(role);
    const noun = folk ? BandNoun.one(p.name) : undefined;
    // A role that is all of them is each of them by its one ("rats": "Rat 2", never "Rats 2", OR-12526).
    const kind = unusable ? noun ?? species ?? p.name : Counted.several(role!) ? BandNoun.one(role!) ?? role! : role!;
    return { word: kind === noun ? noun : kind.replace(/^(a|an|the) /i, '').toLowerCase(), of: unusable && (/\w['’]s /.test(p.name) || folk && !noun) };
  }
  // What a profession means for a person in the world: what they offer, and where they spend their day.
  static professions(module: Module, people: Person[], catalog: ItemCatalog) {
    for (const p of people) {
      const id = p.professionId;
      if (!id || !Overlays.has(id, 'profession')) { continue; }
      const o = Overlays.get(id);
      // An authored offer of the same kind replaces the profession's default, including after a writer round trip.
      const own = new Set((p.offers ?? []).map(x => x.kind));
      const offers = (o.offers ?? []).filter(x => !own.has(x.kind)
        && !module.entities.some(e => e.id === `${p.id}_${x.kind}` && e.type === 'service'));
      if (offers.length && module.relations.some(r => r.name === 'offers')) {
        WorldConstructs.offers(module, { id: p.id, ...p.place ? { place: p.place } : {}, offers },
          kind => catalog.find(kind));
      }
      // One who is nowhere keeps no hours anywhere (WPC-04).
      if (o.routine && p.place && !module.pursuits?.some(x => x.actor === p.id && this.trade(x))) {
        (module.pursuits ??= []).push({ id: `${p.id}${this.post}`, actor: p.id, label: o.routine, priority: 1,
          when: { kind: 'boolean', value: true }, target: ModuleWriter.call('at', p.id, p.place) });
      }
    }
  }
  // Whether a goal is the one a profession gives whoever holds it, to be at their post: named by them as they were
  // written, before their world's name was put before theirs.
  static trade(goal: { id: string; actor: string }): boolean {
    return goal.id === `${goal.actor.slice(this.post.length - goal.id.length)}${this.post}`;
  }
  private static readonly post = '_routine';
  // The player's company: an actor whose members are chosen at character creation.
  static company(module: Module) {
    const c = module.company;
    if (!c) { return undefined; }
    const members = Array.from({ length: c.size }, (_, i) => `${c.id}_${i + 1}`);
    if (module.relations.some(r => r.name === 'eats')) {
      module.initial.push({ kind: 'assert', call: ModuleWriter.call('eats', c.id) },
        { kind: 'set', call: ModuleWriter.call('nextMeal', c.id), value: ModuleWriter.number(72) });
    }
    // It sets out rested: it slept the night before it came.
    if (module.relations.some(r => r.name === 'sleeps')) {
      module.initial.push({ kind: 'assert', call: ModuleWriter.call('sleeps', c.id) },
        { kind: 'set', call: ModuleWriter.call('lastSlept', c.id), value: ModuleWriter.number(0) });
    }
    return { actor: { id: c.id, members, player: true, horizon: 4, actions: ['*'], goals: [] },
      creatures: members.map(id => ({ id, context: { level: 1, population: 'pc' as const }, gold: 0 })) };
  }
  // Catalog item kinds referenced by facts exist as canonical entities without a separate declaration.
  static itemKinds(module: Module, catalog: ItemCatalog) {
    const declared = new Set(module.entities.map(e => e.id));
    for (const c of [...module.initial, ...Makings.of(module).flatMap(m => m.changes)]) {
      const kind = c.kind === 'assert' && ['itemKind', 'needs', 'wants'].includes(c.call.name) ? c.call.args[1] : undefined;
      if (kind && catalog.has(kind) && !declared.has(kind)) {
        declared.add(kind); module.entities.push({ id: kind, type: 'itemkind', name: catalog.get(kind).name });
      }
    }
  }
}
