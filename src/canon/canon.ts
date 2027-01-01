import { Venoms } from './venoms';
import { SpellVersions } from './spell-versions';
import { BookFamilies } from './spell-families';
import { Subschools } from './subschools';
import abilities from '../../data/catalog/abilities.json';
import { Installed, type InstalledDomain } from '../ports/installed';
import type { BodyKind } from '../ports/bodies';
import { FantasyVerbs } from './fantasy-verbs';
import { CanonVocabulary } from './canon-vocabulary';
import { FantasyCatalog } from './fantasy-catalog';
import type { Call, Change, Effect, VocabularyContext, World } from 'kyr-lang';
import { EffectShadows } from '../ports/effects';
import type { RuleConstantsDomain } from '../ports/rule-constants';
import aliases from '../../data/catalog/aliases.json';
import ancestries from '../../data/catalog/ancestries.json';
import backgrounds from '../../data/catalog/backgrounds.json';
import classes from '../../data/catalog/classes.json';
import conditions from '../../data/catalog/conditions.json';
import arms from '../../data/catalog/items/arms.json';
import armour from '../../data/catalog/items/armour.json';
import naturalArms from '../../data/catalog/items/natural.json';
import gear from '../../data/catalog/items/gear.json';
import consumables from '../../data/catalog/items/consumables.json';
import individual from '../../data/catalog/items/wonders.json';
import worked from '../../data/catalog/items/implements.generated.json';
import valuables from '../../data/catalog/items/valuables.json';
import gems from '../../data/catalog/items/gems.json';
import arcana from '../../data/catalog/items/arcana.json';
import plants from '../../data/catalog/plants.json';
import habitats from '../../data/catalog/habitats.json';
import religion from '../../data/catalog/religion.json';
import rules from '../../data/catalog/vocabulary.json';
import challenge from '../../data/catalog/challenge.json';
import skills from '../../data/catalog/skills.json';
import animals from '../../data/catalog/animals.json';
import monsters from '../../data/catalog/monsters.json';
import materials from '../../data/catalog/materials.json';
import variations from '../../data/catalog/variations.json';
import devices from '../../data/catalog/devices.json';
import traits from '../../data/catalog/traits.json';
import orsinoAbilities from '../../data/catalog/orsino/abilities.json';
import orsinoConditions from '../../data/catalog/orsino/conditions.json';
import orsinoTraits from '../../data/catalog/orsino/traits.json';
import orsinoBlessings from '../../data/catalog/orsino/blessings.json';
import orsinoBackgrounds from '../../data/catalog/orsino/backgrounds.json';
import professions from '../../data/catalog/professions.json';
import forms from '../../data/catalog/forms.json';
import { Defenses } from '../rules/defenses';
import { ItemOverlays } from './item-overlays';
import { PerkForms } from './perk-forms';
import { BackgroundCatalog, type BackgroundTables, type CompiledBackground, type Forms, type KyrProfession } from '../rules/background-catalog';
import type {
  Ability, Ancestry, CharacterClass, Condition, Deity, Domain, Habitat, ItemKind, Plant, Procedure, Skill,
  Material, Overlay, Source, Species, Trait,
} from '../rules/catalog-schema';

export type Family = 'abilities' | 'conditions' | 'traits' | 'items' | 'plants' | 'species' | 'classes';

// The canonical fantasy domain, read from data/catalog. Every other module reads content through this class; no
// runtime code imports a catalog file directly. Abilities, conditions, items and traits combine the generated Orsino
// translation (data/catalog/orsino) with hand-written entries; a hand-written entry may replace a generated one only by
// naming the same Orsino source, which marks it as a deliberate adaptation.
export class Canon {
  static readonly conflicts: string[] = [];
  // A fine make of each ordinary weapon, a smith's best work: a point more on every blow, four times the price
  // (REV-04, the owner's note of 31 October: "no real way to improve weapons").
  // What a plant gives that no item is written for (the owner's plants, 6 November, each added by its record alone): a
  // thing of its own, named for the plant and looking as it does, worth a coin. One written in items.json is that.
  private static gathered(items: Record<string, ItemKind>): Record<string, ItemKind> {
    const made = Object.entries(plants.plants as unknown as Record<string, Plant>)
      .filter(([, p]) => p.yields && !items[p.yields])
      .map(([id, p]): [string, ItemKind] => [Canon.yielded(id, p.yields!), { name: p.name, value: 1,
        description: `${p.looks} Gathered where it grows.`, ...Canon.raw(p),
        source: { kyr: true, notes: `What the plant ${id} gives, made from its record (data/catalog/plants.json).` } }]);
    return { ...items, ...Object.fromEntries(made) };
  }
  // What is gathered of a plant good to eat or to heal is used as it is (the owner, 6 November): a mouthful, or a leaf
  // laid on a hurt, less than a remedy made of it (see HerbRecipes); anything else is gathered to sell or to make with.
  private static raw(p: Plant): Pick<ItemKind, 'category' | 'use'> {
    const uses = (p as { uses?: string[] }).uses ?? [];
    return uses.includes('healing') ? { category: 'consumable', use: 'Heal (1d4) health to ally.' }
      : uses.includes('food') ? { category: 'consumable', use: 'Heal (1) health to ally.' } : { category: 'gear' };
  }
  // The item a plant yields by its own name is its gathered thing (an item and a plant are never one id).
  private static yielded(plant: string, yields: string): string { return yields === plant ? `${plant}_gathered` : yields; }
  // A fine make of each ordinary weapon and of each worn coat of metal or leather, a smith's best work (REV-04, the
  // owner's note of 31 October: "no real way to improve weapons"; OR-323), named fine_<kind> as the masters sell them:
  // each the kind with the fine make laid over it (item-variations.json), never a kind of its own (see ItemOverlays).
  private static fine(items: Record<string, ItemKind>): Record<string, ItemKind> {
    return { ...items, ...Object.fromEntries(Object.entries(items).filter(([id, i]) => !id.startsWith('fine_')
      && (i.category === 'weapon' && !!i.weapon && /^\d+d\d+$/.test(i.weapon.damage.replace(/\s/g, ''))
        && (i.value ?? 0) > 0 && (i.value ?? 0) <= 50
        || i.category === 'armor' && i.slot === 'body' && !!i.armor && ['metal', 'leather'].includes(i.armor.type)
        && (i.value ?? 0) > 0 && (i.value ?? 0) <= 100))
      .map(([id]) => [`fine_${id}`, ItemOverlays.compose(`${id}/fine`, b => items[b])!])) };
  }
  private static merge<T extends { source?: Source }>(family: string, generated: Record<string, unknown>,
    own: Record<string, unknown>): Record<string, T> {
    const out = { ...generated } as Record<string, T>;
    for (const [id, entry] of Object.entries(own as Record<string, T>)) {
      const prior = out[id];
      if (prior && prior.source?.orsino !== entry.source?.orsino) {
        Canon.conflicts.push(`${family} ${id}: hand-written entry collides with ${prior.source?.orsino ?? 'a generated entry'}`
          + ' without naming it as its source');
      }
      out[id] = entry;
    }
    return out;
  }
  // The rules' vocabulary: what the runtime asks of it through the rule constants' port (src/ports/rule-constants.ts),
  // and what the canon reads of it itself (the attributes, the elements, the procedures).
  // With the challenge of each kind the bestiary measured (data/catalog/challenge.json), which a fight's award is
  // reckoned from (Advancement.encounter, OR-8123).
  static readonly rules = { ...rules, advancement: { ...rules.advancement, challenge: challenge.kinds } } as unknown as
    RuleConstantsDomain & {
    attributes: string[]; elements: Record<string, string>; procedures: Record<string, Procedure>;
  };
  static readonly abilities = SpellVersions.add(Subschools.classified(
    Canon.merge<Ability>('ability', orsinoAbilities.abilities, abilities.abilities)), Canon.rules);
  private static readonly venom = Venoms.compile(variations.variations as unknown as Record<string, Overlay>,
    conditions.conditions);
  static readonly conditions = Canon.merge<Condition>('condition', orsinoConditions.conditions,
    { ...conditions.conditions, ...Canon.venom.conditions, ...Canon.favours() });
  // The perks, declared in Mercy (data/rules/perks.mercy), beside the hand-written traits (OR-6090).
  static readonly traits = Canon.merge<Trait>('trait', orsinoTraits.traits, { ...traits.traits, ...PerkForms.traits() });
  // A people's size is a trait its members are born with (small, large: see Sizes), beside its own.
  static readonly ancestries = Object.fromEntries(Object.entries(ancestries.ancestries as unknown as
    Record<string, Ancestry>).map(([id, a]) => [id, a.size ? { ...a, traits: [...a.traits, a.size] } : a]));
  // The base creatures, every one in one of two authored files (animals.json, monsters.json): Orsino's kinds among
  // them by provenance (source.orsino), none generated beside them (the owner, 5 November: one authoritative record).
  static readonly species = Canon.defended(Canon.lived({ ...animals.species, ...monsters.species } as unknown as
    Record<string, Species>));
  // The kinds a module installed as it loaded (see LocalCatalog), belonging to the world that wrote them.
  static readonly installed = new Set<string>();
  // The catalog's own kinds: what generation draws from, never a module's own.
  static get catalogued(): string[] { return Object.keys(this.species).filter(id => !this.installed.has(id)); }
  // The devices that fight without being creatures (data/catalog/devices.json): a turret, a ward, a bomb.
  static readonly devices = Canon.defended(devices.devices as unknown as Record<string, Species>);
  // A body's old resistance map (Orsino's fractions) as its typed defenses, before any it states (the SRD adaptation
  // briefing, §3: introduce defenses, translate the old map at canon load), so that every reader reads defenses.
  private static defended(records: Record<string, Species>): Record<string, Species> {
    return Object.fromEntries(Object.entries(records).map(([id, r]) => {
      if (!r.resistances) { return [id, r]; }
      const { resistances, ...rest } = r;
      return [id, { ...rest, defenses: [...Defenses.translated(resistances), ...r.defenses ?? []] }];
    }));
  }
  // The stuff things are made of (data/catalog/materials.json): named once, and by its id wherever something is of it.
  static readonly materials = materials.materials as unknown as Record<string, Material>;
  static readonly classes = classes.classes as unknown as Record<string, CharacterClass>;
  static readonly skills = skills.skills as unknown as Record<string, Skill>;
  // Every kind of thing, one authored catalog (data/catalog/items/: arms, armour, gear, consumables, wonders,
  // valuables, gems, the arcana's cards, and the natural weapons of bodies): Orsino's among them by provenance
  // (source.orsino), none generated beside them (the owner, 6 November: one authoritative, authorable item system).
  static readonly items = Canon.gathered(Canon.fine(Canon.shelved([arms, armour, naturalArms, gear, consumables,
    individual, valuables, gems, arcana, worked].map(f => f.items as unknown as Record<string, ItemKind>))));
  // What is a wonder: what the wonders' file holds (a ring of power, a wand), which a dealer in rare things buys.
  static readonly wonders = new Set([...Object.keys(individual.items), ...Object.keys(worked.items)]);
  // The catalog's files as one, each kind once.
  private static shelved(files: Record<string, ItemKind>[]): Record<string, ItemKind> {
    const out: Record<string, ItemKind> = {};
    for (const file of files) {
      for (const [id, item] of Object.entries(file)) {
        if (out[id]) { Canon.conflicts.push(`item ${id}: in two of the item catalog's files`); }
        out[id] = item;
      }
    }
    return out;
  }
  // A domain's blessing is Orsino's, generated; the domain itself (name, alignment, spell domain) is hand-written.
  static readonly domains = Object.fromEntries(Object.entries(religion.domains as unknown as Record<string, Domain>)
    .map(([id, d]) => [id, { ...d, ...(orsinoBlessings.blessings as Record<string, Domain['blessing']>)[id]
      ? { blessing: (orsinoBlessings.blessings as Record<string, Domain['blessing']>)[id] } : {} }])) as Record<string, Domain>;
  static readonly deities = religion.deities as unknown as Record<string, Deity>;
  // A god's favour from its shrine (Orsino's fxBuff "<deity>'s Favor"): the blessing of its faith's domain, carried
  // through the recipient's fights for as many turns as the shrine gives. One condition for each domain with a
  // blessing.
  private static favours(): Record<string, unknown> {
    const domains = religion.domains as unknown as Record<string, Domain>;
    const blessings = orsinoBlessings.blessings as Record<string, Domain['blessing']>;
    return Object.fromEntries(Object.entries(blessings).filter(([id]) => domains[id]).map(([id, b]) => [`favor_${id}`, {
      name: `Favour of ${domains[id]!.name.toLowerCase()}`, lifetime: 'persistent', modifiers: b!.modifiers,
      stacking: 'source-refresh', description: `The favour of a god of ${domains[id]!.name.toLowerCase()}, asked for at a shrine.`,
      // What another than a good god's shrine does first (Items.bless) is told with why: "You take 2 radiant damage"
      // stood alone after an offering (OR-12147).
      begins: `${domains[id]!.alignment === 'good' ? '' : 'The hurt was the god\'s price, and '}{target} goes out with the favour of ${domains[id]!.name.toLowerCase()}.`,
      ends: `{target}'s favour of ${domains[id]!.name.toLowerCase()} fades.`,
      source: { kyr: true, notes: `Orsino's shrine favour: the ${id} blessing of deityBlessings, for the turns the shrine gives.` },
    }]));
  }
  // The kinds of country life is met in, one vocabulary (data/catalog/habitats.json), and the plants that grow in them
  // (data/catalog/plants.json): organisms.json, which had held both and three animals again, is retired.
  static readonly habitats = habitats.habitats as unknown as Record<string, Habitat>;
  static readonly plants = Canon.grown(plants.plants as unknown as Record<string, Plant>);
  // Where a record says it lives, by the vocabulary's own words, in whatever words its author used (aliases.json,
  // habitats: a forest is the wood, a moor the heath, a garden is by houses and farms; the owner's plants, 6 November).
  private static lived<T extends { habitats?: string[] }>(records: Record<string, T>): Record<string, T> {
    const words = (aliases as unknown as { habitats?: Record<string, string> }).habitats ?? {};
    return Object.fromEntries(Object.entries(records).map(([id, r]) => [id,
      r.habitats ? { ...r, habitats: [...new Set(r.habitats.map(h => words[h] ?? h))] } : r]));
  }
  // And the ground it does best on in its author's words too (rocky_vale is rocky), and what it yields by its id.
  private static grown(records: Record<string, Plant>): Record<string, Plant> {
    const words = (aliases as unknown as { grounds?: Record<string, string> }).grounds ?? {};
    return Object.fromEntries(Object.entries(Canon.lived(records)).map(([id, p]) => [id, { ...p,
      ...p.yields ? { yields: Canon.yielded(id, p.yields) } : {},
      ...p.grounds ? { grounds: [...new Set(p.grounds.map(g => words[g] ?? g))] } : {} }]));
  }
  static readonly aliases = aliases as unknown as Record<Family, Record<string, string>>;
  static resolve(family: Family, id: string): string { return this.aliases[family]?.[id] ?? id; }
  // A kind of thing by its id or an old name for it (aliases.json: jeweled_dagger is dagger/jeweled), or a base and
  // what varies it (dagger/great/ironglass: see ItemOverlays), composed once.
  static item(id: string): ItemKind | undefined {
    const named = this.resolve('items', id);
    if (Object.hasOwn(this.items, named)) { return this.items[named]; }
    if (!ItemOverlays.composed(named)) { return undefined; }
    if (!this.composedItems.has(named)) {
      this.composedItems.set(named, ItemOverlays.compose(named, b => Object.hasOwn(this.items, b)
        ? this.items[b] : undefined));
    }
    return this.composedItems.get(named);
  }
  private static readonly composedItems = new Map<string, ItemKind | undefined>();
  // What a dealer in rare things buys: a wonder (data/catalog/items/wonders.json), or a thing of a rare make.
  static isWonder(id: string): boolean {
    return this.wonders.has(id) || ItemOverlays.rare(this.resolve('items', id));
  }
  // Orsino's background rows composed with Kyr's background kinds (see BackgroundCatalog).
  static readonly backgrounds: Record<string, CompiledBackground> = BackgroundCatalog.compile(
    orsinoBackgrounds.backgrounds,
    backgrounds as unknown as BackgroundTables, id => !!Canon.item(id),
    { kyr: professions.professions as unknown as Record<string, KyrProfession>,
      forms: forms.forms as Record<string, Forms> });
  static readonly backgroundKinds = (backgrounds as unknown as BackgroundTables).backgroundKindMeaning.groups;
  // Orsino prices adventuring in tens of gold pieces; Kyr's local economy prices a meal at two coins. A background's
  // gold is paid in the purse at a coin for every ten (Overlays.coins), and the reference says it so (OR-270).
  static readonly coinScale = 10;
  static coins(gold: number): number { return Math.round(gold / this.coinScale); }
  // A body's record (a species', a device's), by its id or an old name for it (aliases.json: fire_elemental is
  // elemental/fire_element), or a kind composed of a base and what varies it (golem/glass): the base, called by the
  // variations' words, living where the base and they say, the variations made with it (the owner, 6 November: one
  // archetype, its elements, materials and lineages overlays, never a chassis each). One with variantOf is its base
  // with the variant's declared fields laid over it. Cycles are errors.
  static creature(id: string, seen: string[] = []): Species {
    const named = this.resolve('species', id);
    if (named.includes('/')) {
      const [base, ...ids] = named.split('/');
      return this.vary(base!, this.creature(base!), ids);
    }
    // Every body the one chassis makes, a creature's (with a module's own kinds, installed as it loads) or a
    // device's: the contract they share (qualities, hit points, a natural strike, powers, nature).
    const own = this.species[named] ?? this.devices[named];
    if (!own) { throw new Error(`Unknown species ${id}`); }
    if (!own.variantOf) { return own; }
    if (seen.includes(id)) { throw new Error(`Species variant cycle: ${[...seen, id].join(' > ')}`); }
    const { variantOf, ...changes } = own;
    return { ...this.creature(variantOf, [...seen, id]), ...changes, variantOf };
  }
  // How a species meets a company: its own temperament, or for a monster the one its type has. An animal without
  // its own (a hare, a moth) has none, and lets the company be.
  static temperament(id: string): string | undefined {
    if (!this.isSpecies(id)) { return undefined; }
    return this.speciesTemperament(this.creature(id));
  }
  static speciesTemperament(s: Species): string | undefined {
    const byType = monsters.temperaments as Record<string, string>;
    return s.temperament ?? (s.kind === 'monster' ? byType[s.type ?? ''] : undefined);
  }
  static isAncestry(id: string): boolean { return Object.hasOwn(this.ancestries, id); }
  static isSpecies(id: string): boolean {
    if (!id) { return false; }
    const named = this.resolve('species', id);
    if (!named.includes('/')) { return Object.hasOwn(this.species, named); }
    const [base, ...ids] = named.split('/');
    return Object.hasOwn(this.species, base!) && ids.every(v => Object.hasOwn(this.variations, v));
  }
  static readonly variations = Canon.venom.variations;
  // A base and its variations as one kind (see creature).
  static vary(base: string, b: Species, ids: string[]): Species {
    const over = ids.map(v => this.variations[v]);
    if (over.some(v => !v)) { throw new Error(`Unknown species ${[base, ...ids].join('/')}`); }
    const breed = over.find(v => v?.name)?.name;
    const words = over.map(v => v!.name ? '' : v!.word).filter(Boolean).join(' '), name = breed ?? b.name;
    const habitats = [...new Set([...b.habitats ?? [], ...over.flatMap(v => v!.habitats ?? [])])];
    const abundance = over.map(v => v!.abundance).find(a => a !== undefined) ?? b.abundance;
    // A variation's temper where its base has none or only slips away (a great rat stands its ground); its type where
    // it makes the kind another (the skeletal are undead).
    const temper = over.map(v => v!.temperament).find(Boolean), type = over.map(v => v!.type).find(Boolean);
    const said = over.map(v => v!.says).join(', and ');
    const detail = `${said.charAt(0).toUpperCase()}${said.slice(1)}.`;
    return { ...b, ...Canon.stated(b, over as Overlay[]), name: words ? `${words.charAt(0).toUpperCase()}${words.slice(1)} ${name.toLowerCase()}` : name, variantOf: base,
      variations: [...b.variations ?? [], ...ids], ...habitats.length ? { habitats } : {},
      ...abundance !== undefined ? { abundance } : {},
      ...temper && (!b.temperament || b.temperament === 'wary') ? { temperament: temper } : {},
      ...type ? { type } : {},
      description: breed ? detail : `${b.description} This one is ${said}.`,
      looks: breed ? detail : this.looked(b.looks ?? b.description, detail, over.some(v => v!.axis === 'undeath')) };
  }
  // The dead of a kind look dead before they look like it: a church cat out of its grave had been "a lean tabby cat on
  // a wall-top" (its painting is the dead's too: CreaturePortraits).
  private static looked(kind: string, varied: string, dead: boolean): string {
    return dead ? `${varied} ${kind}` : `${kind} ${varied}`;
  }
  // What a variation that is a stat block makes of its base (see Overlay.hitDice): its Hit Dice in place of the base's
  // growth or fixed hit points, its routine and hide, its saves and the bonus its blows are struck at (a fixed stat
  // block's: FixedStatBlock), its defenses beside the base's, and the base's powers and nature less what it goes
  // without. A variation that says none of these leaves the base's as they are.
  private static first<K extends keyof Overlay>(over: Overlay[], k: K): Overlay[K] | undefined {
    return over.map(v => v[k]).find(Boolean);
  }
  private static stated(b: Species, over: Overlay[]): Partial<Species> {
    const said = { hitDice: this.first(over, 'hitDice'), attacks: this.first(over, 'attacks'),
      strikes: over.find(v => v.attacks)?.strikes, listedHp: over.find(v => v.hitDice)?.listedHp,
      armor: this.first(over, 'armor'), riders: this.first(over, 'riders'), damage: this.first(over, 'damage'),
      armorBonus: this.first(over, 'armorBonus'), saves: this.first(over, 'saves'),
      attackBonus: this.first(over, 'attackBonus'), actions: this.first(over, 'actions'),
      attributes: this.first(over, 'scores') };
    const defenses = over.flatMap(v => v.defenses ?? []);
    const forgone = new Set(over.flatMap(v => [...v.forgoes?.abilities ?? [], ...v.forgoes?.traits ?? []]));
    // Its base's fractions of the harm it goes without (the mummy's half of every blow): gone before its own are laid.
    const unresisted = new Set(over.flatMap(v => v.forgoes?.resistances ?? []));
    const kept = (b.defenses ?? []).filter(d => !(d.kind === 'resistance' && d.mode === 'fraction'
      && d.to.some(t => unresisted.has(t))));
    if (Object.values(said).every(x => x === undefined) && !defenses.length && !forgone.size && !unresisted.size) {
      return {};
    }
    const st = { ...b.statistics! };
    if (said.attacks && !said.strikes) { delete st.strikes; }
    // Hit Dice are the whole of its hit points: no growth, no fixed number beside them.
    if (said.hitDice) { delete st.growth; delete st.hitPoints; delete st.listedHp; }
    const stated = Object.fromEntries(Object.entries(said).filter(([, v]) => v !== undefined));
    return { statistics: { ...st, ...stated, ...said.attacks ? { weapon: said.attacks[0]! } : {} },
      ...defenses.length || unresisted.size ? { defenses: [...kept, ...defenses] } : {},
      ...b.abilities ? { abilities: b.abilities.filter(a => !forgone.has(a)) } : {},
      ...b.traits ? { traits: b.traits.filter(t => !forgone.has(t)) } : {} };
  }
  // A body made from its own record, not a person of a people: a creature or a device.
  static isBody(id: string): boolean { return this.isSpecies(id) || this.isDevice(id); }
  static isDevice(id: string): boolean { return Object.hasOwn(this.devices, id); }
  // One of the dead or a spirit who is a he or a she (pron_she), not an it: someone, if they keep the peace (a drowned
  // girl, a captain kneeling in his chapel), where a peaceable beast is an animal.
  // A condition by its id or any name it is known by, and by its id alone: the rules' port (src/ports/conditions.ts).
  static conditionOf(id: string): Condition | undefined { return this.conditions[this.resolve('conditions', id)]; }
  static conditionExact(id: string): Condition | undefined { return this.conditions[id]; }
  static conditionKey(id: string): string { return this.resolve('conditions', id); }
  // An ability by its id, and all of them: the rules' port (src/ports/abilities.ts).
  static study(way: string, level: number) { return Subschools.study(way, level); }
  static abilityOf(id: string): Ability | undefined { return this.abilities[id]; }
  static allAbilities(): [string, Ability][] { return Object.entries(this.abilities); }
  // A trait, a calling, by its id, and each table: the rules' ports (src/ports/traits.ts, src/ports/callings.ts).
  static traitOf(id: string): Trait | undefined { return this.traits[id]; }
  static traitTable(): Readonly<Record<string, Trait>> { return this.traits; }
  static callingOf(id: string): CharacterClass | undefined { return this.classes[id]; }
  static callingTable(): Readonly<Record<string, CharacterClass>> { return this.classes; }
  // What an ability's effects would write to the world before it is used (the effects port's lowering, OR-1101): its
  // harm of an element puts the thing it is cast at to that element's try, where the world says what the element does
  // and the thing suits it (Fire Bolt at the linen: tried(linen, burning)), as its healing does one who is hurt; a
  // condition it lays brings the company what the condition grants (Comprehend Languages: capable(party, lore)); a
  // verb it tries is tried (Knock: tried(door, opening)).
  static lower(effects: readonly Effect[], at: { world: World; actor: string; target: string }): Change[] {
    const w = at.world, call = Canon.call;
    const changes = effects.flatMap(e => {
      if (e.lowering) { return this.lowered(e, at); }
      if (e.kind === 'damage') { return this.put(w, at.target, this.elementOf(e.damageType)); }
      if (e.kind === 'heal') { return this.put(w, at.target, 'positive_energy'); }
      if (e.kind !== 'apply' || !w.relates('capable')) { return []; }
      return (this.conditionOf(e.status)?.grants ?? []).filter(g => !w.test(call('capable', at.actor, g)))
        .map(g => call('capable', at.actor, g));
    });
    return changes.map(c => ({ kind: 'assert' as const, call: c }));
  }
  // A thing put to an element's try, where the world says what the element does and the thing suits it.
  private static put(w: World, target: string, element: string | undefined): Call[] {
    if (!element || !['elementVerb', 'suits'].every(r => w.relates(r))) { return []; }
    return w.related('elementVerb', element).map(r => r.args[1]!).filter(v => w.test(Canon.call('suits', target, v))
      && !(w.relates('tried') && w.test(Canon.call('tried', target, v)))).map(v => Canon.call('tried', target, v));
  }
  // The world change a declared verb lowers to (OR-1332), its role bound to the place where it is aimed here, and
  // otherwise to what the act names: a lesson learned (Teach: learned(pupil, fire_ward)), a verb tried (Knock:
  // tried(door, opening)), for the world's rules to answer. One that turns on a condition or a save is not foreseen
  // without its resolution.
  private static lowered(e: Effect, at: { world: World; actor: string; target: string }): Call[] {
    const w = at.world, on = e.target === 'here' ? w.one('at', at.actor) : at.target;
    const change = on === undefined ? undefined : EffectShadows.lowered(e, { [e.target]: on });
    if (change?.kind !== 'assert') { return []; }
    if (e.when || e.save) { throw new Error(`Cannot forecast a conditional or resisted ${change.call.name} without its resolution`); }
    if (!w.relates(change.call.name)) { throw new Error(`The installed world does not declare ${change.call.name}`); }
    return w.test(change.call) ? [] : [change.call];
  }
  private static call(this: void, name: string, ...args: string[]) { return { kind: 'call' as const, name, args }; }
  // An ability's effects by its id, as the runtime reads them (a sentence parsed: CanonRuntime), given by the
  // composition root (src/canon/setting-install.ts), so that the catalog needs no parser of its own.
  static reader?: { effects(id: string): readonly Effect[] };
  static lowerAbility(id: string, at: { world: World; actor: string; target: string }): Change[] {
    return this.lower(this.reader?.effects(id) ?? [], at);
  }
  // The element a kind of harm lets loose where it lands (the effects port, src/ports/effects.ts): its own name, or the
  // vocabulary's for it (electric is lightning); physical harm none.
  static elementOf(damageType: string): string | undefined {
    if (this.rules.physicalDamage.includes(damageType)) { return undefined; }
    return this.rules.elements[damageType] ?? damageType;
  }
  // What kind of body an id is, for the bodies' port (src/ports/bodies.ts): a people's, the bestiary's or a device's.
  static bodyKind(id: string): BodyKind | undefined {
    return this.isAncestry(id) ? 'person' : this.isDevice(id) ? 'device' : this.isSpecies(id) ? 'creature' : undefined;
  }
  // The bestiary's tables, for its port (src/ports/bestiary.ts).
  static cataloguedKinds(): string[] { return this.catalogued; }
  static speciesId(id: string): string { return this.resolve('species', id); }
  static habitatTable(): Record<string, Habitat> { return this.habitats; }
  static plantTable(): Record<string, Plant> { return this.plants; }
  static speciesTable(): Record<string, Species> { return this.species; }
  static variationTable(): Record<string, Overlay> { return this.variations; }
  // The language's reading of the canon, for the vocabulary's port (src/ports/vocabulary.ts): made as it is asked,
  // since the vocabulary reads the canon in turn.
  static vocabulary(): VocabularyContext { return CanonVocabulary.context(); }
  // A material and a faith's domain by id, for their ports (src/ports/materials.ts, src/ports/belief.ts).
  static materialOf(id: string): Material | undefined {
    return Object.hasOwn(this.materials, id) ? this.materials[id] : undefined;
  }
  static domainOf(id: string): Domain | undefined {
    return Object.hasOwn(this.domains, id) ? this.domains[id] : undefined;
  }
  static soul(id: string, pronoun?: string): boolean {
    return this.isSpecies(id) && ['monster', 'spirit'].includes(this.creature(id).kind ?? '')
      && !!pronoun && pronoun !== 'pron_it';
  }
}
// The fantasy rules as the runtime asks of them (src/ports/installed.ts): their conditions, bodies and bestiary,
// materials, belief, vocabulary and catalog, abilities, traits, callings and rule constants, one installation;
// named the composition root's where they load, and a campaign's unless it brings its own.
export const FantasyRules: InstalledDomain = Object.freeze({
  id: 'fantasy-rules',
  conditions: { condition: Canon.conditionOf.bind(Canon), exact: Canon.conditionExact.bind(Canon),
    resolve: Canon.conditionKey.bind(Canon) },
  bodies: { kind: Canon.bodyKind.bind(Canon), soul: Canon.soul.bind(Canon) },
  bestiary: { creature: Canon.creature.bind(Canon), temperament: Canon.temperament.bind(Canon),
    isSpecies: Canon.isSpecies.bind(Canon), resolve: Canon.speciesId.bind(Canon),
    catalogued: Canon.cataloguedKinds.bind(Canon), habitats: Canon.habitatTable.bind(Canon),
    plants: Canon.plantTable.bind(Canon),
    species: Canon.speciesTable.bind(Canon), variations: Canon.variationTable.bind(Canon) },
  materials: { material: Canon.materialOf.bind(Canon) },
  belief: { domain: Canon.domainOf.bind(Canon) },
  vocabulary: { context: Canon.vocabulary.bind(Canon) },
  catalog: FantasyCatalog.domain,
  abilities: { ability: Canon.abilityOf.bind(Canon), all: Canon.allAbilities.bind(Canon),
    study: Canon.study.bind(Canon), familiar: BookFamilies.of.bind(BookFamilies) },
  traits: { one: Canon.traitOf.bind(Canon), table: Canon.traitTable.bind(Canon) },
  callings: { one: Canon.callingOf.bind(Canon), table: Canon.callingTable.bind(Canon) },
  effects: { element: Canon.elementOf.bind(Canon), lower: Canon.lowerAbility.bind(Canon), verb: FantasyVerbs.resolve },
  ruleConstants: Canon.rules,
});
Installed.base(FantasyRules);
