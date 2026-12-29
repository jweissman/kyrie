import { Metamagic } from './rules/metamagic';
import { Bestiary } from './ports/bestiary';
import { ItemCatalog } from './item-catalog';
import { Spellcasting } from './rules/spellcasting';
import { Callings } from './ports/callings';
import { Costs } from './costs';
import { buildSetting, Generator, Template } from 'deem';
import type { DeemValue } from 'deem';
import { Identities } from './rules/identities';
import { AbilityIndex } from './rules/ability-index';
import { Expressions } from './rules/expressions';
import { Effects } from './effects';
import type { ArenaAbility, VocabularyContext } from 'kyr-lang';
import { Creatures } from './ports/creatures';
import type { Condition } from './rules/catalog-schema';
import { Vocabularies } from './ports/vocabulary';
import { CreatureSchema, type Attribute, type Creature } from './creature';
import { CombatProjection } from './combat-projection';
import { Overlays } from './overlays';
import { Creation } from './rules/creation';
import { LoadoutGear } from './loadout-gear';
import { Perks } from './rules/perks';
import { ProperNames } from './rules/proper-names';
import { RandomStreams } from './rules/random-streams';
import { Fighting } from './rules/fighting';
import type { Fighter } from './model';
import { Generation } from './ports/generation';
import { CreatureVariants } from './creature-variants';
import { SkyGifts } from './rules/sky-gifts';
import { Persona } from './ports/persona';
import { NearestNames } from './nearest-names';

type Setting = ReturnType<typeof buildSetting>;
export type ClassId = string;
export type RaceId = string;
// What an author or the creation screen may say about a creature. traits are the chosen ones (a specialization);
// spells are a specialist's picks; weapon and armor override the class's starting tables.
export type CreatureGenerationContext = Partial<Record<Attribute, number>> & {
  raceId?: RaceId; classId?: ClassId; level?: number; population?: 'any' | 'pc' | 'monster';
  name?: string; abilities?: string[]; backgroundId?: string; professionId?: string; traits?: string[];
  // The party traits the companion's company forms (a Clerical Synod), recognized when the company is formed.
  formations?: string[];
  spells?: string[]; gear?: string[]; weapon?: string; armor?: string;
  // Outfitted by its campaign alone ("own"): it carries its gear and nothing its calling would give it (no arms,
  // armour, torch or candle of the catalog's: BX-01's L2, a warrior's battleaxe on a space station).
  outfit?: 'own';
  // An NPC prepares a sample of its spells (Orsino's enemy casters) instead of making a player's picks.
  prepared?: boolean;
  // What makes it other than its kind (see CreatureVariants).
  aspect?: string; template?: string; variations?: string[];
  // The six qualities as the player placed them at creation, each three dice rolled, before what their people and
  // calling add (the cold playtest saw its rolled qualities and could not place them).
  rolled?: Partial<Record<Attribute, number>>;
  // The painting the player chose to be them at creation, by its id in the collection (see Likeness).
  likeness?: string;
  // The words they are spoken of in, chosen at creation as how they present (a woman, a man, neither): the world's
  // pronouns for them (see CompanyChoices).
  pronouns?: 'she' | 'he' | 'they';
  // The sign of Imbar's sky they were born under, chosen at creation (data/imbar/sky.json; see CreationFlow): every
  // gift of it is theirs, held as a trait (see SkyGifts). A `gift` chosen once, as a sign's gift was, is not read.
  sign?: string;
  // The perk chosen at creation (see CreationPerks), held as a trait.
  perk?: string;
  // The country the life begins in, the terrain its region was rolled with, for a perk offered there (OR-6094).
  terrain?: string;
  // The black card chosen at creation (the arcana: data/catalog/items/arcana.json), carried from the first, worn.
  charm?: string;
  // The standing chosen at creation (data/standing/standings.json): the lot the life begins in, its station
  // a fact of the world (see Standings). Unsaid, a hero's.
  standing?: string;
  // The persona words an author gave them (Persona wit 6.: a module's Person, OR-7445), each 1 to 6, kept over what
  // the person template draws for the rest.
  persona?: Record<string, number>;
  // The role they have at heart where it is given, not drawn (Roles).
  role?: string;
  // Its purse is the company's, set by the wealth chart (Wealth, OR-7451): its trade's coin is not added to it.
  charted?: true;
  // A kind with Hit Dice has their listed average, unless its dice are rolled from its own seed (the SRD adaptation
  // briefing, §1: an optional rolled-monster mode, the same expression thrown).
  hitPoints?: 'listed' | 'rolled';
  // How many the company it is made to meet is (#company in its stat block's expressions); one, if unsaid.
  company?: number;
};
export class Content {
  static vocabulary(): VocabularyContext { return Vocabularies.context(); }
  // What the creation screen and presenters show: classes and kinds by name.
  // Asked of the installation when read, never as this loads (nothing is installed until the setting is).
  static get classes(): Record<string, { name: string; playable?: boolean }> { return Callings.table(); }
  // A people or a kind of creature by its id, as the catalogs have it now (an adventure's own species among them).
  static race(catalog: ItemCatalog, id: string): { name: string; classes?: string[]; playable?: boolean } | undefined {
    return catalog.ancestry(id) ?? (catalog.isBody(id) ? catalog.creature(id) : undefined);
  }
  static get playableClasses(): string[] {
    return Object.entries(Callings.table()).filter(([, c]) => c.playable).map(([id]) => id);
  }
  // The peoples a life may be begun as, and every condition as a fight resolves it: the installation's.
  static get playableRaces(): string[] { return Creatures.playable; }
  static get statuses(): Record<string, Condition> { return Creatures.statuses; }
  // Every ability as the fight resolves it, made when first asked for: made as the module was loaded, it had parsed the
  // fantasy rules' verbs at the engine's start, 0.2 s of the worker's before the title's first question (OR-1138).
  // The same list at every asking.
  static get abilities(): ArenaAbility[] { return Creatures.abilities; }
  // One of them by id, the first of it, as find would give it: indexed once (a fight's tactics had searched the four
  // hundred for every command they weighed).
  static ability(id: string): ArenaAbility | undefined {
    if (id === Spellcasting.maintain) { return Spellcasting.maintenance; }
    return AbilityIndex.find(Content.abilities, Identities.given.resolve('abilities', id))
      ?? Metamagic.find(Content.abilities, id);
  }
  // The generation setting the installation gives (its tables and templates), built again only when its tables differ
  // from the last built's.
  private static built?: { of: object; setting: Setting };
  private static get setting(): Setting {
    const tables = Generation.tables;
    if (Content.built?.of !== tables) {
      Content.built = { of: tables, setting: buildSetting(tables as Parameters<typeof buildSetting>[0],
        Generation.templates as Parameters<typeof buildSetting>[1]) };
    }
    return Content.built.setting;
  }
  // A generation table's groups, by its name.
  private static groups(table: string): Record<string, unknown> {
    return (Generation.tables[table] as { groups: Record<string, unknown> }).groups;
  }
  static settingWith(tables: Parameters<typeof buildSetting>[0], templates: Parameters<typeof buildSetting>[1]) {
    const extra = buildSetting(tables, templates);
    for (const name of Object.keys(extra)) {
      if (name in Content.setting) { throw new Error(`Bundle cannot replace shared generation definition ${name}`); }
    }
    return { ...Content.setting, ...extra };
  }
  constructor(private readonly seed: string, private readonly setting = Content.setting) {}
  // Its draws, begun when first drawn from: every fight has one by it for whoever may be summoned, and most summon no
  // one (OR-10391).
  private made?: ReturnType<typeof Template.bootstrapDeem>;
  private get runtime() {
    if (!this.made) {
      this.made = Template.bootstrapDeem({ seed: Expressions.seed(this.seed) }, this.setting);
      Object.assign(this.made.stdlib, Expressions.stdlib);
    }
    return this.made;
  }
  private static checked = false;
  // The setting's catalogs checked whole, once a process, for lint and the specs (test/small/content-valid), never as a
  // life begins: they are built into the game, so what passed at the build is what is played, and the check had been
  // a twentieth of a start (OR-7850).
  static validate() {
    if (Content.checked) { return; }
    Creatures.validate();
    const ids = Content.abilities.map(a => a.id);
    for (const ability of Content.abilities) {
      for (const effect of ability.effects) {
        Effects.validate(effect, ids);
      }
    }
    // And what a body's blows carry (its kind's or a variation's riders), as any effect.
    const ridden = [...Object.values(Bestiary.species).map(s => s.statistics?.riders),
      ...Object.values(Bestiary.variations).map(v => v.riders)];
    for (const effect of ridden.flatMap(r => Object.values(r ?? {}).flat())) { Effects.validate(effect, ids); }
    Content.checked = true;
  }
  generate(type: string, context: Record<string, DeemValue> = {}) {
    const result = Generator.gen(type, { ...context, __setting: this.setting, __deemRuntime: this.runtime });
    if (Array.isArray(result)) { throw new Error('Expected a single generated entity'); }
    return result;
  }
  // One of a list, drawn from this generator's seeded stream (Orsino's NullDriver picks uniformly).
  // The seed this stream draws by (a creature's spells rank their options by it: SpellSelection.ranked).
  get key(): string { return this.seed; }
  pick<T>(options: T[]): T {
    if (!options.length) { throw new Error('Nothing to choose from'); }
    const roll = this.runtime.evaluate(`1d${options.length}`) as number;
    return options[roll - 1]!;
  }
  // A throw of dice from this generator's seeded stream (a kind's Hit Dice, rolled).
  roll(expression: string, context: Record<string, number> = {}): number {
    const value = this.runtime.evaluate(expression, context);
    if (typeof value !== 'number' || !Number.isSafeInteger(value)) { throw new Error(`Not a throw: ${expression}`); }
    return value;
  }
  // A summoned or ad hoc creature of a species.
  // Of the catalog's kinds alone: what is summoned or made for a fight carries nothing of a campaign's own.
  creature(species: string, id: string, team: Fighter['team'], level?: number): Fighter {
    if (!ItemCatalog.canon.isSpecies(species)) { throw new Error(`Unknown species ${species}`); }
    return CombatProjection.fighter(ItemCatalog.canon, this.createCreature(ItemCatalog.canon, id, { raceId: species,
      ...level ? { level } : {} }), team);
  }
  character(classId: ClassId, id: string, team: Fighter['team'], raceId: RaceId = 'human'): Fighter {
    return CombatProjection.fighter(ItemCatalog.canon, this.createCreature(ItemCatalog.canon, id, { classId,
      raceId }), team);
  }
  // A kind named for what varies it is its base with those variations (see Species.variations), before any the author
  // gives, each once.
  private static implied(catalog: ItemCatalog, raceId: string,
    context: CreatureGenerationContext): CreatureGenerationContext {
    const own = catalog.isBody(raceId) ? catalog.creature(raceId).variations ?? [] : [];
    return own.length ? { ...context, variations: [...new Set([...own, ...context.variations ?? []])] } : context;
  }
  // Asked to be a people or a background there is none of, said with the nearest there are; or anything else amiss.
  private static check(catalog: ItemCatalog, context: CreatureGenerationContext, id: string) {
    if (context.raceId !== undefined && !Content.race(catalog, context.raceId)) {
      throw new Error(`${id}: ${NearestNames.unknown('people or creature', context.raceId, Content.playableRaces, 'ancestries')}`);
    }
    Overlays.named({ ...context.backgroundId ? { backgroundId: context.backgroundId } : {} }, id);
    if (Content.invalid(catalog, context)) { throw new Error(`Invalid creature generation context for ${id}`); }
  }
  private static invalid(catalog: ItemCatalog, context: CreatureGenerationContext): boolean {
    return Object.keys(context).some(key => key.endsWith('Score'))
      || (context.classId !== undefined && !Creation.classOf(context.classId))
      || (context.population !== undefined && !Object.hasOwn(Content.groups('creaturePopulation'), context.population))
      || CreatureSchema.attributes.some(key => context[key] !== undefined
        && (!Number.isSafeInteger(context[key]) || context[key]! < 1))
      || Object.values(context.rolled ?? {}).some(v => !Number.isSafeInteger(v) || v < 3 || v > 18)
      || (context.level !== undefined && (!Number.isSafeInteger(context.level) || context.level < 1))
      || (context.hitPoints !== undefined && !['listed', 'rolled'].includes(context.hitPoints))
      || (context.company !== undefined && (!Number.isSafeInteger(context.company) || context.company < 1));
  }
  // Orsino's character creation: roll 3d6 per score, add the ancestry's, class's and background's modifiers, take the
  // ancestry's birth traits and a specialization, pick spells, draw a weapon and armour from the class's tables, and
  // derive hit points and spell slots. A species creature takes its own statistics, natural weapon and nature traits.
  // Of a campaign's kinds of thing (catalog): what it carries is of them.
  createCreature(catalog: ItemCatalog, id: string, asked: CreatureGenerationContext = {},
    randomIdentity = id): Creature {
    return Costs.time('creature', () => this.created(catalog, id, asked, randomIdentity), { id: asked.raceId ?? asked.classId ?? id });
  }
  private created(catalog: ItemCatalog, id: string, asked: CreatureGenerationContext, random: string): Creature {
    // A kind by a name it was once known by (organisms.json's grey wolf is the wolf: data/catalog/aliases.json).
    const context = asked.raceId ? { ...asked, raceId: Bestiary.resolve(asked.raceId) as RaceId } : asked;
    Content.check(catalog, context, id);
    const speciesFamily = context.raceId && catalog.isBody(context.raceId)
      ? context.raceId : undefined;
    if (speciesFamily && context.classId !== undefined) {
      throw new Error(`${id}: ${Creation.a(speciesFamily)} is a species and takes no class`);
    }
    // Every creature is made from its catalog record (the owner, 5 November: one pipeline; Deem's creature grammar,
    // which had made five bodies its own way, is retired): what makes it other than its kind is its variations.
    const stream = this.stream.bind(this, random);
    // A kind given a variation (or a template: the skeletal) that is a stat block is the kind composed with it.
    const raceId = CreatureVariants.body(catalog, context.raceId ?? stream('population').generate('population',
      context.population ? { population: context.population } : {}).raceId as string, CreatureVariants.borne(context));
    const species = catalog.isBody(raceId);
    if (species && context.classId !== undefined) { throw new Error(`${id}: ${Creation.a(raceId)} is a species and takes no class`); }
    const ancestry = catalog.ancestry(raceId);
    const classId = species ? undefined : Creation.classId(context.classId
      ?? stream('class').pick(ancestry!.classes.filter(c => Callings.of(c)?.adventuring !== false
        && Callings.of(c)?.drawn !== false)));
    if (ancestry && !ancestry.classes.includes(classId!)) { throw new Error(`${id}: ${Creation.a(raceId)} cannot be ${Creation.a(classId!)}`); }
    const kind = ancestry?.nameGroup ?? ProperNames.group(catalog, raceId) ?? 'hero';
    const generated = { ...stream('attributes').generate('attributes'),
      name: String(stream('name').generate('creature_name', { kind }).name) };
    const person = species ? undefined : this.person(random, context, { raceId, kind, classId }, generated.name);
    const level = context.level ?? (species ? catalog.creature(raceId).statistics?.level : undefined) ?? 1;
    const chassis = Creation.chassis(catalog, raceId, classId, level);
    // Dice placed at creation are already placed where the calling wants them (Rolls.suited): its bonus is not added
    // on top as well. Counted twice, with the people's and the trade's, a first-level warrior had come to strength 19
    // and constitution 16, and every fight of the first hour was a walkover (Mission 20's combat diagnostic).
    const placed = context.rolled && classId ? Callings.of(classId)?.attributes ?? {} : {};
    const scores = Object.fromEntries(CreatureSchema.attributes.map(key => [key, Math.max(1,
      (chassis.fixed?.[key] ?? context.rolled?.[key] ?? Content.score(generated, key))
        + (chassis.attributes[key] ?? 0) - ((placed as Partial<Record<Attribute, number>>)[key] ?? 0))]));
    const creature: Creature = { id, name: String(person?.name ?? context.name ?? generated.name), raceId,
      ...classId ? { classId } : {}, ...person ? Persona.record(person, context) : {},
      base: { ...scores as Record<Attribute, number>, level, abilities: [], maxHp: 1, maxMana: 0, speed: 0 },
      state: { hp: 1, mana: 0, gold: 0, experience: 0, learnedAbilities: [], conditions: [] } };
    if (context.backgroundId) { creature.backgroundId = context.backgroundId; }
    for (const k of ['likeness', 'sign', 'terrain'] as const) { if (context[k]) { creature[k] = context[k]; } }
    if (context.professionId) { creature.professionId = context.professionId; }
    Overlays.validate({ classId, backgroundId: context.backgroundId, professionId: context.professionId }, id, catalog);
    Overlays.apply(creature, context.charted);
    for (const key of CreatureSchema.attributes) {
      if (context[key] !== undefined) { creature.base[key] = context[key]!; }
    }
    creature.traits = [...new Set([...chassis.traits, ...Creatures.traits(creature, context.traits, stream('traits')),
      ...Creatures.formations(context.formations), ...Content.borne(creature, context)])];
    const granted = Creatures.granted(creature, { spells: context.spells, prepared: context.prepared }, stream('spells'));
    creature.base.abilities = [...new Set([...chassis.abilities, ...granted,
      ...context.abilities ?? []])].filter(a => Creation.executable(a));
    // What its stat block's expressions read as it is made: its level, and the company it is made to meet.
    const making = { level, company: context.company ?? 1 }, rolled = chassis.hitDice && context.hitPoints === 'rolled';
    const thrown = rolled ? stream('hitPoints').roll(chassis.hitDice!, making) : undefined;
    creature.base.maxHp = creature.state.hp = Creation.health(chassis, level, creature.base.constitution,
      { thrown, company: making.company }) + Perks.bonus(creature.traits, 'hitPoints');
    // Spells spend slots by level; the general pool is a psion's power points, which its powers spend (a mystic's).
    creature.base.maxMana = creature.state.mana = Spellcasting.points(classId, level, creature.base);
    Spellcasting.equip(creature);
    return this.finish(catalog, creature, chassis, {
      context, randomIdentity: random, classId, raceId, species,
    });
  }
  private finish(
    catalog: ItemCatalog, creature: Creature, chassis: ReturnType<typeof Creation.chassis>,
    options: {
      context: CreatureGenerationContext; randomIdentity: string; classId?: string; raceId: string; species: boolean;
    },
  ) {
    const { context, randomIdentity, classId, raceId, species } = options;
    creature.base.speed = Math.max(0, Fighting.statMod(creature.base.dexterity));
    // A loadout's things (the life's perk: Loadouts) stand before the calling's own draw, as an author's gear does.
    const lot = LoadoutGear.given(catalog, context.perk, classId), gear = [...lot.ready, ...context.gear ?? []];
    if (!species && context.outfit !== 'own') {
      this.equip(catalog, creature, chassis, { context: { ...context, gear, ...lot.arms ? { weapon: undefined } : {} },
        randomIdentity });
    }
    Overlays.carry(catalog, creature, [...gear, ...Overlays.speciesGear(catalog, { ...context, raceId }),
      ...Overlays.classGear(catalog, { ...context, classId })]);
    LoadoutGear.pack(creature, lot.packed);
    CreatureSchema.validate(
      CreatureVariants.vary(catalog, creature, Content.implied(catalog, raceId, context)), catalog,
    );
    return creature;
  }
  // A person is made by the generation setting's person template, the one way (the owner, 4 December): what is
  // already known of them given, so that the name and qualities drawn as before stand, and their persona drawn fresh,
  // keyed by who they are: their place in the world and the name, people and calling they are made with (a life begun
  // as Nell the thief in a world's first place is not Elen the ranger begun there, as the draws keyed by the place
  // alone had made them).
  private person(random: string, context: CreatureGenerationContext,
    known: { raceId: string; kind: string; classId?: string }, drawn: DeemValue): Record<string, DeemValue> {
    const name = String(context.name ?? drawn), who = [random, name, known.raceId, known.classId ?? ''].join(':');
    return this.stream(who, 'persona').generate('person', { raceId: known.raceId, kind: known.kind,
      name, ...known.classId ? { classId: known.classId } : {},
      ...context.backgroundId ? { backgroundId: context.backgroundId } : {},
      ...context.standing ? { standing: context.standing } : {} });
  }
  private stream(identity: string, domain: string): Content {
    return new Content(RandomStreams.key(this.seed, domain, identity), this.setting);
  }
  // The pc equipment template: one weapon and one body armour from the class's tables, worn from the start.
  private equip(catalog: ItemCatalog, creature: Creature, chassis: ReturnType<typeof Creation.chassis>,
    options: { context: CreatureGenerationContext; randomIdentity: string }) {
    const { context, randomIdentity } = options;
    const inventory = creature.state.inventory ??= [];
    for (const [choice, table] of [[context.weapon, chassis.weapons], [context.armor, chassis.armor]] as const) {
      // A weapon or armour the author gave the person replaces the draw from the class's table.
    const authored = (context.gear ?? []).map(g => catalog.itemId(g))
      .find(g => {
        const item = catalog.find(g);
        return table === chassis.weapons ? !!item?.weapon && !!item.slot : !!item?.armor;
      });
    const kind = (choice && Creatures.wielded(creature.raceId, choice)) ?? authored ?? (table.length ? new Content(RandomStreams.key(this.seed, table === chassis.weapons ? 'weapon' : 'armor', randomIdentity), this.setting).pick([...table]) : undefined);
    if (!kind || catalog.find(kind)?.weapon?.natural) { continue; }
    if (!catalog.has(kind)) { throw new Error(`${creature.id}: unknown starting equipment ${kind}`); }
      // A background that already gave one (an outlaw's dagger) has it in hand: there is one of each kind.
      const id = Overlays.gearId(creature.id, kind), held = inventory.find(i => i.id === id);
      if (held) { held.equipped = true; continue; }
      inventory.push({ id, definition: kind, equipped: true });
    }
  }
  // Six rolls of three dice, one for each quality, as creation makes them: for the creation page to place.
  // What a life is given of who it chose to be: its sign's gifts and its perk (see SkyGifts, CreationPerks).
  private static borne(creature: Creature, context: CreatureGenerationContext): string[] {
    return [...SkyGifts.of(creature.sign), ...context.perk ? [context.perk] : []];
  }
  static rolls(seed: string): Record<Attribute, number> {
    const generated = new Content(RandomStreams.key(seed, 'attributes', 'protagonist')).generate('attributes');
    return Object.fromEntries(CreatureSchema.attributes.map(key => [key, Content.score(generated, key)])) as
      Record<Attribute, number>;
  }
  private static score(generated: Record<string, DeemValue>, key: string): number {
    const value = generated[key];
    if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1) { throw new Error(`Invalid generated ${key}`); }
    return value;
  }
}
