import type { ArenaAbility } from 'kyr-lang';
import { CompanyTactics } from '../../src/company-tactics';
import { BattleAbilities } from '../../src/battle-abilities';
import { Content } from '../../src/content';
import type { CombatRole, Fighter } from '../../src/model';
import { Installed, type InstalledDomain } from '../../src/ports/installed';
import type { Condition } from '../../src/rules/catalog-schema';
import { Laboratory } from './laboratory';
import written from './virtues.json';

// What some virtues borne together give: a condition held through the fight (what it does as the fight begins, and what
// it inclines its bearer to: Condition.leans), and what its bearer can do besides.
export interface Gift { of: string[]; holds: string; abilities?: string[] }
type Told = Partial<Condition> & { name: string };
export interface Written {
  slots: number; roles: Record<string, string>; virtues: Record<string, string>; gifts: Gift[];
  conditions: Record<string, Told>; abilities: ArenaAbility[];
}
// The five virtues of the owner's closing experiment (29 December: asks/2026-12-29-virtues-experiment.md; DR-592), all
// of them written in virtues.json: this reads it, and knows no virtue by name. A gift is had by whoever bears every
// virtue it is of, as many times as it names it, so that one virtue borne twice and two borne together are one form.
// They are installed for the laboratory's own fights alone, and no play can meet them (DR-234, DR-438).
export class Virtues {
  static readonly written = written as unknown as Written;
  // The gifts of what is borne, in the order they are written.
  static gifts(borne: readonly string[]): Gift[] {
    const { slots, virtues, gifts } = this.written, strange = borne.find(v => !virtues[v]);
    if (strange) { throw new Error(`No virtue called ${strange}`); }
    if (borne.length > slots) { throw new Error(`${borne.length} virtues borne, of ${slots} at most`); }
    return gifts.filter(g => g.of.every(v =>
      borne.filter(x => x === v).length >= g.of.filter(x => x === v).length));
  }
  // One who bears them: what they give laid on, before a fight begins.
  static bear(who: Fighter, borne: readonly string[]): Fighter {
    for (const { holds, abilities = [] } of this.gifts(borne)) {
      who.statuses.push({ id: holds, remaining: 999 });
      who.abilities = [...new Set([...who.abilities, ...abilities])];
    }
    return who;
  }
  // The virtue one would bear by its role in a company, where nobody has chosen.
  static own(who: Fighter): string {
    const role: CombatRole = new CompanyTactics(new BattleAbilities(Content.abilities)).role(who);
    return this.written.roles[role]!;
  }
  private static conditions(deaf: boolean): Record<string, Condition> {
    return Object.fromEntries(Object.entries(this.written.conditions).map(([id, c]) => [id,
      { description: c.name, lifetime: 'encounter', modifiers: {}, source: { kyr: true }, ...c,
        ...deaf ? { leans: [] } : {} }]));
  }
  private static readonly installed = new Map<boolean, InstalledDomain>();
  // Runs with the virtues' things installed; nothing of them is left after. deaf: they incline their bearers to
  // nothing, and give everything else they do.
  static within<T>(run: () => T, deaf = false): T {
    let domain = this.installed.get(deaf);
    if (!domain) {
      domain = Laboratory.with(`virtues:${deaf}`, this.conditions(deaf), this.written.abilities);
      this.installed.set(deaf, domain);
    }
    return Installed.within(domain, run);
  }
}
