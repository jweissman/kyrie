import { Charms } from './rules/charms';
import { Shots } from './rules/shots';
import { SettingPort } from './ports/setting-port';
import { Persona } from './ports/persona';
import { Roles } from './ports/roles';
import { Callings } from './ports/callings';
import { ItemCatalog } from './item-catalog';
import { Materials } from './ports/materials';
import { Conditions } from './ports/conditions';
import { Bodies } from './ports/bodies';
import { DailyUses, type Daily } from './rules/daily-uses';
import { ActorValues } from './rules/actor-values';
export type Attribute = 'strength' | 'dexterity' | 'intelligence' | 'wisdom' | 'constitution' | 'charisma';
export type Attributes = Record<Attribute, number>;
// by: the creature that applied it (Orsino's `by`, read by forceTarget). barrier, absorbs (by kind of harm) and tempHp
// (temporary hit points): what is left of what it puts between harm and its holder (see Pools). images: how many of its
// figments are left (see Images).
// waits: laid on its holder by another, it has not yet had its holder's turn to tell on, and does not run down until
// it has (a stun laid after its holder had acted ran out before it cost a turn: the architecture review's A5).
export interface ConditionInstance {
  id: string; remaining: number; source?: string; clock?: 'owner-turn' | 'world-time' | 'until-removed';
  by?: string; barrier?: number; absorbs?: Record<string, number>; tempHp?: number; images?: number;
  waits?: boolean; dispellable?: true; casterLevel?: number;
  dispelGroup?: string;
  // The spell that lets its caster keep choosing a body until this very condition ends.
  shapechange?: string;
  disbelief?: { difficulty: number; seen: string[]; pierced: string[] };
  // A physical grip depends on the continued presence of the creature named by "by".
  grapple?: true;
  // What it was laid with, its caster's throw (see ConditionAmount).
  amount?: number;
  // The steps danced so far of a figure not yet finished, by their kinds, in order (Figures).
  steps?: readonly string[];
  recalled?: string[];
  // The save its holder makes again on each turn it loses to it, a success ending it (see ShakingOff).
  again?: { kind: string; difficulty: number };
  // An ability check spends the turn and has neither save bonuses nor a limit on successes.
  escape?: { stat: string; difficulty: number };
}
// charges: the uses a charged thing has left (a wand), where it has been used; its kind's charges until then.
export interface ItemInstance {
  id: string; definition: string; equipped?: boolean; charges?: number;
  // What it is made of, where that is not its kind's own (a longsword of silver: data/catalog/materials.json): a weapon
  // of a material carries what the material passes (engine-pressure.md, section 3).
  material?: string;
  // The hit points it has left, where it has lost any (Breaking); at none it is broken, and gives nothing.
  hits?: number;
}
// raceId is what the creature is: an ancestry (a person, who has a class) or a species (which has none).
export interface Creature {
  alignment?: import('./rules/catalog-schema').Alignment;
  id: string; name: string; raceId: string; classId?: string; backgroundId?: string; professionId?: string;
  traits?: string[]; generation?: { trace: string[] };
  // A painting chosen to be them, by its id in the collection: the protagonist's, chosen at creation.
  likeness?: string;
  // The sign of Imbar's sky they were born under (data/imbar/sky.json), the protagonist's, chosen at creation.
  sign?: string;
  // The country a life began in (the terrain its region was rolled with), for a perk offered there (OR-6094).
  terrain?: string;
  // Who a person is, in eco's twenty-six graded words, as the person template drew them (see Persona): twenty-six
  // digits of 1 to 6 in the template's order. None of a creature that is not a person.
  persona?: string;
  // The role they have at heart, one of sixteen, drawn with the persona (see Roles).
  role?: string;
  // What it is beside its kind (data/catalog/variations.json): old, of iron, of the red lineage; kept as it was made.
  variations?: string[];
  base: Attributes & {
    maxHp: number; maxMana: number; speed: number; level: number; abilities: string[];
    // A caster's spell slots by spell level (index 0 is first level); state.slots are those not yet spent.
    maxSlots?: number[];
  };
  state: {
    hp: number; mana: number; gold: number; experience: number; slots?: number[];
    // The spell prepared in each slot, by spell level, and those of them not yet cast (see Spellcasting).
    spellHistory?: Record<string, number>;
    prepared?: string[][]; ready?: string[][];
    // What levels gained have still to be spent: developments (a point of a quality, or a skill), spells to learn,
    // feats to take. A development is counted as `qualities`, the name it had when a point was all it could be.
    advances?: { qualities: number; spells: number; feats?: number; perks?: number };
    // The skills taken up with developments, beyond what background, calling and gear bring (see Advancement).
    skills?: string[];
    // The places a spell of theirs stands in, at most four, and the charm in the socket of each (Shots).
    sockets?: import('./rules/shots').Socket[];
    // The charms it has alone in a slot, and those grafted on its spells for good (Charms, DR-727).
    charms?: import('./rules/charms').Charmed;
    learnedAbilities: string[]; conditions: ConditionInstance[]; inventory?: ItemInstance[];
    // What it has used today of what it can do only so often a day, until it rests (see DailyUses).
    daily?: Daily;
    // The animal that answers its call (Call Animal Companion), the same one each time: its kind and its name.
    companion?: Companion;
  };
}
export interface Companion { raceId: string; name: string }

export class CreatureSchema {
  // What levels have still to give, and the skills taken up with them.
  static validateProgress(creature: Creature, catalog: ItemCatalog) {
    const advances = creature.state.advances;
    const counts = advances ? [advances.qualities, advances.spells, advances.feats ?? 0, advances.perks ?? 0] : [];
    if (!counts.every(n => Number.isSafeInteger(n) && n >= 0)) {
      throw new Error(`Invalid advances: ${creature.id}`);
    }
    const skills = creature.state.skills ?? [];
    if (!Array.isArray(skills) || skills.some(id => typeof id !== 'string' || !id) || new Set(skills).size !== skills.length) {
      throw new Error(`Invalid skills: ${creature.id}`);
    }
    if (!DailyUses.validate(creature.state.daily)) { throw new Error(`Invalid uses a day: ${creature.id}`); }
    const c = creature.state.companion;
    if (c !== undefined && (typeof c.name !== 'string' || !c.name || typeof c.raceId !== 'string'
      || !catalog.isBody(c.raceId))) {
      throw new Error(`Invalid companion: ${creature.id}`);
    }
  }
  static readonly attributes: Attribute[] = ActorValues.attributes;
  // What was chosen to be them: a likeness, a painting's id; a sign, one of Imbar's sky's.
  private static marks(creature: Creature) {
    if (creature.alignment !== undefined
      && !['lawful good', 'neutral good', 'chaotic good', 'lawful neutral', 'neutral', 'chaotic neutral', 'lawful evil', 'neutral evil', 'chaotic evil'].includes(creature.alignment)) {
      throw new Error(`${creature.id}: unknown alignment ${creature.alignment}`);
    }
    if (creature.likeness !== undefined && (typeof creature.likeness !== 'string' || !creature.likeness)) {
      throw new Error(`${creature.id}: a likeness is a painting's id`);
    }
    if (creature.sign !== undefined && !SettingPort.sky.signs.some(x => x.id === creature.sign)) {
      throw new Error(`${creature.id}: a sign is one of Imbar's sky`);
    }
    if (creature.persona !== undefined && !Persona.valid(creature.persona)) {
      throw new Error(`${creature.id}: a persona is twenty-six graded words, each of 1 to 6`);
    }
    if (creature.role !== undefined && !Roles.valid(creature.role)) {
      throw new Error(`${creature.id}: a role is one of the sixteen, not ${creature.role}`);
    }
  }
  private static duplicates(conditions: ConditionInstance[]): boolean {
    const seen = new Set<string>();
    for (const c of conditions) {
      const key = `${c.id}:${c.source ?? ''}`;
      if (seen.has(key) && Conditions.of(c.id)?.stacking !== 'independent') { return true; }
      seen.add(key);
    }
    return false;
  }
  static validate(creature: Creature, catalog: ItemCatalog) {
    if (Object.hasOwn(creature.base, 'scores')) {
      throw new Error('Legacy score/modifier creature data requires migration');
    }
    if (![creature.id, creature.name, creature.raceId].every(v => typeof v === 'string' && v.length)) {
      throw new Error('Creature needs identity, name and kind');
    }
    CreatureSchema.marks(creature);
    if (catalog.isBody(creature.raceId) ? creature.classId !== undefined
      : !(Bodies.isPerson(creature.raceId) || catalog.ancestry(creature.raceId)) || typeof creature.classId !== 'string' || !Callings.of(creature.classId)) {
      throw new Error(`${creature.id}: a person has an ancestry and a class; a species creature has no class`);
    }
    const values = [creature.base.level, creature.base.maxHp, creature.base.maxMana, creature.base.speed,
      creature.state.hp, creature.state.mana, creature.state.gold, creature.state.experience,
      ...this.attributes.map(key => creature.base[key])];
    if (!values.every(v => Number.isSafeInteger(v) && v >= 0) || creature.base.maxHp < 1 || creature.base.level < 1
      || creature.state.hp > creature.base.maxHp || creature.state.mana > creature.base.maxMana) {
      throw new Error(`Invalid creature statistics: ${creature.id}`);
    }
    if (this.attributes.some(key => creature.base[key] < 1)) { throw new Error('Invalid ability score'); }
    const most = creature.base.maxSlots ?? [], left = creature.state.slots ?? [];
    if (most.length !== left.length || [...most, ...left].some(n => !Number.isSafeInteger(n) || n < 0)
      || left.some((n, i) => n > most[i]!)) { throw new Error(`Invalid spell slots: ${creature.id}`); }
    // Each level's ready spells are some of the spells prepared in it, one per unspent slot.
    const prepared = creature.state.prepared, ready = creature.state.ready;
    if (prepared && (!ready || prepared.length !== most.length || ready.length !== most.length
      || prepared.some((p, i) => p.length > most[i]! || ready[i]!.length !== left[i]
        || ready[i]!.some(id => ready[i]!.filter(x => x === id).length > p.filter(x => x === id).length)))) {
      throw new Error(`Invalid prepared spells: ${creature.id}`);
    }
    this.validateProgress(creature, catalog);
    const inventory = creature.state.inventory ?? [];
    if (!Array.isArray(inventory) || inventory.some(i => !i.id || !i.definition
      || (i.equipped !== undefined && typeof i.equipped !== 'boolean') || (i.material && !Materials.known(i.material)))
      || new Set(inventory.map(i => i.id)).size !== inventory.length) { throw new Error('Invalid item inventory'); }
    const slots = inventory.filter(i => i.equipped).map(i => catalog.get(i.definition).slot);
    inventory.forEach(i => catalog.get(i.definition));
    if (slots.some(s => !s || slots.filter(t => t === s).length > ItemCatalog.holds(s))) {
      throw new Error('Invalid equipment slots');
    }
    const grants = creature.base.abilities;
    const learned = creature.state.learnedAbilities;
    if (!Array.isArray(grants) || !Array.isArray(learned)
      || [...grants, ...learned].some(id => typeof id !== 'string' || !id)
      || new Set([...grants, ...learned]).size !== grants.length + learned.length) {
      throw new Error('Invalid creature abilities');
    }
    if (!Shots.stand(creature.state.sockets, [...grants, ...learned], creature.state.charms)) { throw new Error('Invalid spell sockets'); }
    if (!Charms.valid(creature.state.charms, creature.base.level)) { throw new Error('Invalid charms'); }
    if (!Array.isArray(creature.state.conditions) || creature.state.conditions.some(c =>
      (c.clock !== undefined && !['owner-turn', 'world-time', 'until-removed'].includes(c.clock))
      || typeof c.id !== 'string' || !c.id || !Number.isSafeInteger(c.remaining) || c.remaining < 1)
      || this.duplicates(creature.state.conditions)) {
      throw new Error('Invalid creature conditions');
    }
  }
}
