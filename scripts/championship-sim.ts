import { writeFileSync } from 'node:fs';
import arms from '../data/catalog/items/arms.json';
import armour from '../data/catalog/items/armour.json';
import wonders from '../data/catalog/items/wonders.json';
import arcana from '../data/catalog/items/arcana.json';
import { PerkForms } from '../src/canon/perk-forms';
import { SrdValueSim } from './srd-value-sim';

export type ArenaName = 'perks' | 'abilities' | 'gear' | 'other';
export interface LoadoutRow {
  id: string; name: string; arena: ArenaName; score: number; components: string[]; sourceValue?: number;
}
export interface PairRow { ids: string[]; arenas: ArenaName[]; score: number; baseline: number; synergy: number }
export interface ChampionshipReport {
  seed: string; arenas: Record<ArenaName, LoadoutRow[]>;
  complete: LoadoutRow[]; pairs: PairRow[]; triples: PairRow[];
  archetypeHints: string[];
}

interface WeaponItem {
  name: string; value: number;
  weapon: { damage: string; kind?: string; weight?: string; missile?: boolean };
}
interface ArmorItem { name: string; value: number; armor: { ac: number; type: string } }
interface ItemRow {
  id: string; name: string; value: number; slot?: string;
  modifiers?: unknown; charm?: unknown;
  hooks?: unknown; armor?: ArmorItem['armor']; weapon?: WeaponItem['weapon']; grants?: unknown }

export class ChampionshipSim {
  private static cached = new Map<string, ChampionshipReport>();
  static meanDice(expression: string): number {
    const plus = expression.match(/^(\d+)d(\d+)\+(\d+)$/);
    if (plus) { return Number(plus[1]) * ((Number(plus[2]) + 1) / 2) + Number(plus[3]); }
    const dice = expression.match(/^(\d+)d(\d+)$/);
    if (dice) { return Number(dice[1]) * ((Number(dice[2]) + 1) / 2); }
    const plain = Number(expression);
    return Number.isFinite(plain) ? plain : 0;
  }
  static perks(): LoadoutRow[] {
    return PerkForms.declared().map((perk): LoadoutRow => {
      let score = 0;
      const components: string[] = [];
      for (const effect of perk.effects) {
        const n = effect.by ?? 0;
        if (['quality', 'initiative', 'checks', 'saves', 'hits', 'guard', 'search'].includes(effect.verb)) {
          score += Math.abs(n);
          components.push(`${effect.verb}:${effect.target ?? 'mote'}:${n}`);
        }
        if (effect.verb === 'teach' || effect.verb === 'prove') {
          score += 1;
          components.push(`${effect.verb}:${effect.target ?? 'capability'}`);
        }
      }
      if (perk.kind === 'trade-off') { score = Math.max(0, score - 1); }
      return { id: perk.id, name: perk.name, arena: 'perks', score, components };
    }).sort((a, b) => b.score - a.score);
  }
  static abilities(): LoadoutRow[] {
    const mote = SrdValueSim.report('championship-abilities', 1, 1, 12);
    return mote.ranked.map((row): LoadoutRow => ({ id: row.id, name: row.name, arena: 'abilities', score: row.manyShot,
      components: row.components, sourceValue: row.oneShot }));
  }
  static gear(): LoadoutRow[] {
    const weapons = Object.entries(arms.items as unknown as Record<string, WeaponItem>);
    const armors = Object.entries(armour.items as unknown as Record<string, ArmorItem>);
    const weaponRows = weapons.map(([id, item]) => {
      const damage = ChampionshipSim.meanDice(item.weapon.damage);
      const hit = item.weapon.missile ? 0.6 : 0.8;
      return { id: `weapon:${id}`, name: item.name, arena: 'gear' as const,
        score: damage * hit, components: [`weapon:${item.weapon.kind ?? 'plain'}`, `damage:${item.weapon.damage}`],
        sourceValue: item.value };
    });
    const armorRows = armors.map(([id, item]) => ({ id: `armor:${id}`, name: item.name,
      arena: 'gear' as const, score: item.armor.ac + (item.armor.type === 'metal' ? 0.5 : 0),
      components: [`armor:${item.armor.type}`, `ac:${item.armor.ac}`], sourceValue: item.value }));
    const out: LoadoutRow[] = [...weaponRows, ...armorRows];
    return out.sort((a, b) => b.score - a.score);
  }
  static other(): LoadoutRow[] {
    const items = [wonders.items, arcana.items] as unknown as Record<string, ItemRow>[];
    const rows: LoadoutRow[] = [];
    for (const catalog of items) {
      for (const [id, item] of Object.entries(catalog)) {
        const modifiers = item.modifiers as Record<string, unknown> | undefined;
        const charm = item.charm as Record<string, unknown> | undefined;
        let score = 0;
        const components: string[] = [];
        if (item.slot) { components.push(`slot:${item.slot}`); }
        if (modifiers?.attributes) {
          const attributes = Object.values(modifiers.attributes as Record<string, number>);
          score += attributes.reduce((sum, value) => sum + Math.abs(value), 0);
          components.push('modifier:attributes');
        }
        if (typeof modifiers?.ac === 'number') { score += Math.abs(modifiers.ac); components.push('modifier:ac'); }
        if (typeof modifiers?.saveVersusAll === 'number') {
          score += modifiers.saveVersusAll; components.push('modifier:save');
        }
        if (typeof modifiers?.bonusSpellDC === 'number') {
          score += modifiers.bonusSpellDC; components.push('modifier:spell-dc');
        }
        if (item.grants) { score += 2; components.push('grant'); }
        if (item.hooks) { score += 3; components.push('hook'); }
        if (charm) { score += 1; components.push('charm'); }
        if (item.weapon) { score += ChampionshipSim.meanDice(item.weapon.damage); components.push('weapon'); }
        if (item.armor) { score += item.armor.ac; components.push('armor'); }
        rows.push({ id: `other:${id}`, name: item.name, arena: 'other', score,
          components, sourceValue: item.value });
      }
    }
    return rows.sort((a, b) => b.score - a.score);
  }
  static pairs(arenas: Record<ArenaName, LoadoutRow[]>): PairRow[] {
    const entries = Object.entries(arenas).flatMap(([arena, rows]) =>
      rows.slice(0, 12).map(row => ({ ...row, arena: arena as ArenaName })));
    const out: PairRow[] = [];
    for (let i = 0; i < entries.length; i++) {
      for (let j = i + 1; j < entries.length; j++) {
        if (entries[i]!.arena === entries[j]!.arena) { continue; }
        const left = entries[i]!, right = entries[j]!;
        const score = left.score + right.score;
        let synergy = 0;
        const overlap = left.components.filter(component => right.components.includes(component));
        if (overlap.length) { synergy += overlap.length; }
        const leftSpell = left.components.find(component => component.startsWith('domain:') || component.startsWith('school:'));
        const rightCast = right.components.find(component => component.startsWith('modifier:spell-dc'));
        if (leftSpell && rightCast) { synergy += 2; }
        const leftHit = left.components.find(component => component.startsWith('weapon:'));
        const rightHit = right.components.find(component => component.includes('hits'));
        if (leftHit && rightHit) { synergy += 2; }
        if (left.arena === 'abilities' && right.arena === 'perks') { synergy += 1; }
        if (left.arena === 'gear' && right.arena === 'perks') { synergy += 1; }
        if (left.arena === 'other' && (right.arena === 'abilities' || right.arena === 'gear')) { synergy += 2; }
        out.push({ ids: [left.id, right.id], arenas: [left.arena, right.arena],
          score: score + synergy, baseline: score, synergy });
      }
    }
    return out.sort((a, b) => b.synergy - a.synergy || b.score - a.score).slice(0, 30);
  }
  static completeLoadout(arenas: Record<ArenaName, LoadoutRow[]>): LoadoutRow[] {
    const chosen: LoadoutRow[] = (Object.keys(arenas) as ArenaName[])
      .map(arena => arenas[arena]![0]!);
    const parts: LoadoutRow[] = chosen.map(row => ({ ...row,
      components: [...row.components, `arena:${row.arena}`, `role:${row.arena}`] }));
    const score = parts.reduce((sum, row) => sum + row.score, 0);
    return [{ id: 'complete:top-ranked', name: 'Top-ranked complete loadout', arena: 'other', score,
      components: parts.flatMap(row => row.components) }];
  }
  static hints(arenas: Record<ArenaName, LoadoutRow[]>): string[] {
    const hints: string[] = [];
    for (const [arena, rows] of Object.entries(arenas) as [ArenaName, LoadoutRow[]][]) {
      for (const row of rows.slice(0, 3)) {
        hints.push(`${arena}: ${row.name} (${row.components.join(', ')})`);
      }
    }
    return hints;
  }
  static triples(arenas: Record<ArenaName, LoadoutRow[]>): PairRow[] {
    const names = Object.keys(arenas) as ArenaName[];
    const out: PairRow[] = [];
    for (let i = 0; i < names.length; i++) {
      for (let j = i + 1; j < names.length; j++) {
        for (let k = j + 1; k < names.length; k++) {
          const rows = [arenas[names[i]!]![0]!, arenas[names[j]!]![0]!, arenas[names[k]!]![0]!];
          const baseline = rows.reduce((sum, row) => sum + row.score, 0);
          const ids = rows.map(row => row.id);
          out.push({ ids, arenas: [names[i]!, names[j]!, names[k]!], score: baseline,
            baseline, synergy: 0 });
        }
      }
    }
    return out;
  }
  static report(seed = 'championship'): ChampionshipReport {
    const kept = ChampionshipSim.cached.get(seed);
    if (kept) { return kept; }
    const arenas = { perks: ChampionshipSim.perks(), abilities: ChampionshipSim.abilities(),
      gear: ChampionshipSim.gear(), other: ChampionshipSim.other() };
    const complete = ChampionshipSim.completeLoadout(arenas);
    const pairs = ChampionshipSim.pairs(arenas);
    const report = { seed, arenas, complete,
      pairs,
      triples: ChampionshipSim.triples(arenas),
      archetypeHints: ChampionshipSim.hints(arenas) };
    ChampionshipSim.cached.set(seed, report);
    return report;
  }
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const seed = args.find(argument => argument.startsWith('--seed='))?.slice(7) ?? 'championship';
  const report = ChampionshipSim.report(seed);
  const json = JSON.stringify(report, null, 2);
  const out = args.find(argument => argument.startsWith('--json='))?.slice(7);
  if (out) { writeFileSync(out, `${json}\n`); }
  console.log(json);
}
