import type { Battle } from '../battle';
import type { CampaignView } from '../campaign-view';
import { DangerSense } from '../presentation/danger-sense';
import type { Act, Screen } from '../presentation/screen-types';
import { FightShown } from './fight-shown';

// A fight as good as won before it begins (its reckoning: easily won). It is one act, not a page of rounds: begun, it
// is fought through by the company's own tactics, each turn, unless it turns against it (one of the company brought
// low), when the fight is handed back to the player (the first blind playtest, 14 November: six rounds of a fight the
// game had called easily won, "clerical work"; BP-01). The one rule the host, the terminal and the runner read. But for
// the first fight of a life, and one with somebody who stands in the aim's way (FightShown), which has its page.
export class Foregone {
  // The reckonings a fight is foregone at.
  static readonly dangers: ReadonlySet<string> = new Set(['slight']);
  // The fights a command brings: whether the first of them is one, as the row said, and those begun.
  private first: boolean;
  private readonly begun = new WeakSet<Battle>();
  // campaign: whose fights they are; where none is given, no fight is kept for its own page.
  constructor(screen?: Screen, command = '', private readonly campaign?: () => CampaignView) {
    this.first = Foregone.is(screen, command);
  }
  // Whether this one is pressed through, asked at its every turn with whether it is pressed on now: at its first turn,
  // by its own reckoning, whatever was so of the fight before it (one foregone, and the next that fell on the company
  // had been fought out with it unasked); after it, as it stands.
  through(battle: Battle, pressing: boolean): boolean {
    if (this.begun.has(battle)) { return pressing; }
    const said = this.first;
    this.begun.add(battle); this.first = false;
    const easy = said || (!battle.activeTime && Foregone.met(battle));
    return easy && !(this.campaign && FightShown.of(this.campaign(), battle));
  }
  // Whether a command begins a foregone fight: an attack on someone the company reckons it would easily beat.
  static is(screen: Screen | undefined, command: string): boolean {
    return !!screen?.people.some(p => p.reckoning && this.dangers.has(p.reckoning.danger)
      && this.attacks(p.acts).some(a => a.command === command));
  }
  // Whether a fight that came at the company is one, as it is first asked of them: told in a line where it is met, its
  // costs and all, never a page of rounds (28 December, OR-10938). In its first moment alone (Battle.opening), which
  // the page reckons before it is drawn in any case (CombatModel): no frame waits on it that did not (OR-1351).
  static met(battle: Battle): boolean {
    if (!battle.opening) { return false; }
    const ours = new Set(battle.state.combatants.filter(f => f.team === 'fighters').map(f => f.id));
    return !battle.events.some(e => e.type === 'action' && ours.has(e.command.actor))
      && this.dangers.has(DangerSense.of(battle).danger);
  }
  private static attacks(acts: Act[]): Act[] {
    return acts.flatMap(a => [...a.does === 'attack' ? [a] : [], ...this.attacks(a.children ?? [])]);
  }
}
