import type { Battle } from '../battle';
import type { CampaignView } from '../campaign-view';
import { DangerSense, type Danger } from '../presentation/danger-sense';
import type { Act, Screen } from '../presentation/screen-types';
import { SparedReading } from '../presentation/spared-reading';
import { FightShown } from './fight-shown';

// A fight told in a line: one as good as won before it begins (its reckoning: easily won), or one that should be won
// and asks nothing of whoever plays (FightShown: fewer than two of the four things that make one worth putting to
// them). It is one act, not a page of rounds: begun, it is fought through by the company's own tactics, each turn,
// unless it turns against it (one of the company brought low), when the fight is handed back to the player (the first
// blind playtest, 14 November: six rounds of a fight the game had called easily won, "clerical work"; BP-01). The one
// rule the host, the terminal and the runner read.
export class Foregone {
  // The reckonings a fight is foregone at, with nothing said of it but how it would go: as the order that fights it
  // through would have it go, its spender's spells unspent (SparedReading.pressed).
  static readonly dangers: ReadonlySet<string> = new Set(['slight']);
  // How the first of the fights a command brings was said to go, where the row that began it said so; and those begun.
  private said: Danger | undefined;
  private readonly begun = new WeakSet<Battle>();
  // campaign: whose fights they are; where none is given, no fight is kept for its own page.
  constructor(screen?: Screen, command = '', private readonly campaign?: () => CampaignView) {
    this.said = Foregone.reckoned(screen, command);
  }
  // Whether this one is pressed through, asked at its every turn with whether it is pressed on now: at its first turn,
  // by its own reckoning, whatever was so of the fight before it (one foregone, and the next that fell on the company
  // had been fought out with it unasked); after it, as it stands.
  through(battle: Battle, pressing: boolean): boolean {
    if (this.begun.has(battle)) { return pressing; }
    const said = this.said ?? (battle.activeTime ? undefined : Foregone.met(battle));
    this.begun.add(battle); this.said = undefined;
    return !!said && (this.campaign ? !FightShown.of(this.campaign(), battle, said) : Foregone.dangers.has(said));
  }
  // Whether a command begins a foregone fight: an attack on someone the company reckons it would easily beat.
  static is(screen: Screen | undefined, command: string): boolean {
    return this.dangers.has(this.reckoned(screen, command) ?? '');
  }
  private static reckoned(screen: Screen | undefined, command: string): Danger | undefined {
    const said = screen?.people.find(p => p.reckoning && this.attacks(p.acts).some(a => a.command === command))
      ?.reckoning;
    return said && SparedReading.pressed(said);
  }
  // How a fight that came at the company would go, as it is first asked of them: one easily won is told in a line where
  // it is met, its costs and all, never a page of rounds (28 December, OR-10938). In its first moment alone
  // (Battle.opening), which the page reckons before it is drawn in any case (CombatModel): no frame waits on it that
  // did not (OR-1351).
  static met(battle: Battle): Danger | undefined {
    if (!battle.opening || battle.rehearsed) { return undefined; }
    const ours = new Set(battle.state.combatants.filter(f => f.team === 'fighters').map(f => f.id));
    return battle.events.some(e => e.type === 'action' && ours.has(e.command.actor)) ? undefined
      : SparedReading.pressed(DangerSense.of(battle));
  }
  private static attacks(acts: Act[]): Act[] {
    return acts.flatMap(a => [...a.does === 'attack' ? [a] : [], ...this.attacks(a.children ?? [])]);
  }
}
