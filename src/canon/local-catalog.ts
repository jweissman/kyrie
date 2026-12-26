import { Canon } from './canon';
import type { Ancestry, CharacterClass, Homeland, ItemKind, Species } from '../rules/catalog-schema';
import { parseAbility, type KindsMade, type LocalCallingSpec, type LocalKindSpec, type LocalPeopleSpec,
  type LocalSpeciesSpec } from 'kyr-lang';
import { CatalogFields } from './catalog-fields';
import { ActorValues } from '../rules/actor-values';
import { FantasyVerbs } from './fantasy-verbs';
import { ModuleKinds, type LocalCatalog } from '../rules/module-kinds';

export class LocalKinds {
  static readonly categories: ItemKind['category'][] = ['weapon', 'armor', 'tool', 'gear', 'consumable', 'equipment',
    'treasure', 'document'];
  // Each a table never written in place: a kind joining makes a new one, so that a fork (one for every file read)
  // holds the same tables and copies none (OR-7850).
  constructor(private items: Readonly<Record<string, ItemKind & { mass?: number }>> = {},
    private species: Readonly<Record<string, Species>> = {}, private peoples: Readonly<Record<string, Ancestry>> = {},
    private callings: Readonly<Record<string, CharacterClass>> = {}) {}
  fork(): LocalKinds { return new LocalKinds(this.items, this.species, this.peoples, this.callings); }
  kind(id: string): ItemKind | undefined {
    const name = Canon.resolve('items', id);
    return this.items[name] ?? Canon.item(name);
  }
  item(module: string, spec: LocalKindSpec, capabilities: ReadonlySet<string> = new Set()):
    ItemKind & { mass?: number } {
    const like = spec.base.like ? this.kind(spec.base.like) : undefined;
    if (spec.base.like && !like) { throw new Error(`Kind ${spec.id} is like ${spec.base.like}, which is no kind of item`); }
    const category = (spec.base.category ?? like?.category) as ItemKind['category'] | undefined;
    if (!category || !LocalKinds.categories.includes(category)) {
      const kinds = LocalKinds.categories.join(', ');
      throw new Error(`Kind ${spec.id} is ${spec.base.category ?? '?'}: a kind of item is one of ${kinds}`);
    }
    if (spec.grants && !Canon.skills[spec.grants] && !capabilities.has(spec.grants)) {
      throw new Error(`Kind ${spec.id} is granting ${spec.grants}, which is no skill nor a capability of the module's`);
    }
    if (spec.slot && ![...Object.values(Canon.items), ...Object.values(this.items)].some(i => i.slot === spec.slot)) {
      throw new Error(`Kind ${spec.id} is worn as ${spec.slot}, where nothing of the catalog is worn`);
    }
    if (spec.use) { this.usable(spec, category); }
    const inherited: Partial<ItemKind> = { ...like, ...spec.grants ? { grants: { skill: spec.grants } } : {},
      ...spec.slot ? { slot: spec.slot } : {}, ...spec.use ? { use: spec.use } : {} };
    delete inherited.source;
    if (spec.grants) { delete inherited.tool; delete inherited.aids; }
    return { ...inherited, name: spec.name, category, description: spec.description ?? like?.description ?? spec.name,
      ...spec.worth !== undefined ? { value: spec.worth } : {}, ...spec.mass !== undefined ? { mass: spec.mass } : {},
      source: { kyr: true, notes: `Declared by the module ${module}.` } } as ItemKind & { mass?: number };
  }
  private usable(spec: LocalKindSpec, category: ItemKind['category']) {
    if (category !== 'consumable') { throw new Error(`Kind ${spec.id} is using: what is used up is consumable, not ${category}`); }
    try { parseAbility(spec.id, spec.name, spec.use!, FantasyVerbs.resolve); } catch (error) {
      throw new Error(`Kind ${spec.id} is using "${spec.use}", which the effect language does not read: ${(error as Error).message}`);
    }
  }
  speciesKind(module: string, spec: LocalSpeciesSpec): Species {
    const name = Canon.resolve('species', spec.like), body = this.species[name] ?? Canon.species[name];
    if (!body && !Canon.isBody(spec.like)) { throw new Error(`Species ${spec.id} is like ${spec.like}, which is no species`); }
    const base = body ?? Canon.creature(spec.like);
    // Its own description is its looks (OR-2429): merged over its model (Canon.creature), the model's looks had been
    // said of it, a sweeping-engine like a rat told as "a brown rat of the barns".
    return { name: spec.name, description: spec.description ?? base.description,
      ...spec.description ? { looks: spec.description } : {}, variantOf: spec.like,
      ...spec.temperament ? { temperament: spec.temperament } : {},
      ...spec.habitats ? { habitats: spec.habitats } : {},
      source: { kyr: true, notes: `Declared by the module ${module}.` } };
  }
  // A people of the module's own (OR-8713), made the shape ancestries.json gives, each name it uses the catalog's.
  people(module: string, spec: LocalPeopleSpec): Ancestry {
    LocalKinds.known(spec, 'quality', Object.keys(spec.qualities), q => (ActorValues.attributes as string[]).includes(q));
    LocalKinds.known(spec, 'trait', [...spec.grants, ...spec.never], t => Object.hasOwn(Canon.traits, t));
    LocalKinds.known(spec, 'ability', spec.teaches, a => Object.hasOwn(Canon.abilities, Canon.resolve('abilities', a)));
    LocalKinds.known(spec, 'calling', spec.callings, c => this.isCalling(c));
    LocalKinds.known(spec, 'homeland', spec.homeland ? [spec.homeland] : [],
      h => CatalogFields.homelands.includes(h as Homeland));
    return { name: spec.name, description: spec.description ?? spec.name, nameGroup: spec.nameGroup ?? 'hero',
      classes: [...spec.callings], ...spec.playable ? { playable: true } : {},
      ...spec.homeland ? { homeland: spec.homeland as Homeland } : {},
      attributes: { ...spec.qualities }, traits: [...spec.grants],
      ...spec.never.length ? { forbiddenTraits: [...spec.never] } : {},
      ...spec.teaches.length ? { techniques: [...spec.teaches] } : {},
      source: { kyr: true, notes: `Declared by the module ${module}.` } };
  }
  private static known(spec: LocalPeopleSpec | LocalCallingSpec, what: string, ids: string[],
    known: (id: string) => boolean) {
    const unknown = ids.find(id => !known(id));
    if (unknown) { throw new Error(`${'like' in spec ? 'Calling' : 'People'} ${spec.id}: ${unknown} is no ${what}`); }
  }
  // A calling the catalog has, or one a module declared before (a people may take up its module's own).
  private isCalling(id: string): boolean {
    return Object.hasOwn(this.callings, id) || Object.hasOwn(Canon.classes, Canon.resolve('classes', id));
  }
  // What a calling is not given by the one it is like: the encyclopedia's words of it, whether it is playable, and the
  // standing it is the own calling of (one like the commoner's is not the commoner's standing's: OR-8850).
  private static readonly unlike = ['life', 'defined', 'becomes', 'regard', 'gather', 'paid', 'practice', 'playable',
    'standing'];
  // A calling of the module's own (OR-8713), made from the one it is like: its hit die, arms, armour and slots that
  // one's, its qualities and techniques laid over, its encyclopedia's prose not inherited. Kept as it is made, so a
  // people declared after it in the module may take it up.
  calling(module: string, spec: LocalCallingSpec): CharacterClass {
    const like = this.callings[spec.like] ?? Canon.classes[Canon.resolve('classes', spec.like)];
    if (!like) { throw new Error(`Calling ${spec.id} is like ${spec.like}, which is no calling`); }
    if (Object.hasOwn(Canon.classes, spec.id)) {
      throw new Error(`The calling ${spec.id} is already in the catalog; give yours another name, or make it like ${spec.id}`);
    }
    LocalKinds.known(spec, 'quality', Object.keys(spec.qualities), q => (ActorValues.attributes as string[]).includes(q));
    const taught = [...spec.teaches, ...spec.levels.flatMap(l => l.teaches)];
    LocalKinds.known(spec, 'ability', taught, a => Object.hasOwn(Canon.abilities, Canon.resolve('abilities', a)));
    const made = Object.fromEntries(Object.entries(like).filter(([k]) => !LocalKinds.unlike.includes(k)));
    const attributes = { ...like.attributes };
    for (const [q, by] of Object.entries(spec.qualities)) {
      attributes[q as keyof typeof attributes] = (attributes[q as keyof typeof attributes] ?? 0) + by;
    }
    const features = [...like.features ?? [], ...spec.levels.map(l => ({ level: l.level, abilities: [...l.teaches] }))];
    const calling = { ...made, name: spec.name, description: spec.description ?? spec.name, attributes,
      abilities: [...new Set([...like.abilities, ...spec.teaches])], ...features.length ? { features } : {},
      ...spec.playable ? { playable: true } : {}, source: { kyr: true, notes: `Declared by the module ${module}.` } } as CharacterClass;
    this.callings = { ...this.callings, [spec.id]: Object.freeze(calling) };
    return calling;
  }
  install(made: LocalCatalog | KindsMade | undefined, allowShadow = true): void {
    const catalog = made as LocalCatalog | undefined;
    for (const [id, item] of Object.entries(catalog?.items ?? {})) {
      const prior = this.items[id] ?? Canon.items[id];
      if (prior && !this.items[id]) {
        throw new Error(`The kind of item ${id} is already in the catalog; give yours another name, or make it like ${id}`);
      }
      if (prior && ModuleKinds.differs(prior, item) && !allowShadow) {
        throw new Error(`The kind of item ${id} is declared differently by two modules`);
      }
      if (!prior || ModuleKinds.differs(prior, item)) {
        this.items = { ...this.items, [id]: Object.freeze(item) };
      }
    }
    for (const [id, species] of Object.entries(catalog?.species ?? {})) {
      const prior = this.species[id] ?? Canon.species[id];
      if (prior && !this.species[id]) {
        throw new Error(`The species ${id} is already in the catalog; give yours another name, or make it like ${id}`);
      }
      if (prior && ModuleKinds.differs(prior, species) && !allowShadow) {
        throw new Error(`The species ${id} is declared differently by two modules`);
      }
      if (!prior || ModuleKinds.differs(prior, species)) {
        this.species = { ...this.species, [id]: Object.freeze(species) };
      }
    }
    for (const [id, people] of Object.entries(catalog?.peoples ?? {})) {
      const prior = this.peoples[id] ?? Canon.ancestries[id];
      if (prior && !this.peoples[id]) { throw new Error(`The people ${id} is already in the catalog; give yours another name`); }
      if (prior && ModuleKinds.differs(prior, people) && !allowShadow) {
        throw new Error(`The people ${id} is declared differently by two modules`);
      }
      if (!prior || ModuleKinds.differs(prior, people)) {
        this.peoples = { ...this.peoples, [id]: Object.freeze(people) };
      }
    }
    for (const [id, calling] of Object.entries(catalog?.callings ?? {})) {
      if (Canon.classes[id]) { throw new Error(`The calling ${id} is already in the catalog; give yours another name`); }
      const prior = this.callings[id];
      if (prior && ModuleKinds.differs(prior, calling) && !allowShadow) {
        throw new Error(`The calling ${id} is declared differently by two modules`);
      }
      if (!prior || ModuleKinds.differs(prior, calling)) {
        this.callings = { ...this.callings, [id]: Object.freeze(calling) };
      }
    }
  }
  signature(name: string): string | undefined {
    const item = this.items[name], species = this.species[name];
    if (!item && !species) { return Canon.item(name) || Canon.species[name] || Canon.isBody(name) ? undefined : ''; }
    return `${item ? JSON.stringify(item, (_key, value) => _key === 'source' ? undefined : value) : ''}\u0000`
      + `${species ? JSON.stringify(species, (_key, value) => _key === 'source' ? undefined : value) : ''}`;
  }
  fingerprint(): string {
    return JSON.stringify({ items: Object.keys(this.items).sort(), species: Object.keys(this.species).sort(),
      ...Object.keys(this.peoples).length ? { peoples: Object.keys(this.peoples).sort() } : {},
      ...Object.keys(this.callings).length ? { callings: Object.keys(this.callings).sort() } : {} });
  }
  local(id: string): boolean { return Object.hasOwn(this.items, id); }
}
