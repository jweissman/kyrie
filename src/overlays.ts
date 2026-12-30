import { type Instance, ModuleWriter } from 'kyr-lang';
import { Callings } from './ports/callings';
import { CharacterFacts } from './rules/character-facts';
import { Coinage } from './rules/coinage';
import { Identities } from './rules/identities';
import { Loadouts } from './rules/loadouts';
import type { CompiledBackground } from './rules/background-catalog';
import { ItemCatalog, type ItemDefinition } from './item-catalog';
import { ItemTraits } from './item-traits';
import { PartyCapabilities } from './rules/party-capabilities';
import { NearestNames } from './nearest-names';
import type { Attribute, Creature } from './creature';
import type { CreatureGenerationContext } from './content';

export interface Overlay {
  role: 'background' | 'profession'; name: string;
  attributes: Partial<Record<Attribute, number>>; gold: number; requiredClass?: string;
  skills?: string[]; gear?: string[]; offers?: { kind: string; text: string; fee: number }[]; routine?: string;
  contact?: { channel: 'tavern' | 'temple' | 'market' | 'road'; text: string; alone?: true };
  // The kind of life a background is one of (data/catalog/backgrounds.json).
  kind: string;
}
// A compiled module with the creatures it makes, whose gear is declared in it (a campaign's instance is one).
export interface Geared extends Instance {
  campaign?: { creatures: readonly { id: string; context: CreatureGenerationContext }[] };
}
export interface Contribution { kind: 'skill' | 'gear' | 'gold' | 'attribute' | 'offer'; value: string; source: string }

// Professions and backgrounds adapted from Orsino's backgroundModifier table. An overlay contributes typed effects to
// one canonical character, each tagged with its source; it never defines a second kind of actor.
export class Overlays {
  // Made from the setting's backgrounds when first asked (the setting gives them at boot, not as this loads), and
  // again if it gives others.
  static get catalog(): Record<string, Overlay> {
    const backgrounds = CharacterFacts.given.backgrounds();
    if (this.made?.from !== backgrounds) { this.made = { from: backgrounds, catalog: Overlays.overlays(backgrounds) }; }
    return this.made.catalog;
  }
  private static made?: { from: Readonly<Record<string, CompiledBackground>>; catalog: Record<string, Overlay> };
  private static overlays(backgrounds: Readonly<Record<string, CompiledBackground>>): Record<string, Overlay> {
    return Object.fromEntries(Object.entries(backgrounds)
      .map(([id, b]) => [id, { role: b.use, kind: b.kind, name: b.name, attributes: b.attributes, gold: b.gold,
        ...b.requiredClass ? { requiredClass: b.requiredClass } : {}, ...b.skills ? { skills: b.skills } : {},
        ...b.gear ? { gear: b.gear } : {}, ...b.offers ? { offers: b.offers } : {},
        ...b.routine ? { routine: b.routine } : {}, ...b.contact ? { contact: b.contact } : {} }]));
  }
  static has(id: string, role?: Overlay['role']): boolean {
    const o = this.catalog[id];
    return !!o && (!role || o.role === role);
  }
  static get(id: string): Overlay {
    const o = this.catalog[id];
    if (!o) { throw new Error(`Unknown overlay ${id}`); }
    return o;
  }
  static of(c: { backgroundId?: string; professionId?: string }): [string, Overlay][] {
    return [c.backgroundId, c.professionId].filter((id): id is string => !!id && this.has(id))
      .map(id => [id, this.get(id)]);
  }
  // Its creature's and its kind's, as a Kyr id: a composed kind keeps its variations after a slash (shortbow/small, a
  // small foe's), which no id read as Kyr can hold, and a fallen kobold's bow could not be taken ("Invalid predicate":
  // OR-4703, found by the escape walkers). Each slash is an underscore (test/small/gear-ids holds every kind so).
  static gearId(creatureId: string, kind: string): string { return `${creatureId}__${kind.replaceAll('/', '_')}`; }
  // A coin for every ten of Orsino's gold pieces (the setting's coinage, as Canon.coins reckons it).
  static get coinScale(): number { return Coinage.given.scale(); }
  static coins(o: Overlay): number { return Math.round(o.gold / this.coinScale); }
  // Each there is, and of the kind it is given as.
  static named(context: { backgroundId?: string; professionId?: string }, who: string) {
    for (const [field, role] of [['backgroundId', 'background'], ['professionId', 'profession']] as const) {
      const id = context[field], is = id && this.catalog[id]?.role;
      if (is && is !== role) {
        throw new Error(`${who}: ${id} is a ${is}, not a ${role}: write ${is === 'background' ? 'Background' : 'Profession'} ${id}.`);
      }
      if (id && !is) { throw new Error(`${who}: ${this.unknown(role, id)}`); }
    }
  }
  // Conflicts are errors: wrong role, a class requirement the character lacks, unknown gear.
  static validate(context: { classId?: string; backgroundId?: string; professionId?: string }, who: string,
    catalog: ItemCatalog) {
    this.named(context, who);
    for (const [id, o] of this.of(context)) {
      const cls = context.classId ?? '';
      if (o.requiredClass && cls !== o.requiredClass && !cls.includes(o.requiredClass)) {
        throw new Error(`${who}: the ${id} overlay requires the ${o.requiredClass} class`);
      }
      for (const kind of o.gear ?? []) { catalog.get(kind); }
    }
  }
  // Few trades are a profession's (what somebody offers and is found by); any other is what they come from.
  private static unknown(role: Overlay['role'], id: string): string {
    const names = Object.keys(this.catalog).filter(k => this.catalog[k]!.role === role);
    return NearestNames.unknown(role, id, names, 'professions')
      + (role === 'profession' ? '; any other trade is a Background, or only what their Role says' : '');
  }
  // A life whose purse the wealth chart sets (charted: Wealth) keeps none of its trade's coin besides.
  static apply(creature: Creature, charted?: boolean) {
    for (const [, o] of this.of(creature)) {
      for (const [k, v] of Object.entries(o.attributes)) {
        creature.base[k as Attribute] = Math.max(1, creature.base[k as Attribute] + v);
      }
      if (!charted) { creature.state.gold += this.coins(o); }
      for (const kind of o.gear ?? []) {
        const id = this.gearId(creature.id, kind);
        const inventory = creature.state.inventory ??= [];
        if (!inventory.some(i => i.id === id)) { inventory.push({ id, definition: kind }); }
      }
    }
  }
  // Equipment a person is authored to carry: one instance of each kind, equipped where its slot is free.
  static carry(catalog: ItemCatalog, creature: Creature, kinds: string[]) {
    if (!kinds.length) { return; }
    const inventory = creature.state.inventory ??= [];
    for (const kind of kinds.map(k => catalog.itemId(k))) {
      const slot = catalog.get(kind).slot, id = this.gearId(creature.id, kind);
      if (inventory.some(i => i.id === id)) { continue; }
      const free = slot && !inventory.some(i => i.equipped && catalog.get(i.definition).slot === slot);
      inventory.push({ id, definition: kind, ...free ? { equipped: true } : {} });
    }
  }
  // What a person of a class carries from the start besides arms and armour, as Orsino's classes do (a warrior's
  // torch and pole, a thief's tools): those the item catalog has. Whoever sets out on the road carries a light, a
  // candle that weighs nothing (a ranger went down into a pitch-dark barrow with none, and found none to buy: the
  // cold evaluation); a torch too was a load that slowed a companion carrying weight-stones.
  // A ranger's kit has a bow whatever is in the hand: creation's card sells bow, spear and woodcraft, and one with as
  // much Strength as Dexterity had set out with a sword and nothing to shoot (the blind reader, OR-12756).
  static classGear(catalog: ItemCatalog, c: { raceId?: string; classId?: string; outfit?: 'own' }): string[] {
    if (!c.classId || c.outfit === 'own' || (c.raceId && catalog.isBody(c.raceId))) { return []; }
    const klass = Callings.of(Identities.given.resolve('classes', c.classId));
    const light = klass && klass.adventuring !== false ? ['candle'] : [];
    return [...new Set([...klass?.startingGear ?? [], ...light])].map(k => ItemCatalog.wielded(c.raceId, k))
      .filter(k => catalog.has(k));
  }
  // Declare the same things creation puts in the pack so surrender and death can leave them in the world.
  static speciesGear(catalog: ItemCatalog, c: { raceId?: string; outfit?: 'own' }): string[] {
    if (!c.raceId || c.outfit === 'own' || !catalog.isBody(c.raceId)) { return []; }
    const kit = catalog.creature(c.raceId).outfit;
    return kit ? [kit.weapon, ...kit.armor ? [kit.armor] : []] : [];
  }
  // The weapons and armour a person might start with: Orsino draws them from the class's tables during creation, so
  // every candidate is declared and only the drawn ones are ever owned.
  static startingCandidates(
    catalog: ItemCatalog, c: { raceId?: string; classId?: string; weapon?: string; armor?: string },
  ): string[] {
    if (c.raceId && catalog.isBody(c.raceId)) { return []; }
    const named = c.classId ? Callings.of(Identities.given.resolve('classes', c.classId)) : undefined;
    if (c.classId && !named) { throw new Error(`No calling ${c.classId}: it is none of ${Object.keys(Callings.table()).join(', ')}`); }
    const classes = named ? [named] : Object.values(Callings.table()).filter(k => k.adventuring !== false);
    const held = (c.weapon ? [c.weapon] : classes.flatMap(k => k.weapons)).map(w => ItemCatalog.wielded(c.raceId, w));
    const tables = [...held,
      ...c.armor ? [c.armor] : classes.flatMap(k => k.armor)];
    return [...new Set(tables.filter(k => catalog.find(k) && !catalog.find(k)!.weapon?.natural))];
  }
  static contributions(c: { backgroundId?: string; professionId?: string }): Contribution[] {
    return this.of(c).flatMap(([id, o]) => [
      ...(o.skills ?? []).map(value => ({ kind: 'skill' as const, value, source: id })),
      ...(o.gear ?? []).map(value => ({ kind: 'gear' as const, value, source: id })),
      ...(o.offers ?? []).map(value => ({ kind: 'offer' as const, value: value.kind, source: id })),
      ...Object.entries(o.attributes).map(([k, v]) => ({ kind: 'attribute' as const, value: `${k} ${v > 0 ? '+' : ''}${v}`, source: id })),
      { kind: 'gold' as const, value: String(this.coins(o)), source: id }]);
  }
  static skills(c: { backgroundId?: string; professionId?: string }): string[] { return PartyCapabilities.taught(c); }
  // Gear exists in the world as item entities so that rules can see who holds what.
  // What each kind of thing a module knows of is worth (its catalog value), so that whoever deals in it will pay:
  // set once, by the module that first names the kind. A treasure is any dealer's in valuables; anything else is
  // the trade's that sells its like (data/rules/belongings.kyr, sell_ware), and a wonder the dealer's in rare things.
  static declareWorth(instance: Instance, catalog: ItemCatalog) {
    const module = instance.module, measured = new Set(module.measures.map(m => m.name)), set = Overlays.set;
    if (!measured.has('worth')) { return; }
    // A trade by whatever name the rules were installed under (rules__trade_arms), under each if more than once.
    const classes = module.entities.filter(x => x.type === 'tradeclass').map(x => x.id);
    const traded = module.relations.some(r => r.name === 'tradeOf') && classes.length > 0;
    for (const e of module.entities.filter(x => x.type === 'itemkind')) {
      const item = catalog.find(e.id), trades = item?.category === 'treasure' ? [] : this.trades(e.id, item);
      if (!item?.value || item.category !== 'treasure' && !(traded && trades.length)) { continue; }
      module.initial.push(set('worth', e.id, item.value),
        ...item.category === 'treasure' ? [Overlays.fact('valuable', e.id)] : [],
        ...classes.filter(c => trades.some(t => c === t || c.endsWith(`__${t}`)))
          .map(t => Overlays.fact('tradeOf', e.id, t)),
        // What a dealer pays: half its worth, at least one.
        ...measured.has('dealerPays') ? [set('dealerPays', e.id, Math.max(1, Math.floor(item.value / 2)))] : []);
    }
  }
  // What a world is made with (its constants), not what play writes.
  private static fact(name: string, ...args: string[]) {
    return { kind: 'assert' as const, call: ModuleWriter.call(name, ...args) };
  }
  private static set(name: string, id: string, value: number) {
    return { kind: 'set' as const, call: ModuleWriter.call(name, id), value: { kind: 'number' as const, value } };
  }
  // The trades that buy a kind of thing back: what it is, and a wonder (data/catalog/items/wonders.json) the dealer's
  // in rare things besides. What a body fights with is no one's to buy.
  static trades(id: string, item?: ItemDefinition): string[] {
    if (!item || item.weapon?.natural) { return []; }
    const by: Record<string, string> = { weapon: 'trade_arms', armor: 'trade_arms', gear: 'trade_gear',
      tool: 'trade_gear', equipment: 'trade_gear', consumable: 'trade_remedies' }, wonder = ItemCatalog.wonder(id),
      category = item.category ?? '';
    // A magic sword is a smith's to buy as well; a ring or a wand only the rare dealer's.
    const own = wonder && ['equipment', 'consumable'].includes(category) ? undefined : by[category];
    return [...own ? [own] : [], ...wonder ? ['trade_rare'] : []];
  }
  // Among its campaign's kinds (see ItemCatalog.among).
  static declareGear(instance: Geared, catalog: ItemCatalog) {
    // What the module declares already, kept as entities are added (a scan of every entity for each kind of each
    // creature's gear had been quadratic in a world's people: the lead's profile of 27 November).
    const module = instance.module, declared = new Set(module.entities.map(e => e.id));
    for (const c of instance.campaign?.creatures ?? []) {
      const carried = (c.context.gear ?? []).map(k => catalog.itemId(k));
      // A loadout's things among them (Loadouts): undeclared, a harness, its sword, a scroll or a ring that a life
      // began with could be neither taken up, put off, used nor given, each one's page offering only "Back" (OR-12494).
      const lot = Loadouts.of(c.context.perk).filter(k => catalog.has(k));
      const gear = c.context.outfit === 'own' ? [carried, lot] : [...this.of(c.context).map(([, o]) => o.gear ?? []),
        carried, lot, this.speciesGear(catalog, c.context),
        this.startingCandidates(catalog, c.context), this.classGear(catalog, c.context)];
      for (const kinds of gear) {
        for (const kind of kinds) {
          const id = this.gearId(c.id, kind);
          if (declared.has(id)) { continue; }
          if (!declared.has(kind)) {
            module.entities.push({ id: kind, type: 'itemkind', name: catalog.get(kind).name }); declared.add(kind);
          }
          module.entities.push({ id, type: 'item', name: ItemCatalog.called(catalog.get(kind)) }); declared.add(id);
          module.initial.push({ kind: 'assert', call: { kind: 'call', name: 'itemKind', args: [id, kind] } });
        }
      }
    }
    ItemTraits.assert(module, catalog);
  }
}
