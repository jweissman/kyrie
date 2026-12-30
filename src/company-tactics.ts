import type { ArenaAbility } from 'kyr-lang';
import type { BattleAbilities } from './battle-abilities';
import { ReadyClock } from './ready-clock';
import { HeavyBlow } from './heavy-blow';
import type { BattleState, CombatRole, Command, CompanyOrder, Fighter } from './model';
import { Tactics } from './tactics';

// The role is read from the equipped fighter's own options, so changing an arm or learning a spell can change it.
export class CompanyTactics {
  constructor(private readonly kit: BattleAbilities) {}
  static timed(kit: BattleAbilities) {
    const tactics = new CompanyTactics(kit);
    return { tactics, clock: new ReadyClock(f => tactics.role(f)) };
  }
  private static mends(a: ArenaAbility): boolean {
    return a.effects.some(e => e.kind === 'heal' && (e.target === 'ally' || e.target === 'allies'
      || e.target === 'creature' && a.spell?.willingAllies));
  }
  role(f: Fighter): CombatRole {
    const known = this.kit.listed(`${f.id}:role`, f.abilities.filter(id => !f.stock?.[id]));
    if (known.some(a => CompanyTactics.mends(a))) { return 'healer'; }
    if (known.some(a => HeavyBlow.screens(a))) { return 'protector'; }
    return f.equipment.weapon?.missile ? 'skirmisher' : 'fighter';
  }
  // What harms a foe, laid on one of its own side, is no attack: a cure's touch burns the undead (the SRD's), and a
  // cleric told to strike had spent her slot on a friend.
  private attacks(command: Command, state: BattleState): boolean {
    const team = (id: string) => state.combatants.find(f => f.id === id)?.team;
    const ours = command.target !== undefined && team(command.target) === team(command.actor);
    return !!this.kit.get(command.ability)?.effects.some(e => ['attack', 'damage', 'drain'].includes(e.kind)
      && !(ours && e.target === 'enemy'));
  }
  // One told to hold, with nobody to cover or tend, stands on guard and strikes no blow: "Company, hold" had been
  // answered with "Aelric strikes at the white crocodile and misses." (impatient-presser-v3-8, P125; OR-12801).
  private still(state: BattleState, legal: readonly Command[]): Command {
    const own = legal.filter(c => c.target === state.actor && c.ability !== 'flee' && !this.attacks(c, state));
    const guard = own.filter(c => HeavyBlow.guards(this.kit.get(c.ability)!)), wait = own.filter(c => c.ability === 'wait');
    return Tactics.choose(state, [guard, wait, own, legal].find(some => some.length)!);
  }
  choose(state: BattleState, legal: readonly Command[], order: CompanyOrder): Command {
    const actor = state.combatants.find(f => f.id === state.actor)!, role = this.role(actor);
    const friends = state.combatants.filter(f => f.team === actor.team && f.hp > 0);
    const incoming = Object.values(state.intents ?? {}).filter(c => this.attacks(c, state));
    const threatened = friends.filter(f => incoming.some(c => HeavyBlow.falls(this.kit.get(c.ability)!, c, f)));
    const heal = legal.filter(c => {
      const a = this.kit.get(c.ability), target = friends.find(f => f.id === c.target);
      return target && a && CompanyTactics.mends(a) && target.hp / target.maxHp <= (order === 'hold' ? .65 : .2);
    });
    if (role === 'healer' && heal.length) { return Tactics.choose(state, heal); }
    if (order === 'hold') {
      const guard = legal.filter(c => {
        const a = this.kit.get(c.ability);
        return a && threatened.some(f => f.id === c.target && (f.id === actor.id
          ? HeavyBlow.guards(a) : HeavyBlow.screens(a)));
      });
      if (guard.length) { return Tactics.choose(state, guard); }
      return this.still(state, legal);
    }
    const strikes = legal.filter(c => this.attacks(c, state));
    if (strikes.length) {
      const foes = state.combatants.filter(f => strikes.some(c => c.target === f.id) && f.team !== actor.team);
      const weakest = foes.sort((a, b) => a.hp - b.hp || Tactics.order(a.id, b.id))[0];
      const aimed = role === 'skirmisher' && weakest ? strikes.filter(c => c.target === weakest.id) : strikes;
      return Tactics.choose(state, aimed);
    }
    return Tactics.choose(state, legal);
  }
}
