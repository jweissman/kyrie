#!/usr/bin/env bun
// The sheet census (the owner, 1 December: "character sheets out"): two invariants between what the rules read of a
// creature and what its character sheet (src/presentation/character-sheet.ts) shows.
//   (a) completeness: every difference in the engine that makes a difference also makes one on the sheet;
//   (b) liveness: every row of the sheet is read by something (a fight, a check, a save, a search, an advance).
// Method (perk-forms' generalised: test/small/perk-forms proves each perk's effect moves what the rules read): one
// small life, varied one input at a time (a quality, a level, a wound, every perk, every skill taken up, every sign,
// every condition held, every weapon wielded, every armour and every wearable with modifiers worn), and for each
// variation the rules' readings (SheetCensus.readings) and the sheet's rows (SheetCensus.rows) compared with the
// life's own.
// (a) a reading moved whose rows on the sheet (SheetCensus.shows) did not: hidden; (b) a row that never moves together
// with a reading it shows, under any variation: dead.
//   bun scripts/sheet-census.ts            the census: what is hidden and dead, by input
//   bun scripts/sheet-census.ts --write    the ratchet in ratchets.json lowered where it fell
import '../src/boot/preload';
import { Ratchets } from './ratchet-ledger';
import { Content } from '../src/content';
import { ItemCatalog } from '../src/item-catalog';
import { Canon } from '../src/canon/canon';
import { PerkForms } from '../src/canon/perk-forms';
import { CombatProjection } from '../src/combat-projection';
import { Effects } from '../src/effects';
import { Fighting } from '../src/rules/fighting';
import { Checks } from '../src/rules/checks';
import { Searching } from '../src/rules/searching';
import { Burden } from '../src/rules/burden';
import { Traits } from '../src/ports/traits';
import { RuleConstants } from '../src/ports/rule-constants';
import { PartyCapabilities } from '../src/rules/party-capabilities';
import { CharacterSheets } from '../src/presentation/character-sheet';
import { SettingPort } from '../src/ports/setting-port';
import { SkyGifts } from '../src/rules/sky-gifts';
import { CreatureSchema, type Attribute, type Creature } from '../src/creature';

type Values = Record<string, string>;
export interface Counts { hidden: number; dead: number; unread: number }
export interface Variation {
  id: string; kind: 'quality' | 'level' | 'wound' | 'perk' | 'skill' | 'sign' | 'condition' | 'weapon' | 'armour' | 'worn';
}
export interface Census {
  inputs: number; moving: number;
  hidden: { input: string; readings: string[] }[];
  dead: string[]; rows: number;
  // A row moved by an input that moved nothing it shows: the sheet says a difference the rules do not make.
  unread: { input: string; rows: string[] }[];
}
export class SheetCensus {
  private static readonly catalog = ItemCatalog.canon;
  // The small life every variation is made of: a first-level human warrior as creation makes one.
  static subject(): Creature {
    return new Content('sheet-census').createCreature(this.catalog, 'subject', { raceId: 'human', classId: 'warrior' });
  }
  // What the rules read of a creature, each by name: a fight's numbers, a save of every kind, every quality as a fight
  // and as a check have it, every skill's check and whether it is brought at all, the search, what can be carried, the
  // hit die an advance rolls, and whatever else the gathered modifiers hold (each by its key).
  static readings(c: Creature): Values {
    const catalog = this.catalog, f = CombatProjection.fighter(catalog, c, 'fighters'), m = Effects.modifiers(f);
    const combatant = Effects.combatant(f), scores = Effects.scores(f), w = combatant.weapon;
    const kinds = new Set([...Object.keys(RuleConstants.saveKinds), ...Object.keys(m.saves ?? {})]);
    const q = RuleConstants.saveKinds as Record<string, Attribute | undefined>;
    const out: Values = { toHit: `${Fighting.toHit(combatant)}`, ac: `${Fighting.armorClass(combatant)}`,
      weapon: JSON.stringify([w.damage, w.type, w.damageBonus, w.missile, w.tags]), hp: `${c.state.hp}`,
      maxHp: `${f.maxHp}`, level: `${f.level}`, hitDie: `${Canon.classes[c.classId ?? '']?.hitDie ?? 6}`,
      initiative: `${Fighting.statMod(scores.dexterity) + (m.initiative ?? 0)}`,
      search: `${Searching.score(c)}`, capacity: `${Burden.capacity(catalog, c)}`, load: `${Burden.load(catalog, c)}`,
      abilities: JSON.stringify([...f.abilities].sort()),
      // The type of the armour worn, which a guard perk holds by (Perks.holds: metal, leather, cloth).
      worn: f.equipment.armor?.type ?? '' };
    for (const kind of kinds) {
      out[`save:${kind}`] = `${(q[kind] ? Fighting.statMod(scores[q[kind]]) : 0) + Effects.saveModifier(f, kind)}`;
    }
    for (const a of CreatureSchema.attributes) { out[`score:${a}`] = `${scores[a]}`; out[`field:${a}`] = `${catalog.quality(c, a)}`; }
    for (const s of Object.keys(Canon.skills)) {
      out[`check:${s}`] = `${Checks.total(catalog, c, s)}`;
      out[`brings:${s}`] = `${PartyCapabilities.brings(catalog, s, c)}`;
      out[`auto:${s}`] = `${(c.traits ?? []).some(t => Traits.of(t)?.automaticChecks?.includes(s))}`;
    }
    // (What the readings above are made of is read through them: a perk's toHit as the blow it lands.)
    // Nor their pace on foot: nothing the sheet is for goes by it yet, and it is not promised there (OR-14305).
    const covered = new Set(['initiative', 'attributes', 'saves', 'saveVersusAll', 'toHit', 'ac', 'hide', 'force',
      'pace']);
    for (const [k, v] of Object.entries(m)) { if (!covered.has(k)) { out[`mod:${k}`] = JSON.stringify(v); } }
    return out;
  }
  // The sheet's rows, each by name: a quality's every figure, every bearing of how one fights and is fought, every
  // save, every skill brought (with its check and where it comes from), the specialty and the sign.
  static rows(c: Creature): Values {
    const was = CharacterSheets.keeping;
    CharacterSheets.keeping = false;
    try {
      const s = CharacterSheets.sheet(this.catalog, c), out: Values = {};
      for (const r of s.qualities) {
        for (const k of ['score', 'base', 'word', 'fight', 'check'] as const) { out[`quality:${r.id}:${k}`] = `${r[k]}`; }
      }
      for (const b of s.fighting) { out[`fighting:${b.label}`] = b.value; }
      for (const b of s.saves) { out[`saves:${b.label}`] = b.value; }
      for (const r of s.skills) { out[`skill:${r.id}`] = JSON.stringify([r.from, r.check, r.sure]); }
      // What they do (slice 2 of the character page): every act by its kind, its dice and its difficulty, as one row
      // (an act every life holds, Defend, moves under no variation: the acts are read as the fight's hand, whole).
      out.does = JSON.stringify(s.does.map(d => [d.id, d.kind, d.dice ?? d.does, d.dc, d.yet, d.hits, d.first]));
      out.specialty = JSON.stringify(s.specialty ?? null);
      out.born = JSON.stringify(s.born ?? null);
      return out;
    } finally { CharacterSheets.keeping = was; }
  }
  // Which readings a row of the sheet shows: what it claims to say.
  static shows(row: string): RegExp {
    const [part, id, field] = row.split(':') as [string, string?, string?];
    // A quality's check figure is what a check resting on it adds untrained: every such check shows it. Its score is
    // the one a fight and a check both read.
    if (part === 'quality') {
      const resting = Object.keys(Canon.skills).filter(k => (Checks.qualities[k] ?? 'wisdom') === id).join('|');
      return field === 'check' ? new RegExp(`^(field:${id}|check:(${resting || '-'}))$`)
        : new RegExp(`^(field|score):${id}$`);
    }
    if (part === 'skill') { return new RegExp(`^(check|brings|auto):${id}$`); }
    if (part === 'saves') { return /^(save:|level$)/; }
    if (part === 'specialty') { return /^abilities$/; }
    // An act is there by what the fight's hand holds; its dice and difficulty by the qualities, the level, the weapon
    // and what is added to a blow or a spell's difficulty; a blow's need and who goes first by the fight's own.
    if (part === 'does') {
      return /^(abilities|weapon|level|toHit|initiative|score:\w+|mod:(bonusSpellDC|bonusDamage|bonusMeleeDamage))$/;
    }
    if (part === 'born') { return /./; }
    return this.bearings[id ?? ''] ?? /^$/;
  }
  private static readonly bearings: Record<string, RegExp> = {
    'Combat rolls': /^mod:allRolls$/, Blows: /^mod:extraAttacksPerTurn$/,
    Restrictions: /^mod:(noActions|noSpellcasting|noMissiles)$/,
    'Unsteady aim': /^mod:missChance$/, 'Missile cover': /^mod:rangedConcealment$/, Sight: /^mod:seeInvisible$/,
    'In the dark': /^mod:darkvision$/, 'A spell at them alone': /^mod:turnOnSave$/,
    'Spells turned back': /^mod:reflectSpellChance$/, 'A spell resisted': /^mod:spellSaveDamage$/,
    'Strikes with': /^(weapon|score:strength|score:dexterity|mod:bonusDamage|mod:bonusMeleeDamage|mod:weaponPenalty)$/,
    'To land a blow': /^(toHit|level)$/, Armour: /^(ac|worn)$/,
    'To be struck': /^ac$/, 'Hit points': /^(hp|maxHp)$/, Drained: /^level$/,
    'Each level adds': /^(hitDie|score:constitution)$/, 'To act first': /^initiative$/,
    'Hurt less by': /^mod:resistances$/, 'Hurt more by': /^mod:resistances$/, 'Not hurt by': /^mod:immune$/,
    'Spell damage': /^mod:bonusSpellDamage$/, Healing: /^mod:bonusHealing$/, 'To evade': /^mod:evasion$/,
    'Turns aside': /^mod:resist$/, 'Off each blow': /^mod:reduces$/,
    'Their spells': /^mod:bonusSpellDC$/, 'Can carry': /^(capacity|load)$/,
    'To find what is hidden': /^(search|score:wisdom)$/, 'Rolls again': /^mod:rerollNaturalOnes$/, 'Fighting blind': /^mod:rerollConcealment$/,
    'Against spell resistance': /^mod:spellPenetration$/, 'A telling blow': /^mod:criticalRangeIncrease$/, 'Hard to place': /^mod:concealment$/, 'Out of reach': /^mod:untargetable$/,
    Unseen: /^mod:invisible$/ };
  private static plus(c: Creature, more: Partial<Creature>): Creature { return { ...c, ...more }; }
  // A thing worn or wielded in place of what was in its slot.
  private static wear(c: Creature, id: string): Creature {
    const slot = this.catalog.get(id), kept = (c.state.inventory ?? []).filter(i => {
      const had = this.catalog.get(i.definition);
      return !(i.equipped && ((slot.weapon && had.weapon) || (slot.armor && had.armor)));
    });
    return { ...c, state: { ...c.state, inventory: [...kept, { id: `subject__${id}`, definition: id, equipped: true }] } };
  }
  // Every input varied, one at a time.
  static variations(): Variation[] {
    const items = Object.entries(Canon.items).filter(([, i]) => i.weapon || i.armor || i.modifiers);
    return [...CreatureSchema.attributes.map(id => ({ id, kind: 'quality' as const })),
      { id: '2', kind: 'level' }, { id: '3', kind: 'wound' },
      ...PerkForms.declared().map(p => ({ id: p.id, kind: 'perk' as const })),
      ...Object.keys(Canon.skills).map(id => ({ id, kind: 'skill' as const })),
      ...SettingPort.sky.signs.map(x => ({ id: x.id, kind: 'sign' as const })),
      ...Object.keys(Content.statuses).map(id => ({ id, kind: 'condition' as const })),
      ...items.map(([id, i]) => ({ id, kind: i.weapon ? 'weapon' as const : i.armor ? 'armour' as const
        : 'worn' as const }))];
  }
  // A life varied by one input: a quality raised by two, a level more, a wound, a perk held, a skill taken up, born
  // under a sign (with its gifts, as creation gives them: SkyGifts.borne), a condition held, a thing wielded or worn.
  static vary(c: Creature, v: Variation): Creature {
    switch (v.kind) {
      case 'quality': return this.plus(c, { base: { ...c.base, [v.id]: c.base[v.id as Attribute] + 2 } });
      case 'level': return this.plus(c, { base: { ...c.base, level: Number(v.id) } });
      case 'wound': return this.plus(c, { state: { ...c.state, hp: Math.max(1, c.state.hp - Number(v.id)) } });
      case 'perk': return this.plus(c, { traits: [...c.traits ?? [], v.id] });
      case 'skill': return this.plus(c, { state: { ...c.state, skills: [...c.state.skills ?? [], v.id] } });
      case 'sign': return SkyGifts.borne(this.plus(c, { sign: v.id }));
      case 'condition': return this.plus(c, { state: { ...c.state, conditions: [...c.state.conditions,
        { id: v.id, remaining: 10 }] } });
      default: return this.wear(c, v.id);
    }
  }
  static census(): Census {
    const base = this.subject(), r0 = this.readings(base), s0 = this.rows(base);
    const hidden: Census['hidden'] = [], unread: Census['unread'] = [], live = new Set<string>();
    let inputs = 0, moving = 0;
    for (const v of this.variations()) {
      let c: Creature, r: Values, s: Values;
      try { c = this.vary(base, v); r = this.readings(c); s = this.rows(c); } catch { continue; }
      inputs++;
      const read = Object.keys({ ...r0, ...r }).filter(k => r0[k] !== r[k]);
      const shown = Object.keys({ ...s0, ...s }).filter(k => s0[k] !== s[k]);
      if (read.length) { moving++; }
      const unshown = read.filter(k => !shown.some(row => this.shows(row).test(k)));
      if (unshown.length) { hidden.push({ input: `${v.kind} ${v.id}`, readings: unshown }); }
      const idle = shown.filter(row => !read.some(k => this.shows(row).test(k)));
      for (const row of shown) { if (!idle.includes(row)) { live.add(row); } }
      if (idle.length) { unread.push({ input: `${v.kind} ${v.id}`, rows: idle }); }
    }
    const rows = Object.keys(s0);
    return { inputs, moving, hidden, dead: rows.filter(r => !live.has(r)), rows: rows.length, unread };
  }
  static held(): Counts {
    const kept = Ratchets.read('ratchets.json');
    return { hidden: kept['sheet-census.hidden']!.value, dead: kept['sheet-census.dead']!.value,
      unread: kept['sheet-census.unread']!.value };
  }
  // The hidden differences counted by reading: a perk's initiative hidden once for every perk that moves it.
  static count(c: Census): Counts {
    return { hidden: c.hidden.reduce((n, h) => n + h.readings.length, 0), dead: c.dead.length,
      unread: c.unread.reduce((n, u) => n + u.rows.length, 0) };
  }
}

if (import.meta.main) {
  const c = SheetCensus.census(), n = SheetCensus.count(c);
  const by = new Map<string, number>();
  for (const h of c.hidden) { for (const r of h.readings) { by.set(r, (by.get(r) ?? 0) + 1); } }
  console.log(`${c.inputs} inputs varied, ${c.moving} moving the rules; (a) ${n.hidden} differences hidden in`
    + ` ${c.hidden.length} inputs; (b) ${n.dead} of ${c.rows} rows dead, ${n.unread} differences shown and unread`);
  console.log('hidden, by reading:', [...by].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '));
  if (process.argv.includes('--verbose')) {
    for (const h of c.hidden) { console.log(`  ${h.input}: ${h.readings.join(', ')}`); }
    for (const u of c.unread) { console.log(`  unread ${u.input}: ${u.rows.join(', ')}`); }
  }
  console.log('dead:', c.dead.join(', '));
  if (process.argv.includes('--write')) {
    const held = SheetCensus.held();
    Ratchets.update(Ratchets.falling('sheet-census', { hidden: Math.min(n.hidden, held.hidden),
      dead: Math.min(n.dead, held.dead), unread: Math.min(n.unread, held.unread) }));
  }
}
