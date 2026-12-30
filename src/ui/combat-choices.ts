import { ReadyClock } from '../ready-clock';
import { CompanyOrders } from '../company-orders';
import type { ArenaAbility } from 'kyr-lang';
import type { Battle } from '../battle';
import { Defence } from '../defence';
import type { Command } from '../model';
import { Targeting } from '../rules/targeting';
import { Positions } from '../rules/positions';

// why: of each target put before another there is more to fear from, how likely the act stops its blow (Defence.why).
export interface ActionChoice { ability: ArenaAbility; commands: Command[]; requiresTarget: boolean; scope: string;
  why?: ReadonlyMap<string, number> }
export class CombatChoices {
  // What whoever acts now could do, each act's foes in the order they are best struck (Defence).
  static offered(battle: Battle): ActionChoice[] {
    const defence = new Defence(battle);
    return this.actions(defence.commands(), battle.repertoire)
      .map(c => ({ ...c, why: defence.why(c.ability.id, c.commands) }));
  }
  static actions(legal: Command[], abilities: ArenaAbility[]): ActionChoice[] {
    const choices: ActionChoice[] = [];
    // The moves by what they do, once: each of the catalog's thousand abilities had looked through them all.
    const by = new Map<string, Command[]>();
    for (const c of legal) {
      const same = by.get(c.ability);
      if (same) { same.push(c); } else { by.set(c.ability, [c]); }
    }
    const orders = [...CompanyOrders.powers, ReadyClock.engage].filter(a => by.has(a.id));
    for (const ability of orders.length ? [...abilities, ...orders] : abilities) {
      const commands = by.get(ability.id);
      if (!commands) { continue; }
      // An area is aimed too: at where one of the foes stands (see Positions).
      const requiresTarget = ability.effects.some(effect => Targeting.selected(effect.target))
        || !!Positions.area(ability);
      const scopes = [...new Set(ability.effects.map(effect => effect.target))];
      choices.push({ ability, commands, requiresTarget, scope: requiresTarget ? 'choose target' : scopes.join(', ') });
    }
    return choices;
  }
  static target(choice: ActionChoice, id: string): Command {
    const command = choice.commands.find(candidate => candidate.target === id);
    if (!command) { throw new Error('Target is not eligible for the selected action'); }
    return { ...command };
  }
}
