import { Caches, parseAbility, type Amount, type Area, type ArenaAbility } from 'kyr-lang';
import { Canon, type Family } from './canon';
import { ItemOverlays } from './item-overlays';
import { FantasyVerbs } from './fantasy-verbs';
import { Amounts } from '../rules/amounts';
import { Perks } from '../rules/perks';
import type { PerkAt, RuntimeItem } from '../ports/catalog';
import type { Ability, Condition, Hooks, ItemKind, Modifiers, Perk, Species } from '../rules/catalog-schema';

export type { PerkAt, RuntimeItem } from '../ports/catalog';

// Lowers the canonical catalogs into the shapes the executor reads: the ability list for AbilityUse, condition
// definitions for Effects, item definitions for ItemCatalog, and the passive modifiers of traits.
export class CanonRuntime {
  static resolve(family: Family, id: string): string { return Canon.resolve(family, id); }
  static item(id: string): ItemKind | undefined { return Canon.item(id); }
  static itemIds(): string[] { return Object.keys(Canon.items); }
  // The old names of things, each with what it names now (jeweled_dagger: dagger/jeweled).
  static itemAliases(): Readonly<Record<string, string>> { return Canon.aliases.items ?? {}; }
  // A people's own natural weapons and their damage (a lizardfolk's bite, 1d4).
  static natural(raceId: string): Record<string, string> | undefined { return Canon.ancestries[raceId]?.natural; }
  // A people's natural armour, its hide (a lizardfolk's scales).
  static hide(raceId: string): number | undefined { return Canon.ancestries[raceId]?.hide; }
  // The weapon a wielder of a people fights with, of its own size (the SRD's: an ogre's club is a great club, a
  // goblin's a small one): the kind with its size laid over it, where the kind takes one and has none already.
  private static readonly sized: Record<string, string> = { small: 'small', large: 'great' };
  static wielded(raceId: string | undefined, kind: string): string {
    const overlay = this.sized[(raceId && Canon.ancestries[raceId]?.size) || ''];
    if (!overlay || kind.split('/').slice(1).some(o => ItemOverlays.overlays[o]?.axis === 'size')) { return kind; }
    return Canon.item(`${kind}/${overlay}`) ? `${kind}/${overlay}` : kind;
  }
  // What a dealer in rare things buys (see Canon.isWonder).
  static isWonder(id: string): boolean { return Canon.isWonder(id); }
  static isBody(id: string): boolean { return Canon.isBody(id); }
  static isVariation(id: string): boolean { return Object.hasOwn(Canon.variations, id); }
  static vary(id: string, species: Species, variations: string[]): Species {
    return Canon.vary(id, species, variations);
  }
  static temperament(species: Species): string | undefined { return Canon.speciesTemperament(species); }
  private static withAliases<T>(family: Family, entries: Record<string, T>): Record<string, T> {
    const out = { ...entries };
    for (const [alias, target] of Object.entries(Canon.aliases[family] ?? {})) {
      if (entries[target]) { out[alias] = entries[target]; }
    }
    return out;
  }
  private static amount(text: string): Amount { return Amounts.of(text); }
  // How many Hit Dice a creature has, for an effect that reads them (#hitDice: Sleep's pool, a save's difficulty):
  // a fixed stat block's own count (2d12+3 is two), else one a level, never reconstructed from its hit points.
  static hitDice({ raceId, level }: { raceId: string; level: number }): number {
    const hd = Canon.isBody(raceId) ? Canon.creature(raceId).statistics?.hitDice : undefined;
    if (!hd) { return level; }
    let dice = this.blocks.get(hd);
    if (dice === undefined) {
      const count = Amounts.dice(hd).reduce((n, d) => n + d.count, 0);
      this.blocks.set(hd, dice = count / Number(/\/\s*(\d+)\s*$/.exec(hd)?.[1] ?? 1));
    }
    return dice || level;
  }
  // What a stat block's Hit Dice come to, by how it writes them: read for every amount a creature of one throws, and
  // parsed again each time (OR-10492).
  private static readonly blocks = Caches.make<string, number>({ name: 'stat blocks\' Hit Dice', layer: 'setting',
    scope: 'process', weigh: CanonRuntime.weighed, most: 500 });
  private static weighed(key: string): number { return Caches.text(key) + 8; }
  static ability(id: string, a: Ability): ArenaAbility {
    const common = { cost: a.cost ?? 0, cooldown: this.recharge(id, a), ...a.spell ? { spell: a.spell } : {},
      ...a.level !== undefined ? { level: a.level } : {}, ...a.requires ? { requires: a.requires } : {},
      ...a.windup ? { windup: a.windup } : {}, ...a.uses !== undefined ? { uses: a.uses } : {},
      ...a.world ? { world: a.world } : {},
      ...this.area(id, a) ? { area: this.area(id, a)! } : {},
      ...a.resist ? { resist: { kind: a.resist.kind, difficulty: this.amount(a.resist.difficulty) } } : {} };
    if (a.effects) { return { id, name: a.name, effects: a.effects, ...common, description: a.description ?? a.name }; }
    return { ...parseAbility(id, a.name, a.effect!, FantasyVerbs.resolve),
      description: (a.world && a.description) || a.effect!, ...common };
  }
  // The shape of what it lets loose, its own or the rules' for it (Orsino's areas name none: see Positions).
  static area(id: string, a: Ability): Area | undefined {
    return a.area ?? (['burst', 'cone', 'line'] as const).find(shape => Canon.rules.combat.areas[shape].includes(id));
  }
  // The turns an ability rests after use. Orsino rests every one of its skills that names none for three (Combat.ts:
  // action.cooldown || 3), all but the moves every fighter has (a weapon's blow, waiting, getting away); Kyr had read
  // the unnamed as none, so Second Wind healed and Sweep laid a foe prone every turn, and every reckoning fought with
  // them so (the OWN-28 diagnosis). Kyr's own techniques (Guard) and Orsino's spells (which spend a slot) rest as they
  // say.
  static recharge(id: string, a: Ability): number {
    const { technique, free } = Canon.rules.combat.recharge;
    // An Orsino skill is an entry of its registry's ability family (ability:second_wind).
    const skill = a.kind === 'technique' && a.source?.orsino?.split(':')[0] === 'ability';
    return a.recharge ?? (skill && !free.includes(id) ? technique : 0);
  }
  // An ability that does nothing Kyr can execute, in a fight or out of one (the SRD adaptation briefing, §14): its
  // record's effects are none, and it is no move the rules resolve themselves (waiting). It stays in the catalog, for
  // the Encyclopedia to say it is not playable, and is never learned, prepared, granted or offered. A power whose doing
  // is the world's (Ability.world) does nothing of its own either: the act that invokes it does.
  static referenceOnly(id: string): boolean {
    const a = Canon.abilities[Canon.resolve('abilities', id)];
    if (!a || Canon.rules.combat.recharge.free.includes(id) || a.world) { return false; }
    return a.effects ? a.effects.length === 0 : !a.effect?.trim();
  }
  // Whether an ability can be played: known, with nothing recorded it cannot run, and not reference only.
  static playable(id: string): boolean {
    const a = Canon.abilities[Canon.resolve('abilities', id)];
    return !!a && !a.unsupported && !this.referenceOnly(id);
  }
  // Every ability Kyr can execute. Entries recorded as unsupported, or reference only, stay in the catalog but are
  // never offered.
  static abilities(): ArenaAbility[] {
    const own = Object.fromEntries(Object.entries(Canon.abilities).filter(([id]) => this.playable(id))
      .map(([id, a]) => [id, this.ability(id, a)]));
    const all = { ...this.withAliases('abilities', own) };
    for (const deity of Object.values(Canon.deities)) {
      const b = deity.blessing;
      if (b) { all[b.id] = this.ability(b.id, { name: b.name, kind: 'technique', effect: b.effect }); }
    }
    for (const [id, p] of Object.entries(Canon.rules.procedures)) {
      all[id] = this.ability(id, { name: p.name, kind: 'technique', effect: p.effect });
    }
    return Object.entries(all).map(([id, a]) => ({ ...a, id }));
  }
  // The conditions and the abilities as the fight reads them, lowered once (Content's and the rules' Ontology alike).
  static statusTable(): Record<string, Condition> { return this.lowConditions ??= this.conditions(); }
  static arena(): ArenaAbility[] { return this.lowAbilities ??= this.built?.() ?? this.abilities(); }
  // The abilities as this engine's build lowered them, given by the page's worker alone (WorkerAbilities): lowered
  // there afresh by the first creature read, some 760 of them, and the rules read by the grammar for the verbs a few
  // are written in, they had stood between Play and the first press answered (OR-13225).
  static built?: () => ArenaAbility[];
  private static lowConditions?: Record<string, Condition>;
  private static lowAbilities?: ArenaAbility[];
  static conditions(): Record<string, Condition> {
    return this.withAliases('conditions', Object.fromEntries(Object.entries(Canon.conditions)
      .filter(([, c]) => !c.unsupported)));
  }
  static items(): Record<string, RuntimeItem> {
    const own = Object.fromEntries(Object.entries(Canon.items).map(([id, i]) => [id, this.lowered(i)]));
    // An old name for a thing composed of a base and what varies it (jeweled_dagger: dagger/jeweled) is that thing.
    const composed = Object.entries(Canon.aliases.items ?? {}).filter(([, to]) => !own[to] && Canon.item(to))
      .map(([alias, to]) => [alias, this.lowered(Canon.item(to)!)]);
    return { ...this.withAliases('items', own), ...Object.fromEntries(composed) };
  }
  // What the executor reads of a kind of thing.
  static lowered(i: ItemKind): RuntimeItem {
    return { name: i.name, description: i.description, ...i.value !== undefined ? { value: i.value } : {},
      ...i.mass !== undefined ? { mass: i.mass } : {}, ...i.carries !== undefined ? { carries: i.carries } : {},
      ...i.category ? { category: i.category } : {}, ...i.slot ? { slot: i.slot } : {},
      ...i.grants?.skill ? { capability: i.grants.skill } : {},
      ...i.grants?.ability ? { ability: i.grants.ability } : {},
      ...i.modifiers ? { modifiers: i.modifiers } : {}, ...i.hooks ? { hooks: i.hooks } : {},
      ...i.weapon ? { weapon: i.weapon } : {}, ...i.armor ? { armor: i.armor } : {},
      ...i.breaks ? { breaks: i.breaks } : {}, ...i.spares ? { spares: true } : {},
      ...i.use ? { use: i.use } : {}, ...i.casterLevel !== undefined ? { casterLevel: i.casterLevel } : {},
      ...i.fuel ? { fuel: i.fuel } : {}, ...i.food ? { food: true } : {},
      ...i.charts ? { charts: true } : {},
      ...i.charges ? { charges: i.charges } : {}, ...i.tool ? { tool: i.tool } : {},
      ...i.aids ? { aids: i.aids } : {}, ...i.serves ? { serves: i.serves } : {},
      ...i.charm ? { charm: i.charm } : {}, ...i.socket ? { socket: i.socket } : {},
      ...i.material ? { material: i.material } : {} } as RuntimeItem;
  }
  // The permanent modifiers and hooks of the traits a creature holds, with the perks that hold only somewhere (in a
  // forest) or with something (a heavy weapon) when they do.
  static passives(traits: string[] = [], at: PerkAt = {}): { modifiers: Modifiers[]; hooks: Hooks[] } {
    const held = [...new Set(traits.map(id => Canon.resolve('traits', id)))].map(id => {
      const t = Canon.traits[id];
      if (!t) { throw new Error(`Unknown trait ${id}`); }
      return t;
    });
    const conditional = held.flatMap(t => (t.perks ?? [])
      .filter(p => (p.environment || p.weapon || p.armor) && this.holds(p, at)));
    return { modifiers: [...held.map(t => t.modifiers), ...conditional.map(p => p.modifiers)], hooks: [] };
  }
  // Whether a conditional perk holds (see Perks.holds).
  static holds(perk: Perk, at: PerkAt): boolean { return Perks.holds(perk, at); }
}
