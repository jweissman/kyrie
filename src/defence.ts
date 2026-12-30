import type { ArenaAbility } from 'kyr-lang';
import { AbilityUse } from './ability-use';
import type { Battle } from './battle';
import { HeavyBlow } from './heavy-blow';
import type { Command, Fighter } from './model';
import { Peril } from './peril';
import { Reckoned } from './reckoned';
import { Positions } from './rules/positions';

// What a foe's blow, as declared, puts the company in: danger, how much likelier one of them is to fall for it, summed
// over those a fight warns of (Peril.material); gathers, whether it is a heavy one gathered, which is warned of always.
interface Threat { danger: number; gathers: boolean }
// spares: how much of that danger an act at one of them takes away, by the chance that it stops the blow.
interface Aim { command: Command; threat: Threat; stops: number; spares: number }
// Which of the foes an act is best aimed at, where the page has warned of a blow that could bring one of the company
// down (OR-13690; impatient-presser-v3-14, P110: "You could fall to Eel 2's next blow", and the row lit was Eel 1, who
// had been put first for having come first). First the one the act does most to stop, by how much of the danger it
// takes away; where it can stop none of them, the one there is most to fear from. With nothing warned of, they stand as
// they did. An act that falls on a place, or on several at once, is left as it is: whom it catches is on its rows.
export class Defence {
  private readonly threats = new Map<string, Threat>();
  private readonly known: Reckoned;
  constructor(private readonly battle: Battle) {
    const { combatants, actor } = battle.view, ours = combatants.filter(f => f.team === 'fighters' && f.hp > 0);
    this.known = new Reckoned(combatants.find(f => f.id === actor) as Fighter);
    for (const f of combatants) {
      if (f.team !== 'fighters' && f.windup && f.hp > 0) { this.threats.set(f.id, { danger: 0, gathers: true }); }
    }
    for (const one of ours) {
      const foes = Peril.aimed(battle, one), all = foes.length ? Peril.chance(battle, one, foes) : 0;
      if (all < Peril.worth) { continue; }
      for (const foe of foes) {
        const was = this.of(foe.id), without = Peril.chance(battle, one, foes.filter(f => f !== foe));
        this.threats.set(foe.id, { ...was, danger: was.danger + all - without });
      }
    }
  }
  private of(id: string): Threat { return this.threats.get(id) ?? { danger: 0, gathers: false }; }
  // What whoever acts now could do, each act's foes in the order they are best struck, for every client's list.
  commands(): Command[] {
    const legal = this.battle.legalCommands();
    if (!this.threats.size) { return legal; }
    const places = Map.groupBy(legal.map((command, i) => ({ command, i })), x => x.command.ability);
    for (const [id, each] of places) {
      const at = each.filter(x => this.foe(x.command.target)), ability = at.length > 1 ? this.aimed(id) : undefined;
      if (!ability) { continue; }
      this.ranked(ability, at.map(x => x.command)).forEach(({ command }, n) => { legal[at[n]!.i] = command; });
    }
    return legal;
  }
  // Why one stands before another the page has more to say of, a likelier fall or a blow gathered: how likely the act
  // is to stop its blow. None where it is the one most feared, or gathers a blow itself, whose row says what would
  // break it (FightAnswers).
  why(id: string, commands: readonly Command[]): Map<string, number> {
    const ability = this.threats.size ? this.aimed(id) : undefined, out = new Map<string, number>();
    const aims = ability ? this.ranked(ability, commands.filter(c => this.foe(c.target))) : [];
    aims.forEach(({ command, threat, stops, spares }, n) => {
      const feared = aims.slice(n + 1).some(x => x.threat.gathers || x.threat.danger > threat.danger);
      if (spares && !threat.gathers && feared) {
        out.set(command.target, stops);
      }
    });
    return out;
  }
  private foe(id: string): Fighter | undefined {
    return this.battle.view.combatants.find(f => f.id === id && f.team !== 'fighters') as Fighter | undefined;
  }
  // An act aimed at one, by its id.
  private aimed(id: string): ArenaAbility | undefined {
    const ability = this.battle.repertoire.find(a => a.id === id);
    return ability && !Positions.area(ability) && !ability.effects.some(e => e.group) ? ability : undefined;
  }
  // By what each act spares the company, in hundredths, so that no hair's breadth is told as a choice; then by what
  // there is to fear, a blow gathered before one that is not; else as they were given.
  private ranked(ability: ArenaAbility, commands: readonly Command[]): Aim[] {
    return commands.map(c => this.aim(ability, c)).sort((a, b) => Defence.more(a.spares, b.spares)
      || Defence.more(a.threat.danger, b.threat.danger) || Number(b.threat.gathers) - Number(a.threat.gathers));
  }
  private static more(a: number, b: number): number { return Math.round(b * 100) - Math.round(a * 100); }
  // Whoever stands in front of the one aimed at is whom it finds.
  private aim(ability: ArenaAbility, command: Command): Aim {
    const { actor } = this.known, fighters = this.battle.view.combatants as Fighter[];
    const foe = AbilityUse.guard(ability, actor, command.target, fighters) ?? this.foe(command.target)!;
    const threat = this.of(foe.id), stops = threat.danger ? HeavyBlow.stops(ability, this.known, foe) : 0;
    return { command, threat, stops, spares: stops * threat.danger };
  }
}
