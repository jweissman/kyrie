import { Canon } from './canon';
import type { CombatRole } from '../rules/catalog-schema';

export class CombatRoleValidation {
  static readonly roles = new Set<CombatRole>([
    'skirmisher', 'tank', 'fighter', 'healer', 'controller', 'blaster',
  ]);
  static problems(): string[] {
    const problems: string[] = [];
    for (const [id, a] of Object.entries(Canon.ancestries)) {
      for (const role of a.combatRoles ?? []) {
        if (!this.roles.has(role)) { problems.push(`ancestry ${id}: unknown combat role ${role}`); }
      }
    }
    for (const [id, c] of Object.entries(Canon.classes)) {
      for (const role of c.combatRoles ?? []) {
        if (!this.roles.has(role)) { problems.push(`class ${id}: unknown combat role ${role}`); }
      }
    }
    return problems;
  }
}
