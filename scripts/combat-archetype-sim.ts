import { writeFileSync } from 'node:fs';
import classes from '../data/catalog/classes.json';
import ancestries from '../data/catalog/ancestries.json';
import arms from '../data/catalog/items/arms.json';
import armour from '../data/catalog/items/armour.json';
import wonders from '../data/catalog/items/wonders.json';
import { Content } from '../src/content';

export type CombatRole = 'skirmisher' | 'tank' | 'fighter' | 'healer' | 'controller' | 'blaster';
export interface ArenaRow {
  id: string; name: string; arena: 'perk' | 'ability' | 'gear' | 'other'; score: number;
  role: CombatRole; components: string[];
}
export interface MatchRow {
  left: CombatRole; right: CombatRole; leftScore: number; rightScore: number; winner: CombatRole;
}
export interface ArchetypeReport {
  roles: Record<CombatRole, MatchRow[]>; callings: Record<string, CombatRole>;
  ancestries: Record<string, CombatRole[]>;
  arena: Record<string, ArenaRow[]>;
  complete: { ids: string[]; score: number }[];
  ancestryDifferentiation: Record<string, string[]>;
}

export class CombatArchetypeSim {
  static readonly roleWins: Record<CombatRole, CombatRole[]> = {
    skirmisher: ['fighter'], fighter: ['tank'], tank: ['healer'], healer: ['blaster'],
    blaster: ['controller'], controller: ['skirmisher'],
  };
  static callingRole(id: string): CombatRole {
    const catalog = classes.classes as unknown as Record<string,
      { abilities?: string[]; armor?: string[]; attributes?: Record<string, number>; skills?: string[];
        combatRoles?: CombatRole[] }>;
    const c = catalog[id];
    if (!c) { return 'fighter'; }
    if (c.combatRoles?.length) { return c.combatRoles[0]!; }
    const text = [...c.abilities ?? [], ...c.skills ?? []].join(' ').toLowerCase();
    if (/cure|heal|mend/.test(text)) { return 'healer'; }
    if (/hold|charm|sleep|confus|ensnar|trap|poison/.test(text)) { return 'controller'; }
    if (/fire|bolt|meteor|blast|magic_missil|shock|damage/.test(text)) { return 'blaster'; }
    if ((c.attributes?.dexterity ?? 0) >= 2 && (c.attributes?.constitution ?? 0) <= 1) { return 'skirmisher'; }
    if ((c.attributes?.constitution ?? 0) >= 2 && (c.armor?.length ?? 0) >= 3) { return 'tank'; }
    return 'fighter';
  }
  static ancestryAffinity(id: string): CombatRole[] {
    const a = (ancestries.ancestries as Record<string,
      { attributes: Record<string, number>; traits: string[]; combatRoles?: CombatRole[] }>)[id];
    if (!a) { return ['fighter']; }
    if (a.combatRoles?.length) { return [...a.combatRoles]; }
    const role: CombatRole[] = [];
    if ((a.attributes.dexterity ?? 0) >= 2) { role.push('skirmisher'); }
    if ((a.attributes.constitution ?? 0) >= 2) { role.push('tank'); }
    if ((a.attributes.intelligence ?? 0) >= 1) { role.push('blaster', 'controller'); }
    if ((a.attributes.wisdom ?? 0) >= 1) { role.push('healer', 'controller'); }
    if (!role.length) { role.push('fighter'); }
    return [...new Set(role)];
  }
  static arenaRows(): Record<string, ArenaRow[]> {
    const catalog = classes.classes as unknown as Record<string,
      { specializations?: string[]; attributes?: Record<string, number> }>;
    const perkRows: ArenaRow[] = Object.entries(catalog).flatMap(([id, c]) =>
      (c.specializations ?? []).map((specialization: string) => ({ id: `${id}:${specialization}`,
        name: specialization, arena: 'perk' as const, score: 1 + (c.attributes?.[specialization] ?? 0),
        role: CombatArchetypeSim.callingRole(id), components: [id, specialization] })));
    const abilityRows: ArenaRow[] = Content.abilities.filter(ability => !('unsupported' in ability && ability.unsupported))
      .slice(0, 500).map(ability => { const role = ability.effects.some(effect => effect.kind === 'heal') ? 'healer'
        : ability.effects.some(effect => ['apply', 'remove', 'enervate'].includes(effect.kind)) ? 'controller'
          : ability.effects.some(effect => effect.kind === 'summon') ? 'blaster'
            : ability.effects.some(effect => effect.kind === 'damage') ? 'skirmisher' : 'fighter';
        return { id: ability.id, name: ability.name, arena: 'ability', score: ability.effects.length,
          role, components: [ability.spell?.school ?? '', ability.spell?.domain ?? '',
            ...ability.effects.map(effect => effect.kind)] } as ArenaRow; });
    const armCatalog = arms as { items: Record<string,
      { name: string; weapon: { damage: string } }> };
    const armRows = Object.entries(armCatalog.items)
      .map(([id, item]) => ({ id, name: item.name, arena: 'gear' as const,
        score: CombatArchetypeSim.weaponScore(item.weapon.damage), role: 'fighter' as CombatRole,
        components: [item.weapon.damage] }));
    const armorCatalog = armour as { items: Record<string,
      { name: string; armor: { ac: number } }> };
    const armorRows = Object.entries(armorCatalog.items)
      .map(([id, item]) => ({ id, name: item.name, arena: 'gear' as const,
        score: item.armor.ac, role: 'tank' as CombatRole, components: [`ac:${item.armor.ac}`] }));
    const otherRows = Object.entries((wonders as { items: Record<string, { name: string; hooks?: unknown }> }).items)
      .map(([id, item]) => ({ id, name: item.name, arena: 'other' as const,
        score: item.hooks ? 2 : 1, role: item.hooks ? 'controller' as CombatRole : 'fighter' as CombatRole,
        components: item.hooks ? ['hook'] : ['unique'] }));
    return { perk: perkRows.sort((a, b) => b.score - a.score).slice(0, 30),
      ability: abilityRows.sort((a, b) => b.score - a.score).slice(0, 30),
      gear: [...armRows, ...armorRows].sort((a, b) => b.score - a.score).slice(0, 30),
      other: otherRows.sort((a, b) => b.score - a.score).slice(0, 30) };
  }
  static weaponScore(damage: string): number {
    const die = /([0-9]+)d([0-9]+)/.exec(damage);
    if (!die) { return 1; }
    return Number(die[1]) * (Number(die[2]) + 1) / 2;
  }
  static match(left: CombatRole, right: CombatRole): MatchRow {
    const leftScore = CombatArchetypeSim.roleWins[left].includes(right) ? 1 : 0;
    const rightScore = CombatArchetypeSim.roleWins[right].includes(left) ? 1 : 0;
    const winner = leftScore === rightScore
      ? (left === right ? left : 'fighter')
      : leftScore > rightScore ? left : right;
    return { left, right, leftScore, rightScore, winner }; 
  }
  static complete(arena: Record<string, ArenaRow[]>): { ids: string[]; score: number }[] {
    const chosen = ['perk', 'ability', 'gear', 'other'].map(id => arena[id]?.[0])
      .filter((row): row is ArenaRow => !!row);
    if (chosen.length !== 4) { return []; }
    return [{ ids: chosen.map(row => row.id), score: chosen.reduce((sum, row) => sum + row.score, 0) }];
  }
  static report(): ArchetypeReport {
    const roles: CombatRole[] = ['skirmisher', 'tank', 'fighter', 'healer', 'blaster', 'controller'];
    const roleMatches = {} as Record<CombatRole, MatchRow[]>;
    for (const role of roles) { roleMatches[role] = roles.map(right => CombatArchetypeSim.match(role, right)); }
    const callings = Object.fromEntries(Object.keys(classes.classes)
      .map(id => [id, CombatArchetypeSim.callingRole(id)]));
    const ancestryMap = Object.fromEntries(Object.keys(ancestries.ancestries)
      .map(id => [id, CombatArchetypeSim.ancestryAffinity(id)]));
    const arena = CombatArchetypeSim.arenaRows();
    const differentiation: Record<string, string[]> = {};
    for (const [id, affinities] of Object.entries(ancestryMap)) {
      differentiation[id] = affinities.length >= 2
        ? [`measurable affinity: ${affinities.join('/')}`]
        : ['needs a build-specific ancestral perk'];
    }
    return { roles: roleMatches, callings, ancestries: ancestryMap, arena,
      complete: CombatArchetypeSim.complete(arena), ancestryDifferentiation: differentiation };
  }
}

if (import.meta.main) {
  const report = CombatArchetypeSim.report();
  const json = JSON.stringify(report, null, 2);
  const out = process.argv.find(arg => arg.startsWith('--json='))?.slice(7);
  if (out) { writeFileSync(out, `${json}\n`); }
  console.log(json);
}
