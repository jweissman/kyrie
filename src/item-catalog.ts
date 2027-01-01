import { ActorValues } from './rules/actor-values'; import { Breaking } from './rules/breaking';
import { Conditions } from './ports/conditions';
import { Bestiary } from './ports/bestiary'; import { CatalogPort, type CatalogDomain, type RuntimeItem } from './ports/catalog';
import { Materials } from './ports/materials';
import { Bodies } from './ports/bodies';
import type { Ancestry, HookKey, Hooks, ItemKind, Species, Statistics } from './rules/catalog-schema';
import { Creatures } from './ports/creatures';
import type { Defense } from './rules/defenses';
import { StatExpressions } from './rules/stat-expressions';
import { Caches, ItemNames, parseAbility, type ArenaAbility, type Effect, type KindsMade } from 'kyr-lang';
import { EffectShadows } from './ports/effects';
import { ModifierSet, type Modifiers } from './rules/modifiers';
import type { WeaponProfile } from './rules/fighting';
import type { Attribute, Creature, ItemInstance } from './creature';
import { CreatureVariants } from './creature-variants';
export type ItemDefinition = RuntimeItem;
export interface BodyStatistics {
  alignment?: import('./rules/catalog-schema').Alignment;
  kind?: string;
  type?: string;
  actions?: number;
  temperament?: string;
  hitDice?: string;
  hitPointGrowth?: number;
  saves?: Statistics['saves'];
  attackBonus?: number;
  defenses?: Defense[];
}
// A shield on the arm that a blow can break: what it has left, and had as it was taken up, and what its bearer's things
// give them without it.
export interface Bearing {
  id: string; name: string; hardness: number; hits: number; had: number; without: Modifiers;
}
export interface Equipment {
  carried?: Modifiers;
  skills?: string[];
  modifiers: Modifiers; hooks: Hooks; weapon: WeaponProfile; armorAc: number;
  // The worn armour's type (metal, leather, cloth), for a perk that holds only in it (a guard: data/rules/perks.mercy).
  armor?: { type?: string };
  // Its body's natural armour, its hide, beside what it wears (see Statistics.hide).
  hide?: number;
  // How much harder to hit the shield on its arm makes it, for what a guard is worth behind one (Defend's barrier).
  shield?: number;
  // That shield itself, where it can be broken (Shields).
  bearing?: Bearing;
  // What it wears that takes the whole of one blow and is gone (Shields.spares).
  spares?: { id: string; name: string };
  // A person's own natural weapons, beside what they hold (a lizardfolk's bite: Ancestry.natural).
  bodied?: WeaponProfile[];
  // Resolved by the campaign's catalog; null explicitly means no species body.
  body: BodyStatistics | null;
  // A kind's natural attacks in a round, each its own weapon (a dragon's claw, claw and bite; see Species).
  routine?: WeaponProfile[];
}
type Frozen = Readonly<Record<string, ItemDefinition>>;

// The kinds of thing one campaign knows (the compilation-context review's slice 2, AR-02): the catalog's own, and the
// kinds its modules declared for themselves (module.catalog), made once when the campaign's kinds are known and
// shared by reference, frozen, never copied as they are read. Every reader is handed the campaign's (Campaign.catalog,
// CreatureStore.catalog), or the catalog's alone where nothing of a campaign's is (ItemCatalog.canon: a tool, a spec);
// none asks the process which campaign is in play, so two campaigns that give one name two kinds each read their own.
export class CatalogContext {
  // The catalog's own, as the setting lowered them, before any module's kind joined them (the installation's, read
  // when first asked, again only of another), and the catalog of the catalog's alone.
  private static built?: { of: CatalogDomain; base: Frozen; canon: CatalogContext };
  private static get base(): Frozen { return this.ownKinds().base; }
  static get canon(): CatalogContext { return this.ownKinds().canon; }
  private static ownKinds(): { of: CatalogDomain; base: Frozen; canon: CatalogContext } {
    const of = CatalogPort.domain;
    if (this.built?.of !== of) {
      const base = CatalogContext.frozen(of.items());
      this.built = { of, base, canon: undefined as unknown as CatalogContext };
      this.built.canon = new CatalogContext({}, {}, {});
    }
    return this.built;
  }
  private static readonly made = new WeakMap<object, CatalogContext>();
  // A campaign's, from what its modules made of their own kinds: the same made, the same catalog.
  // And the same kinds, joined afresh, the same catalog too: a story taken up in play joins every module's kinds into a
  // new whole (ModuleKinds.merge) of the very kinds there were, and the catalog made new of it had let go every
  // forecast reckoned while the player read, for its rules had a new number (ForecastKeys.rules): some two hundred
  // fights played again on the page that told of the story, half a second of it (OR-11925).
  static of(kinds: KindsMade | undefined): CatalogContext {
    if (!kinds) { return this.canon; }
    const items = (kinds as { items?: Record<string, ItemKind> } | undefined)?.items;
    const species = (kinds as { species?: Record<string, Species> } | undefined)?.species;
    const peoples = (kinds as { peoples?: Record<string, Ancestry> } | undefined)?.peoples;
    if (![items, species, peoples].some(f => f && Object.keys(f).length)) { return this.canon; }
    let catalog = this.made.get(kinds);
    if (!catalog) {
      catalog = this.joinedOf(items ?? {}, species ?? {}, peoples ?? {});
      this.made.set(kinds, catalog);
    }
    return catalog;
  }
  // The catalogs made last, by the ids of all their kinds: the same again where each kind is the very one it was (its
  // object: a kind is frozen) and the installation's catalog is the same.
  private static readonly joined = Caches.make<string, { of: CatalogDomain; catalog: CatalogContext }>({
    name: 'catalogs joined', layer: 'runtime', scope: 'process', weigh: CatalogContext.weight, most: 8 });
  // Its key's words, and its tables of as many ids; the kinds themselves are their modules'.
  private static weight(key: string): number { return 4 * Caches.text(key); }
  private static joinedOf(items: Record<string, ItemKind>, species: Record<string, Species>,
    peoples: Record<string, Ancestry>): CatalogContext {
    const key = [items, species, peoples].map(f => Object.keys(f).join(' ')).join('\u0000');
    const of = CatalogPort.domain, had = this.joined.get(key);
    if (had?.of === of && this.same(had.catalog.itemKinds, items) && this.same(had.catalog.species, species)
      && this.same(had.catalog.peoples, peoples)) { return had.catalog; }
    const catalog = new CatalogContext(
      Object.fromEntries(Object.entries(items).map(([id, i]) => [id, this.runtime(i)])), species, items, peoples);
    this.joined.set(key, { of, catalog });
    return catalog;
  }
  private static same(had: Readonly<Record<string, object>>, now: Record<string, object>): boolean {
    return Object.entries(now).every(([id, kind]) => had[id] === kind);
  }
  // A module's own kinds read among its campaign's (kinds): the campaign's, and the module's in place of any of them
  // it gives another meaning (its installation's own once installed: ModuleNamespace), as the module is assembled.
  static among(kinds: KindsMade | undefined, ...own: (KindsMade | undefined)[]): CatalogContext {
    const given = [kinds, ...own].filter((k): k is KindsMade =>
      [k?.items, k?.species, k?.peoples].some(f => f && Object.keys(f).length));
    if (given.length < 2) { return this.of(given[0]); }
    return this.of({
      items: Object.assign({}, ...given.map(k => k.items ?? {})) as KindsMade['items'],
      species: Object.assign({}, ...given.map(k => k.species ?? {})) as KindsMade['species'],
      peoples: Object.assign({}, ...given.map(k => k.peoples ?? {})) as KindsMade['peoples'],
    });
  }
  // Each kind lowered once, whichever catalogs hold it.
  private static readonly lowered = new WeakMap<object, ItemDefinition>();
  // What the executor reads of a module's own kind of thing (see LocalKinds).
  static runtime(item: ItemKind): ItemDefinition {
    let lowered = this.lowered.get(item);
    if (!lowered) { lowered = this.lower(item); this.lowered.set(item, lowered); }
    return lowered;
  }
  private static lower(item: ItemKind): ItemDefinition {
    return { name: item.name, description: item.description, ...item.value !== undefined ? { value: item.value } : {},
      ...item.mass !== undefined ? { mass: item.mass } : {},
      ...item.carries !== undefined ? { carries: item.carries } : {},
      ...item.category ? { category: item.category } : {},
      ...item.slot ? { slot: item.slot } : {}, ...item.modifiers ? { modifiers: item.modifiers } : {},
      ...item.hooks ? { hooks: item.hooks } : {}, ...item.weapon ? { weapon: item.weapon } : {},
      ...item.armor ? { armor: item.armor } : {}, ...item.use ? { use: item.use } : {},
      ...item.charges !== undefined ? { charges: item.charges } : {},
      ...item.casterLevel !== undefined ? { casterLevel: item.casterLevel } : {},
      ...item.grants?.skill ? { capability: item.grants.skill } : {},
      ...item.grants?.ability ? { ability: item.grants.ability } : {},
      ...item.tool ? { tool: item.tool } : {}, ...item.aids ? { aids: item.aids } : {},
      ...item.serves ? { serves: item.serves } : {}, ...item.charm ? { charm: item.charm } : {} } as ItemDefinition;
  }
  private readonly own: Frozen;
  private readonly species: Readonly<Record<string, Species>>;
  private readonly itemIds: readonly string[];
  private readonly definitionIds: readonly string[];
  private readonly itemKinds: Readonly<Record<string, ItemKind>>;
  private readonly resolvedSpecies = new Map<string, Species>();
  private readonly bodyStatistics = new WeakMap<Species, BodyStatistics>();
  // The campaign's own peoples (a module's People, OR-8713), beside the installation's.
  private readonly peoples: Readonly<Record<string, Ancestry>>;
  private constructor(own: Record<string, ItemDefinition>, species: Record<string, Species>,
    itemKinds: Record<string, ItemKind> = {}, peoples: Record<string, Ancestry> = {}) {
    this.own = CatalogContext.frozen(own);
    this.species = CatalogContext.frozen(species);
    this.peoples = CatalogContext.frozen(peoples);
    this.itemIds = Object.freeze([...new Set([...Object.keys(CatalogContext.base), ...Object.keys(own)])]);
    this.definitionIds = Object.freeze([...new Set([...CatalogPort.domain.itemIds(), ...Object.keys(itemKinds)])]);
    this.itemKinds = CatalogContext.frozen(itemKinds);
    Object.freeze(this);
  }
  // Frozen through, so that what is shared by reference is never changed by whoever reads it.
  private static frozen<T>(x: T): T {
    if (x && typeof x === 'object' && !Object.isFrozen(x)) {
      for (const v of Object.values(x)) { CatalogContext.frozen(v); }
      Object.freeze(x);
    }
    return x;
  }
  // A kind by its id, if it is one.
  find(id: string): ItemDefinition | undefined {
    return Object.hasOwn(this.own, id) ? this.own[id] : Object.hasOwn(CatalogContext.base,
      id) ? CatalogContext.base[id] : id.includes('/') ? CatalogContext.composed(id) : undefined;
  }
  // A base and what varies it (dagger/great/ironglass: see ItemOverlays), lowered once for each installation's catalog
  // (kept by the installation's catalog, so that two campaigns in one process each compose their own).
  private static readonly composedItems = new WeakMap<object, Map<string, ItemDefinition | undefined>>();
  private static composed(id: string): ItemDefinition | undefined {
    const domain = CatalogPort.domain;
    let kept = this.composedItems.get(domain);
    if (!kept) { kept = new Map(); this.composedItems.set(domain, kept); }
    if (!kept.has(id)) {
      const made = domain.item(id);
      kept.set(id, made ? this.frozen(domain.lowered(made)) : undefined);
    }
    return kept.get(id);
  }
  definition(id: string): ItemKind | undefined {
    return this.itemKinds[id] ?? CatalogPort.domain.item(id);
  }
  has(id: string): boolean { return this.find(id) !== undefined; }
  itemId(id: string): string { return CatalogPort.domain.resolve('items', id); }
  get ids(): readonly string[] { return this.itemIds; }
  get definitions(): readonly string[] { return this.definitionIds; }
  // The campaign's own kinds, by id.
  get local(): readonly string[] { return Object.keys(this.own); }
  // A people by its id: the campaign's own, else the installation's; and the campaign's own a life may be begun as.
  ancestry(id: string): Ancestry | undefined {
    return Object.hasOwn(this.peoples, id) ? this.peoples[id] : Creatures.ancestry(id);
  }
  get playablePeoples(): string[] { return Object.keys(this.peoples).filter(id => this.peoples[id]!.playable); }
  localSpecies(id: string): Species | undefined { return this.species[CatalogPort.domain.resolve('species', id)]; }
  isSpecies(id: string): boolean {
    const [base, ...variations] = CatalogPort.domain.resolve('species', id).split('/');
    return !!base && Object.hasOwn(this.species, base) && variations.every(v => CatalogPort.domain.isVariation(v))
      || Bodies.isCreature(id);
  }
  isBody(id: string): boolean { return this.isSpecies(id) || Bodies.isBody(id); }
  creature(id: string, seen: string[] = []): Species {
    const named = CatalogPort.domain.resolve('species', id);
    const cached = this.resolvedSpecies.get(named);
    if (cached) { return cached; }
    if (named.includes('/')) {
      const [base, ...variations] = named.split('/');
      const made = CatalogContext.frozen(Object.hasOwn(this.species, base!)
        ? CatalogPort.domain.vary(base!, this.creature(base!, seen), variations) : Bestiary.creature(named));
      this.resolvedSpecies.set(named, made);
      return made;
    }
    const own = this.species[named];
    if (!own) {
      const made = CatalogContext.frozen(Bestiary.creature(id, seen));
      this.resolvedSpecies.set(named, made);
      return made;
    }
    if (!own.variantOf) { this.resolvedSpecies.set(named, own); return own; }
    if (seen.includes(named)) { throw new Error(`Species variant cycle: ${[...seen, named].join(' > ')}`); }
    const { variantOf, ...changes } = own;
    const made = CatalogContext.frozen({ ...this.creature(variantOf, [...seen, named]), ...changes, variantOf });
    this.resolvedSpecies.set(named, made);
    return made;
  }
  temperament(id: string): string | undefined {
    if (!this.isSpecies(id)) { return undefined; }
    return CatalogPort.domain.temperament(this.creature(id));
  }
  bodyOf(id: string): BodyStatistics | null {
    return this.isBody(id) ? this.bodyStats(this.creature(id)) : null;
  }
  private bodyStats(species: Species): BodyStatistics {
    let stats = this.bodyStatistics.get(species);
    if (!stats) {
      const source = species.statistics;
      stats = CatalogContext.frozen({ ...species.alignment ? { alignment: species.alignment } : {},
        ...species.kind ? { kind: species.kind } : {},
        ...species.type ? { type: species.type } : {},         ...source?.actions !== undefined
          ? { actions: source.actions } : {},
        ...species.temperament ? { temperament: species.temperament } : {},
        ...source?.hitDice ? { hitDice: source.hitDice } : {},
        ...source?.growth?.hitPoints ? { hitPointGrowth: source.growth.hitPoints.perLevel } : {},
        ...source?.saves ? { saves: source.saves } : {},
        ...source?.attackBonus !== undefined ? { attackBonus: source.attackBonus } : {},
        ...species.defenses?.length ? { defenses: species.defenses } : {} });
      this.bodyStatistics.set(species, stats);
    }
    return stats;
  }
  get(id: string): ItemDefinition {
    const result = this.find(id);
    if (!result) { throw new Error(`Unknown item definition ${id}`); }
    return result;
  }
  // What a creature can do by what it wears, and by a charm it carries (a black card's battle technique: the arcana).
  abilities(creature: Creature): Record<string, { id: string; kind: 'item'; name: string }> {
    return Object.fromEntries((creature.state.inventory ?? []).filter(i => i.equipped || this.get(i.definition).charm)
      .flatMap(i => { const d = this.get(i.definition); return d.ability
        ? [[d.ability, { id: i.id, kind: 'item' as const, name: d.name }]] : []; }));
  }
  // What using a thing of a kind does, as an ability (a healing potion's "Heal (2d4 + 2) health to ally."), kept by
  // the kind and its use (the architecture review's H7); found by the ability's id too ("item-healing_potion").
  // Kept by what it is read from, so that two campaigns' kinds of one name are read each as itself.
  private static readonly uses = new Map<string, ArenaAbility | undefined>();
  use(kind: string): ArenaAbility | undefined { return CatalogContext.using(kind, this.find(kind)); }
  static using(kind: string, d: { name: string; use?: string; casterLevel?: number } | undefined):
    ArenaAbility | undefined {
    const key = `${kind}\u0000${d?.name ?? ''}\u0000${d?.use ?? ''}\u0000${d?.casterLevel ?? ''}`;
    const uses = CatalogContext.uses;
    if (!uses.has(key)) { uses.set(key, this.parsed(kind, d)); }
    return uses.get(key);
  }
  private static parsed(kind: string, d: { name: string; use?: string; casterLevel?: number } | undefined):
    ArenaAbility | undefined {
    const parsed = d?.use ? parseAbility(`item-${kind}`, d.name, d.use, EffectShadows.verb()) : undefined;
    if (d?.casterLevel === undefined) { return parsed; }
    if (!parsed?.effects.some(e => e.kind === 'cast')) {
      throw new Error(`${kind} sets a caster level but does not cast a spell`);
    }
    return { ...parsed, effects: parsed.effects.map(e => e.kind === 'cast'
      ? { ...e, castingLevel: d.casterLevel } : e) };
  }
  used(ability: string): ArenaAbility | undefined {
    return CatalogContext.carried(ability) ? this.use(ability.slice(5)) : undefined;
  }
  // Whether an ability is a thing's use (item-healing_potion), as a fight's carried things are fought with.
  static carried(ability: string): boolean { return ability.startsWith('item-'); }
  // What one in a fight uses a carried thing as, from what they carried into it (see CombatProjection.made): a fight
  // reads its fighters, never a campaign's catalog.
  static fought(fighter: { abilitySources?: Record<string, { name: string; use?: string; casterLevel?: number }> },
    ability: string): ArenaAbility | undefined {
    const source = this.carried(ability) ? fighter.abilitySources?.[ability] : undefined;
    return source?.use ? this.using(ability.slice(5), source) : undefined;
  }
  // What a creature carries that it can use up in a fight, by the ability each is used as: a draught, a salve, a flask
  // of fire to throw; not a light, nor anything else whose use runs on the clock for hours (PT-07: a fight offered no
  // use of the alchemist's fire in the pack, though the foe was vulnerable to fire).
  stock(creature: Creature): Record<string, string[]> {
    const stock: Record<string, string[]> = {};
    for (const i of (creature.state.inventory ?? []).filter(x => !x.equipped)) {
      const use = this.use(i.definition);
      if (use?.effects.length && use.effects.every(e => e.kind !== 'apply' || !e.clock)) { (stock[use.id] ??= []).push(i.id); }
    }
    return stock;
  }
  // A body's hide: its kind's (a unicorn's), else its people's (a lizardfolk's scales).
  static hide(raceId: string, natural?: Statistics): number {
    return natural?.hide ?? CatalogPort.domain.hide(raceId) ?? 0;
  }
  // The weapon a wielder of a people fights with, of its own size (see CatalogDomain.wielded).
  static wielded(raceId: string | undefined, kind: string): string { return CatalogPort.domain.wielded(raceId, kind); }
  // What a dealer in rare things buys: a wonder, or a thing of a rare make (dagger/ironglass).
  static wonder(id: string): boolean { return CatalogPort.domain.isWonder(id); }
  // A thing as it is called: a card of the arcana by its own name, as its face has it (Aphrodite, Winter; the pack had
  // "an aphrodite", OR-11207), and anything else as its kind is ("a longsword").
  static called({ name, charm }: Pick<ItemDefinition, 'name' | 'charm'>, own = name): string {
    return charm ? name : ItemNames.shown(own, name);
  }
  // How many things a slot holds at once: a ring to each hand, one of anything else (the item audit's G10).
  static holds(slot: string): number { return slot === 'ring' ? 2 : 1; }
  // What has to come off for a thing to be put on: the first worn in its slot, where the slot holds no more
  // (Items.equip; and the row that says so before it is pressed, OR-11207).
  displaced(inventory: readonly ItemInstance[], item: Pick<ItemInstance, 'id' | 'definition'>): ItemInstance[] {
    const { slot } = this.get(item.definition);
    if (!slot) { return []; }
    const worn = inventory.filter(o => o.id !== item.id && o.equipped && this.get(o.definition).slot === slot);
    return worn.slice(0, Math.max(0, worn.length - CatalogContext.holds(slot) + 1));
  }
  // The slots things are worn in, as the body bears them, head to foot and left to right (the character page's body
  // plan, doc/design/character-page-2026-12-11.md (archived: docs-prune-2026-12-28) §2 C), each as often as it holds
  // (two rings); the book a reader
  // studies from last, carried at the foot.
  static readonly bodyPlan: readonly string[] = ['head', 'neck', 'cloak', 'light', 'arms', 'body', 'hands', 'ring',
    'waist', 'ring', 'weapon', 'feet', 'shield', 'charm', 'focus', 'tool', 'book'];
  // A quality as its bearer has it with what they wear (a belt of giant strength's six), out of a fight as in one (the
  // item audit's G9: a field check and what one can carry had read the bare quality).
  // And with a charm it carries unworn: the charm's carried bonus, the smaller (the arcana: doc/design/
  // arcana-2026-11-29.md).
  // And with what its traits give it (a perk's +1 intelligence: OR-6099), as a fight has it (Effects.scores): a field
  // check of a Studious mage had read the bare quality.
  quality(creature: Creature, stat: Attribute): number {
    const worn = this.held(creature).reduce((n, m) => n + (m.attributes?.[stat] ?? 0), 0);
    const traits = CatalogPort.domain.passives(creature.traits).modifiers
      .reduce((n, m) => n + (m.attributes?.[stat] ?? 0), 0);
    return ActorValues.body(creature.base, creature.state.conditions)[stat] + worn + traits;
  }
  // The modifiers of everything a creature has about it: what it wears, and what a charm gives carried in the pack.
  held(creature: Creature, merged = !!Conditions.breed(creature.state.conditions)): Modifiers[] {
    return (creature.state.inventory ?? []).flatMap(i => {
      const d = this.get(i.definition);
      return i.equipped ? merged ? [] : [d.modifiers ?? {}] : d.charm ? [d.charm.carried] : [];
    });
  }
  weapon(id: string, name?: string, worked?: string): WeaponProfile {
    const w = this.get(id).weapon, material = worked ?? this.get(id).material;
    if (!w) { throw new Error(`${id} is not a weapon`); }
    // Made of a material that passes a guard (a longsword of silver), it carries what the material passes.
    const passes = material ? Materials.of(material)?.passes : undefined;
    // A wonder's blade is magic (what the wonders' file holds: a bolt-blade, the sword of ages), and passes a guard
    // that only magic passes (the unicorn's 10/magic: the SRD adaptation briefing, §3); its own tags beside.
    const tags = [...w.tags ?? [], ...CatalogContext.wonder(id) && !w.tags?.includes('magic') ? ['magic'] : [],
      ...passes && !w.tags?.includes(passes) ? [passes] : []];
    return { id, name: name ?? this.get(id).name, damage: w.damage, type: w.type,
      ...w.weight ? { weight: w.weight } : {}, ...w.kind ? { kind: w.kind } : {},
      ...w.missile ? { missile: true } : {}, ...w.intercept ? { intercept: true } : {},
      ...w.natural ? { natural: true } : {}, ...w.triggers === false ? { triggers: false as const } : {},
      ...tags.length ? { tags } : {} };
  }
  // What a creature's equipment contributes: the wielded weapon (else its natural weapon, else a fist, as in Orsino's
  // effectiveWeapon), the body armour's ac (else its natural armour), and the modifiers and hooks of equipped items.
  equipment(creature: Creature): Equipment {
    const equipped = (creature.state.inventory ?? []).filter(i => i.equipped);
    const species = this.isBody(creature.raceId) ? this.creature(creature.raceId) : undefined;
    const natural = species?.statistics;
    const wielded = equipped.find(i => this.get(i.definition).weapon);
    const kit = species?.outfit;
    const strike = kit && wielded?.definition === kit.weapon ? { attackBonus: kit.attackBonus,
      damageBonus: kit.damageBonus, ...kit.damage ? { damage: kit.damage } : {} } : {};
    // Of two armours worn (a coat, and bracers that guard as one), the better: they do not add (the SRD's armor bonus).
    const worn = equipped.filter(i => this.get(i.definition).armor)
      .sort((a, b) => this.get(b.definition).armor!.ac - this.get(a.definition).armor!.ac)[0];
    const routine = !wielded && natural?.attacks?.length ? natural.attacks.map((id, i) => ({
      ...this.body(id, natural), ...id !== natural.weapon ? { lesser: true } : {}, ...natural.strikes?.[i],
    })) : undefined;
    const hooks: Hooks = {};
    for (const i of equipped) {
      for (const [key, effects] of Object.entries(this.get(i.definition).hooks ?? {})) {
        if (key !== 'reactions') { (hooks[key as HookKey] ??= []).push(...effects as Effect[]); }
      }
    }

    // A body's own blows carry its kind's riders (see Statistics.riders); a weapon in hand carries none of them.
    const skills = equipped.flatMap(i => {
      const item = this.get(i.definition);
      return [...item.capability ? [item.capability] : [], ...item.charm?.gives ?? []];
    });
    const carried = (creature.state.inventory ?? []).some(i => !i.equipped && this.get(i.definition).charm)
      ? ModifierSet.sum(this.held(creature, true)) : undefined;
    return { modifiers: ModifierSet.sum(this.held(creature, false)), hooks, ...carried ? { carried } : {},
      ...skills.length ? { skills } : {},
      weapon: wielded ? { ...this.weapon(wielded.definition, undefined, wielded.material),
        ...strike, instance: wielded.id }
        : natural?.strikes ? routine![0]! : this.body(CreatureVariants.weapon(creature, natural?.weapon) ?? 'fist', natural),
      armorAc: worn ? this.get(worn.definition).armor!.ac : natural?.armor ? this.get(natural.armor).armor!.ac
        + StatExpressions.armor(natural.armorBonus, { level: creature.base.level }) : 0,
      ...this.wornType(worn?.definition), ...this.borne(creature, equipped), ...this.sparing(equipped),
      ...CatalogContext.hide(creature.raceId, natural) ? { hide: CatalogContext.hide(creature.raceId, natural) } : {},
      ...this.bodied(creature.raceId),
      body: species ? this.bodyStats(species) : null,
      ...routine ? { routine } : {} };
  }
  // The shield on the arm, by how much harder to hit it makes whoever bears it.
  private borne(creature: Creature, equipped: readonly ItemInstance[]): Pick<Equipment, 'shield' | 'bearing'> {
    const item = equipped.find(i => this.get(i.definition).slot === 'shield'), kind = item && this.get(item.definition);
    const shield = kind?.modifiers?.ac ?? 0;
    if (shield >= 0) { return {}; }
    const hits = Breaking.left(kind!, item!), rest = creature.state.inventory!.filter(i => i !== item);
    return { shield: -shield, ...hits ? { bearing: { id: item!.id, name: kind!.name, hits, had: hits,
      hardness: kind!.breaks!.hardness, without: ModifierSet.sum(this.held({ ...creature,
        state: { ...creature.state, inventory: rest } }, false)) } } : {} };
  }
  private sparing(equipped: readonly ItemInstance[]): Pick<Equipment, 'spares'> {
    const item = equipped.find(i => this.get(i.definition).spares);
    return item ? { spares: { id: item.id, name: this.get(item.definition).name } } : {};
  }
  // The type of the armour worn (metal, leather, cloth), for a guard perk (data/rules/perks.mercy).
  private wornType(definition: string | undefined): { armor?: { type: string } } {
    const type = definition ? this.get(definition).armor?.type : undefined;
    return type ? { armor: { type } } : {};
  }
  // A person's own natural weapons, their people's (Ancestry.natural), each at its own damage.
  private bodied(raceId: string): { bodied?: WeaponProfile[] } {
    const own = Object.entries(CatalogPort.domain.natural(raceId) ?? {});
    return own.length ? { bodied: own.map(([id, damage]) => ({ ...this.body(id), damage })) } : {};
  }
  // A body's own blow: the weapon, in its stat block's own damage where it says one (see StatExpressions), with what
  // it carries when it lands (its riders).
  body(id: string, natural?: Pick<Statistics, 'riders' | 'damage'>): WeaponProfile {
    const weapon = this.weapon(id), own = natural?.riders?.[id], damage = natural?.damage?.[id];
    return { ...weapon, ...damage ? { damage } : {}, ...own?.length ? { onHit: structuredClone(own) } : {} };
  }
}

export { CatalogContext as ItemCatalog };
