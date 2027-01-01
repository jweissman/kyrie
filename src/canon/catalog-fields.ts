import { Canon } from './canon';
import type { Homeland } from '../rules/catalog-schema';

// The fields each catalog record may have (the SRD adaptation briefing, §14: unknown fields are errors at every
// catalog boundary). A field Kyr does not read is refused as the canon loads, never carried inert: the unicorn's `dr`
// and `resist` had sat in its record, read by nothing, while its card promised a defense it did not have. These lists
// are the schema's (src/rules/catalog-schema.ts), kept with it; a field added there is added here, or the catalog
// refuses it.
const source = ['orsino', 'kyr', 'fidelity', 'notes', 'srd35', 'conversion'];
const fields = {
  species: ['outfit', 'name', 'description', 'variantOf', 'type', 'kind', 'alignment', 'looks', 'material', 'requires', 'abundance', 'alone',
    'least', 'statistics', 'abilities', 'traits', 'defenses', 'resistances', 'temperament', 'habitats', 'water',
    'variations',
    'portrait', 'worth', 'omits', 'source', 'tongues'],
  statistics: ['attributes', 'hitPoints', 'hitDie', 'hitDice', 'listedHp', 'level', 'weapon', 'armor', 'primary', 'actions',
    'attacks', 'strikes', 'growth', 'riders', 'damage', 'armorBonus', 'saves', 'attackBonus', 'hide'],
  ability: ['name', 'kind', 'description', 'effect', 'effects', 'cost', 'recharge', 'windup', 'spell', 'level',
    'resist', 'requires', 'uses', 'area', 'unsupported', 'source', 'recharges', 'world'],
  condition: ['name', 'description', 'lifetime', 'modifiers', 'hooks', 'trigger', 'turnedBy', 'duration', 'saveKind', 'law',
    'compel', 'forceTarget', 'guard', 'braces', 'privateTime', 'turnSpells', 'weaponEnhancement', 'strike', 'interposes', 'fixes', 'missileWard', 'supersedes', 'breakOnDamage',
    'bindsSoul', 'confined', 'prevents', 'blocksDescriptor', 'namedLimit', 'stopsSpell', 'spellSave', 'rear', 'pursuit', 'singleAction', 'seesImages', 'counters', 'spellResistance', 'drains', 'stacking', 'omits', 'unsupported', 'source', 'grants',
    'begins', 'ends', 'unheld', 'perAmount', 'castingDC', 'aura', 'form', 'dance'],
  trait: ['name', 'category', 'description', 'modifiers', 'requires', 'perks', 'excludes', 'spellAccess', 'grants',
    'omits', 'unsupported', 'source', 'skills', 'automaticChecks', 'carries', 'discipline', 'checks', 'reach',
    'tongue', 'perk'],
  item: ['name', 'category', 'description', 'value', 'slot', 'use', 'casterLevel', 'modifiers', 'weapon', 'armor',
    'breaks', 'spares', 'hooks', 'fuel', 'food', 'charts', 'charges', 'grants', 'unsupported', 'source', 'tool', 'aids', 'serves', 'omits', 'rank', 'portrait',
    'points', 'tier', 'drops', 'idle', 'charm', 'socket',
    'mass', 'carries'],
  weapon: ['damage', 'type', 'kind', 'weight', 'missile', 'intercept', 'natural', 'tags', 'triggers'],
  armor: ['ac', 'weight', 'type'],
  ancestry: ['name', 'description', 'nameGroup', 'classes', 'playable', 'attributes', 'traits', 'forbiddenTraits',
    'techniques', 'feature', 'source', 'account', 'build', 'ages',
    'homeland', 'size', 'hide', 'natural', 'portrait', 'tongues', 'difficult'],
  class: ['name', 'description', 'life', 'defined', 'becomes', 'regard', 'gather', 'paid', 'goodSaves',
    'hitDie', 'attributes',
    'gold', 'abilities', 'besides', 'playable', 'adventuring', 'standing', 'skills', 'learns', 'practice', 'specializations', 'weapons', 'armor',
    'startingGear', 'features', 'proficiencies', 'slots',
    'spellcasting', 'powers', 'drawn', 'rank', 'omits', 'source', 'mystical', 'difficult'],
  skill: ['name', 'description', 'source', 'rests', 'means', 'several'],
  plant: ['name', 'looks', 'habitats', 'source', 'portrait', 'uses', 'abundance', 'stand', 'yields', 'gathered',
    'count', 'cut', 'grounds', 'climates'],
  deity: ['name', 'epithet', 'domains', 'gender', 'observance', 'blessing', 'source'],
  domain: ['name', 'alignment', 'description', 'spellDomain', 'blessing', 'source'],
  material: ['name', 'kind', 'hardness', 'looks', 'source', 'passes'],
  outfit: ['ancestry', 'weapon', 'armor', 'attackBonus', 'damageBonus', 'damage'],
  habitat: ['encounters', 'name', 'orsino', 'covers', 'terrains', 'sites', 'forms', 'water', 'shore'],
  variation: ['innateSpells', 'axis', 'name', 'word', 'says', 'kinds', 'attributes', 'health', 'abilities', 'traits', 'hint', 'habitats',
    'abundance', 'resistances', 'types', 'weapon', 'material', 'temperament', 'type', 'source', 'hitDice', 'listedHp', 'defenses',
    'attacks', 'armor', 'forgoes', 'unplaced', 'riders', 'damage', 'armorBonus', 'saves',
    'attackBonus', 'strikes', 'actions', 'portrait', 'scores'],
} as const;
type Record_ = Record<string, unknown>;

export class CatalogFields {
  static readonly fields: Readonly<Record<keyof typeof fields, readonly string[]>> = fields;
  // The terrains a people may be from (Ancestry.homeland): the owner's eight principal terrains and the marsh.
  static readonly homelands: readonly Homeland[] = ['plains', 'coast', 'desert', 'valley', 'waste', 'sky', 'mountain',
    'woodland', 'marsh'];
  // Every resolved record's fields (after Orsino's generated entries and Kyr's hand-written ones are merged, as the
  // canon reads them), and the fields of what each holds: a body's statistics, a weapon's and armour's stats, a source.
  static problems(): string[] {
    const families: [keyof typeof fields, Record<string, unknown>][] = [['species', Canon.species],
      ['species', Canon.devices], ['ability', Canon.abilities], ['condition', Canon.conditions], ['trait', Canon.traits],
      ['item', Canon.items], ['ancestry', Canon.ancestries], ['class', Canon.classes], ['skill', Canon.skills],
      ['plant', Canon.plants], ['deity', Canon.deities], ['domain', Canon.domains], ['material', Canon.materials],
      ['habitat', Canon.habitats], ['variation', Canon.variations]];
    return [...families.flatMap(([family, records]) => Object.entries(records)
      .filter(([id]) => !Canon.installed.has(id))
      .flatMap(([id, r]) => CatalogFields.of(`${family} ${id}`, family, r as Record_))),
    ...Object.entries(Canon.habitats).flatMap(([id, h]) => (h.encounters ?? [])
      .filter(k => !k.includes('/') || !Canon.isSpecies(k) || !Canon.creature(k).statistics?.hitDice)
      .map(k => `habitat ${id}: expected a fixed composed creature, got ${k}`)),
    ...Object.entries(Canon.traits).flatMap(([id, t]) => (t.automaticChecks ?? [])
      .filter(s => !Canon.skills[s] || !t.skills?.includes(s))
      .map(s => `trait ${id}: automatic check ${s} must name a granted skill`)),
    ...Object.entries(Canon.traits).flatMap(([id, t]) => (t.carries ?? []).filter(kind => !Canon.item(kind))
      .map(kind => `trait ${id}: carries unknown item ${kind}`))];
  }
  private static of(where: string, family: keyof typeof fields, r: Record_): string[] {
    const nested = { species: ['statistics', 'outfit'], item: ['weapon', 'armor'] } as Record<string, (keyof typeof fields)[]>;
    return [...CatalogFields.unknown(where, r, fields[family]),
      ...(nested[family] ?? []).filter(key => r[key] && typeof r[key] === 'object')
        .flatMap(key => CatalogFields.unknown(`${where} ${key}`, r[key] as Record_, fields[key])),
      ...r.source && typeof r.source === 'object' ? CatalogFields.unknown(`${where} source`, r.source as Record_, source)
        : []];
  }
  private static unknown(where: string, r: Record_, known: readonly string[]): string[] {
    return Object.keys(r).filter(k => !known.includes(k)).map(k => `${where}: unknown field ${k}`);
  }
}
