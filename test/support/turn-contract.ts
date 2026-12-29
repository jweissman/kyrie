import type { Battle } from '../../src/battle';
import type { Campaign } from '../../src/campaign/campaign';
import { FoesCalled } from '../../src/presentation/foes-called';
import { CombatModel } from '../../src/ui/combat-model';
import { RoundsTold } from '../../src/ui/rounds-told';
import type { CombatController } from '../../src/session/command-carrier';
import type { CombatEvent } from '../../src/model';
import { FoeIntents } from '../../src/foe-intents';
import { ChoiceList } from '../../src/presentation/choice-list';
import { ToldYou } from './told-you';

// The telling's contract for each turn of a fight, held at every question it asks (OR-10871, OR-10872; the impatient
// presser of 28 December, impatient-presser-v3-4):
// - a turn of the company's own is told, and is among what a phone says again where its eye is, first (P15: "Let Aled
//   Hale fight this turn", and only the rat's two bites said of it; P130, Wenna's turn, and only the bear's blows);
// - no line of it, a blow, what a foe means to do or a row of it, names the one who plays (ToldYou, OR-10936);
// - each who fell in an exchange is told to fall there (P54: one swing killed four bats, and one bat fell).
export class TurnContract {
  static breaches(c: Campaign, battle: Battle): string[] {
    const screen = CombatModel.build(battle, FoesCalled.of(c), undefined, { quick: true }), told = screen.exchanges;
    const ours = new Set(screen.allies.map(a => a.id)), acts = battle.events.filter(e => this.act(e, ours));
    const own = told.filter(t => t.actor && ours.has(t.actor) && t.text), lines = RoundsTold.lines(told, ours);
    const fresh = [...RoundsTold.fresh(lines)].map(i => lines[i]!).filter(l => l.kind !== 'round');
    const before = battle.previous ? told.length : 0;
    return [...!before && own.length < acts.length ? [`${acts.length} turns of the company's, ${own.length} told`] : [],
      ...own.length && fresh[0]?.text !== own.at(-1)!.text ? [`"${own.at(-1)!.text}" not said first on a phone`] : [],
      ...this.fallen(battle.events, told),
      ...ToldYou.named(c, [...told, ...FoeIntents.lines(battle, FoesCalled.of(c)).map(text => ({ text })),
        ...ChoiceList.combat(screen).flatMap(s => s.choices).flatMap(x => [x, ...x.children ?? []])
          .map(x => ({ text: x.label }))])
        .map(t => `"${t}" names the one who plays`)];
  }
  // A controller of a walk's, each question it is asked held to the contract first.
  static held(c: Campaign, how: CombatController, keep: (breach: string) => void): CombatController {
    return battle => { this.breaches(c, battle).forEach(keep); return how(battle); };
  }
  private static act(e: CombatEvent, ours: ReadonlySet<string>): boolean {
    return e.type === 'action' && ours.has(e.command.actor);
  }
  private static fallen(events: readonly CombatEvent[], told: readonly { text: string }[]): string[] {
    const dead = new Set(events.flatMap(e => e.type === 'death' ? [e.actor] : [])).size;
    const said = told.reduce((n, t) => n + (t.text.match(/\bfalls\b|\bYou fall\b/g) ?? []).length, 0);
    return said < dead ? [`${dead} fell, ${said} told`] : [];
  }
}
