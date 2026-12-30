import type { Amount, ArenaAbility } from 'kyr-lang';
import type { ItemCatalog } from '../item-catalog';
import type { Creature } from '../creature';
import type { Fighter } from '../model';
import { AbilityIndex } from '../rules/ability-index';
import { SpellModes } from '../rules/spell-modes';
import { CombatProjection } from '../combat-projection';
import { Effects } from '../effects';
import { Callings } from '../ports/callings';
import { Fighting } from '../rules/fighting';
import { Amounts } from '../rules/amounts';
import { DailyUses } from '../rules/daily-uses';
import { OutsideFight } from '../rules/outside-fight';
import { Repertoire } from '../rules/repertoire';
import { MechanicsText } from './mechanics-text';
import { SpellLines } from './spell-lines';
import { SpellSchools } from './spell-schools';
import { BattleLines } from './battle-line';

// What a member does (the character page's section B,
// doc/design/character-page-2026-12-11.md (archived: docs-prune-2026-12-28), slice 2): every act
// they can choose, each labelled by its kind, with its dice where it throws any, worked out by the rules a fight reads
// (the fight's hand: Battle.usable), never written beside them. A blow is the weapon's; a cantrip is cast at will; a
// spell takes a slot of its level, and one of a level the member has no slot for yet is said as not yet (Fighting.
// maxSpellLevel, which the fight's hand reads); an ability is the calling's or a thing's (a card worn).
export interface DoesRow {
  id: string; name: string; kind: 'blow' | 'cantrip' | 'spell' | 'ability';
  // A spell's level; a spell of a level the member cannot cast yet is `yet: true`, and no fight offers it.
  level?: number; yet?: boolean;
  // One that can be cast outside a fight, on one of the company it would do good (OutsideFight).
  afield?: true;
  // What it throws, specialised to the member ("1d8+2 slashing", "1d6 per caster level, to 5d6 fire"), and its
  // average where its dice have one; or, where it throws nothing, what it does in a few words ("wards you lightly").
  dice?: string; average?: number; does?: string;
  // What it spends ("1st-level slot", "2 power points") and how many uses are left before a rest, where counted.
  cost?: string; left?: number;
  // What it waits on before a fight offers it, where anything ("while preparing to charge", "with a spear in hand").
  needs?: string;
  // A blow's: what the die must show to land it on one unarmoured, and what is added to the roll for going first.
  hits?: number; first?: number;
  // The difficulty a foe saves against, where it is resisted: the one a cast rolls against (AbilityUse).
  dc?: number;
  // Where it comes from: the weapon in hand, the calling, a spellbook (arcane), a god's sign (divine), a thing worn.
  from: 'weapon' | 'calling' | 'book' | 'sign' | 'gear' | 'innate';
  // The rule in full, read in place (the page's one disclosure).
  text: string;
  // Its school's or domain's emblem (SpellSchools), drawn in ink beside it, never a colour.
  emblem?: string;
}
// A caster's slots by level, each slot its prepared spell and whether it is still ready; and the difficulty most of
// their resisted spells share (a spell whose own differs says its own on its row).
export interface SpellSlots {
  dc?: number;
  levels: { level: number; ready: number; spent: number; slots: { id: string; name: string; ready: boolean }[] }[];
}

// A spell known and within their power, in a fight or outside one, by its name and what it does in a line.
export interface KnownSpell { id: string; name: string; does: string }

export class DoesRows {
  static of(catalog: ItemCatalog, c: Creature, f = CombatProjection.fighter(catalog, c, 'fighters'),
    b = BattleLines.of(catalog, c, f)): { does: DoesRow[]; known: KnownSpell[]; spellcasting?: SpellSlots } {
    const values = Effects.context(f), weapon = Effects.combatant(f).weapon;
    const routine = f.stowed && f.equipment.routine;
    const sequence = routine && routine.length > 1
      ? 'Strike in order with ' + routine.map(w => w.name + ' (' + w.damage + ')').join(', ') + '. The first blow hits'
      : 'Hits';
    const blow: DoesRow = { id: weapon.missile ? 'ranged' : 'melee', name: weapon.name, kind: 'blow', dice: b.blow,
      average: b.average, hits: b.hits, first: b.first, from: 'weapon',
      text: `${sequence} on ${b.hits} or more against one unarmoured; ${b.first >= 0 ? `+${b.first}` : `−${-b.first}`} to act first.` };
    const most = Fighting.maxSpellLevel(f.level);
    const held = f.abilities.map(id => AbilityIndex.find(Repertoire.given.abilities(), id))
      .filter((a): a is ArenaAbility => !!a && !f.stock?.[a.id] && !(f.stowed && f.abilitySources?.[a.id]));
    const acts = held.filter(a => !a.world).map(a => this.row(a, f, values, most));
    const order = { blow: 0, ability: 1, cantrip: 2, spell: 3 } as const;
    const does = [blow, ...acts.sort((x, y) => order[x.kind] - order[y.kind] || (x.level ?? 0) - (y.level ?? 0))];
    const slots = this.slots(f, does);
    const known = this.known(c, held.filter(a => !f.innateSpells?.[a.id]
      && !f.abilitySources?.[a.id] && (a.spell?.level ?? 0) <= most));
    return { does, known, ...slots ? { spellcasting: slots } : {} };
  }
  // The spells known, the greatest first and those cast at will last; of a level, those chosen before the one every
  // life of the calling has (a mage's Light).
  private static known(c: Creature, held: ArenaAbility[]): KnownSpell[] {
    const taught = Callings.table()[c.classId ?? '']?.abilities ?? [];
    return held.filter(a => a.spell).sort((x, y) => y.spell!.level - x.spell!.level
      || Number(taught.includes(x.id)) - Number(taught.includes(y.id)))
      .map(a => ({ id: a.id, name: a.name, does: SpellLines.of(a) }));
  }
  private static row(a: ArenaAbility, f: Fighter, values: Record<string, number>, most: number): DoesRow {
    const level = a.spell?.level ?? 0, kind = a.spell ? level ? 'spell' : 'cantrip' : 'ability';
    const power = f.innateSpells?.[a.id];
    if (power) { values = { ...values, castingLevel: power.castingLevel }; }
    const thrown = this.thrown(a, values), dc = this.dc(a, values), cost = MechanicsText.price(a);
    const left = level && !power ? undefined : DailyUses.left(f, a);
    return { id: a.id, name: a.name, kind, ...level ? { level } : {}, ...level > most && !power ? { yet: true } : {},
      ...a.spell && OutsideFight.safe(a.id) ? { afield: true as const } : {},
      ...thrown ?? { does: this.short(SpellLines.of(a)) }, ...cost && kind === 'ability' ? { cost } : {},
      ...left !== undefined ? { left } : {}, ...dc !== undefined ? { dc } : {}, ...this.needs(a, f),
      from: power ? 'innate' : f.abilitySources?.[a.id] ? 'gear' : a.spell ? a.spell.tradition === 'divine' ? 'sign' : 'book' : 'calling',
      text: SpellModes.bodies(a.id) ?? MechanicsText.full(a, values), ...SpellSchools.field([a.id]) };
  }
  // What it waits on, as the fight's hand reads it (Battle.usable: a condition held or not, a weapon that sets
  // against a charge), where the member does not have it now.
  private static needs(a: ArenaAbility, f: Fighter): { needs?: string } {
    const r = a.requires, held = new Set(f.statuses.map(s => s.id));
    const needs = [r?.status && !held.has(r.status) ? `while ${MechanicsText.conditionName(r.status)}` : '',
      r?.notStatus && held.has(r.notStatus) ? `not while ${MechanicsText.conditionName(r.notStatus)}` : '',
      r?.interceptWeapon && f.equipment?.weapon?.intercept !== true ? 'with a spear in hand' : ''].filter(Boolean);
    return needs.length ? { needs: needs.join(', ') } : {};
  }
  // What it does in a few words: a long line (a spray's every colour) said up to its list, the whole in its rule.
  private static short(line: string): string {
    return line.length > 72 && line.includes(':') ? line.slice(0, line.indexOf(':')) : line;
  }
  // The first harm or healing it throws, as the member's own figures make it, and its average.
  private static thrown(a: ArenaAbility, values: Record<string, number>):
    { dice: string; average?: number } | undefined {
    const e = a.effects.find(x => x.kind === 'damage' || x.kind === 'heal' || x.kind === 'drain') as
      { kind: string; amount?: Amount; damageType?: string } | undefined;
    if (!e?.amount) { return undefined; }
    const dice = MechanicsText.amount(e.amount, values).replace(/ \([^()]*\)$/, '');
    // A harm of no kind ("untyped") is said by its dice alone.
    const kind = e.damageType === 'untyped' ? '' : e.damageType ?? '';
    const said = e.kind === 'damage' ? `${dice} ${kind}`.trim() : e.kind === 'heal' ? `Heals ${dice}`
      : `Drains ${dice}`;
    const average = this.mean(e.amount, values);
    return { dice: said, ...average !== undefined && /\d/.test(dice) ? { average } : {} };
  }
  private static mean(amount: Amount, values: Record<string, number>): number | undefined {
    try {
      const n = Amounts.mean(amount, values);
      return Number.isFinite(n) && n > 0 ? Math.round(n * 10) / 10 : undefined;
    } catch { return undefined; }
  }
  // The difficulty a foe saves against: its resist's, else its first effect's save, read as a cast reads it
  // (AbilityUse.perform: the expression with the caster's values).
  static dc(a: ArenaAbility, values: Record<string, number>): number | undefined {
    const save = a.effects.find(e => 'save' in e && e.save) as { save?: { difficulty?: Amount } } | undefined;
    const said = a.resist?.difficulty ?? save?.save?.difficulty;
    if (!said) { return undefined; }
    try { return Math.floor(Amounts.mean(said, values)); } catch { return undefined; }
  }
  // The slots by level, and the difficulty most of the castable resisted spells share.
  private static slots(f: Fighter, does: DoesRow[]): SpellSlots | undefined {
    const prepared = f.prepared ?? [], ready = f.ready ?? [];
    const dcs = does.filter(d => (d.kind === 'spell' || d.kind === 'cantrip') && !d.yet && d.dc !== undefined)
      .map(d => d.dc!);
    if (!prepared.length && !dcs.length) { return undefined; }
    const levels = prepared.map((ids, i) => {
      const left = [...ready[i] ?? []];
      const slots = ids.map(id => {
        const at = left.indexOf(id);
        if (at >= 0) { left.splice(at, 1); }
        return { id, name: AbilityIndex.find(Repertoire.given.abilities(), id)?.name ?? id, ready: at >= 0 };
      });
      const n = slots.filter(s => s.ready).length;
      return { level: i + 1, ready: n, spent: slots.length - n, slots };
    });
    const dc = this.common(dcs);
    return { ...dc !== undefined ? { dc } : {}, levels };
  }
  private static common(ns: number[]): number | undefined {
    const by = new Map<number, number>();
    for (const n of ns) { by.set(n, (by.get(n) ?? 0) + 1); }
    return [...by].sort(([a, x], [b, y]) => y - x || a - b)[0]?.[0];
  }
}
