import { Content } from '../content';
import { SparedUses } from '../spared-uses';
import { Tactics } from '../tactics';
import { CombatChoices, type ActionChoice } from '../ui/combat-choices';
import { TerminalInput, type Asking, type Picking } from './terminal-input';
import { TerminalMenus } from './terminal-menus';
import { TerminalColour } from './terminal-colour';
import type { BattleState, Command } from '../model';
import type { Battle } from '../battle';
import { CombatTelling } from '../ui/combat-telling';
import { RoundsTold } from '../ui/rounds-told';
import { Figures } from '../figures';
import { FoeIntents } from '../foe-intents';
import { FightAnswers, type Answers } from '../ui/fight-answers';
import { FightStakes } from '../presentation/fight-stakes';
import { Hurt } from '../presentation/hurt';
import { ConditionMarks } from '../presentation/condition-marks';

// A fight in the terminal, on the company's turn: its moves in one order from turn to turn, a strike first and the
// rest by name, four in the hand and every one a step further, as the page's fight leads with. Typed (headless) by
// number or name; picked (the human mode) from the same list, by the same keys as a scene (TP-01).
export class TerminalFight {
  // What came of each exchange since the company's last turn, each round said where it begins (RoundsTold), then what
  // the other side means to do, told before the company chooses again, as the page's fight tells it (CombatTelling).
  // told: where the last telling of each fight ended (none: the fight's start is told as it stands); rounds: the round
  // each fight was last told in. A fight met after another in the same command (Battle.after) tells first what was
  // left of that one's, and counts its rounds on from it (OR-10210): the terminal's telling only grows, as the page's.
  static told(battle: Battle, at: { told: Map<Battle, number>; rounds: Map<Battle, number>;
    called?: ReadonlyMap<string, string> }): void {
    const earlier = battle.previous?.battle, events = battle.events;
    if (earlier && at.told.has(earlier) && !at.told.has(battle)) { this.since(earlier, at); }
    if (!at.told.has(battle)) { for (const line of battle.previous?.onset ?? []) { console.log(line); } }
    this.since(battle, at, at.told.get(battle) ?? events.length);
    FoeIntents.lines(battle, at.called).forEach(l => console.log(l));
  }
  // A fight's exchanges since from (where it was last told), each round said where it begins.
  private static since(battle: Battle, at: { told: Map<Battle, number>; rounds: Map<Battle, number> },
    from = at.told.get(battle) ?? 0): void {
    const events = battle.events, before = RoundsTold.before(battle);
    for (const t of CombatTelling.since(events, from, battle.state)) {
      if (t.round !== at.rounds.get(battle)) {
        at.rounds.set(battle, t.round);
        console.log(RoundsTold.heading(t.round + before));
      }
      console.log(t.text);
    }
    at.told.set(battle, events.length);
  }
  // onward: the fight pressed on to its end by the company's tactics, one input, until it turns (the owner's headless
  // review, 14 November: after the first choice, `auto` turn by turn printed the whole table for routine blows).
  static async command(state: BattleState, legal: Command[], input: Asking, onward?: () => void)
    : Promise<Command | null> {
    // In one order from turn to turn, a strike first and the rest by name, and each to be had by its name too: as
    // drawn, the list had changed its order each turn, and the key that was Cleave became Flee (the same review).
    const choices = this.choices(state, legal);
    if (TerminalInput.picks(input)) { return this.picked(state, legal, input, onward); }
    // By name, never by id ("region__s2_u_rats_person_2" had stood in the table: the headless review, 12 November).
    console.table(state.combatants.map(f => ({ name: f.name, health: TerminalMenus.health(f, f.team !== 'fighters'),
      mana: f.mana, statuses: ConditionMarks.of(f.statuses).map(s => ConditionMarks.signed(s)).join(', ') })));
    // Whose turn, as every client says it ("Wenna's turn"): the turn's count had read as a round's ("Turn 5").
    console.log(`${state.combatants.find(f => f.id === state.actor)!.name}'s turn`);
    let every = false;
    for (;;) {
      const shown = every ? choices : choices.slice(0, 4);
      shown.forEach((choice, i) => console.log(`${i + 1}. ${choice.ability.name} — ${choice.scope} (mana ${choice.ability.cost ?? 0})`
        + [this.said(state, choice)].filter(Boolean).map(t => ` · ${t}`).join('')));
      if (shown.length < choices.length) { console.log(`(${choices.length - shown.length} more: all)`); }
      const answer = await input.ask(`Action number or name, auto${onward ? ', end' : ''}, or q: `);
      if (answer === null || answer === 'q') { return null; }
      if (answer === 'all' || answer === 'more') { every = true; continue; }
      if (answer === 'auto') { return Tactics.choose(state, SparedUses.of(legal, state.combatants)); }
      if (answer === 'end' && onward) { onward(); return Tactics.choose(state, SparedUses.of(legal, state.combatants)); }
      const choice = choices[Number(answer) - 1]
        ?? choices.find(c => c.ability.name.toLowerCase() === answer.toLowerCase());
      if (!choice) { console.log('Choose a listed action.'); continue; }
      if (!choice.requiresTarget) { return choice.commands[0]!; }
      const target = await this.target(choice, state, input);
      if (target === 'back') { continue; }
      return target;
    }
  }
  private static choices(state: BattleState, legal: Command[]): ActionChoice[] {
    // A guard against a heavy blow gathered stands next after the strike (FightStakes).
    const guards = new Map(CombatChoices.actions(legal, Content.abilities)
      .map(c => [c.ability.id, Number(!this.stake(state, c).turns)] as const));
    return CombatChoices.actions(legal, Content.abilities).sort((x, y) => this.blow(x) - this.blow(y)
      || guards.get(x.ability.id)! - guards.get(y.ability.id)!
      || x.ability.name.localeCompare(y.ability.name));
  }
  // What a move does to a heavy blow gathered against the company, and in words, as the page's row says it.
  private static stake(state: BattleState, c: ActionChoice): Answers {
    return FightAnswers.of(state, state.combatants.find(f => f.id === state.actor)!, c.ability);
  }
  private static said(state: BattleState, c: ActionChoice): string {
    const a = this.stake(state, c), best = Object.entries(a.breaks ?? {}).sort((x, y) => y[1].odds - x[1].odds)[0];
    const step = Figures.would(state, state.combatants.find(f => f.id === state.actor)!, c.ability, c.commands[0]!);
    return [step?.said, FightAnswers.said(a).turns
      ?? (best ? FightStakes.breaks({ id: best[0], name: '', breaks: best[1] }) : '')].filter(Boolean).join(' · ');
  }
  // A strike is the weapon's own blow, melee or ranged, by its id: by its name, "Melee Attack" had come fifth.
  private static blow(c: ActionChoice): number { return Number(!['melee', 'ranged'].includes(c.ability.id)); }
  // The same moves as a menu: who stands and how hurt, quietly, then the four and the rest; a target after a move that
  // wants one, back to the moves.
  private static async picked(state: BattleState, legal: Command[], input: Picking, onward?: () => void)
    : Promise<Command | null> {
    const choices = this.choices(state, legal);
    const depth = TerminalColour.depth();
    console.log(`\n${TerminalMenus.fighters(state, depth).join('\n')}`);
    // Each move said by what it does, under it while focused ("choose target" had been all Ensnare said of itself).
    const rows = choices.map((c, i) => ({ id: String(i), label: c.ability.name, icon: c.requiresTarget ? '⚔' : '·',
      note: [this.said(state, c), c.ability.description, c.ability.cost ? `mana ${c.ability.cost}` : ''].filter(Boolean).join(' · ')
        || c.scope, about: [c.scope] }));
    const actor = state.combatants.find(f => f.id === state.actor)!.name;
    for (;;) {
      const picked = await input.pick({ title: `${actor}'s turn`, rows: rows.slice(0, 4), rest: rows.slice(4),
        keys: { f: { command: 'auto', said: 'fight on' }, ...onward ? { e: { command: 'end', said: 'to the end' } } : {} } });
      if (!picked) { return null; }
      if ('command' in picked && picked.command === 'end') { onward?.(); }
      if ('command' in picked) { return Tactics.choose(state, SparedUses.of(legal, state.combatants)); }
      const choice = choices[Number(picked.choice)]!;
      if (!choice.requiresTarget) { return choice.commands[0]!; }
      const target = await this.target(choice, state, input);
      if (target !== 'back') { return target; }
    }
  }
  // With one to choose from, there is no choosing: the move is made at it, as the page's fight makes it (FightMoves:
  // one target, chosen at the tap). A blow at the last rat had been two keys.
  static async target(choice: ActionChoice, state: BattleState, input: Asking): Promise<Command | 'back' | null> {
    if (choice.commands.length === 1) { return CombatChoices.target(choice, choice.commands[0]!.target); }
    const named = choice.commands.map(command => state.combatants.find(f => f.id === command.target)!);
    if (TerminalInput.picks(input)) {
      const picked = await input.pick({ title: `${choice.ability.name}: at whom?`, back: 'back',
        rows: named.map((t, i) => ({ id: String(i), label: t.name, icon: '◎', note: Hurt.word(t) ?? '' })) });
      if (!picked) { return null; }
      return 'command' in picked ? 'back' : CombatChoices.target(choice, choice.commands[Number(picked.choice)]!.target);
    }
    console.log(`${choice.ability.name} — choose a target:`);
    named.forEach((target, index) => console.log(`${index + 1}. ${[target.name, Hurt.word(target)].filter(Boolean).join(', ')}`));
    for (;;) {
      const answer = await input.ask('Target number, b to go back, or q: ');
      if (answer === null || answer === 'q') { return null; }
      if (answer === 'b') { return 'back'; }
      const command = choice.commands[Number(answer) - 1];
      if (command) { return CombatChoices.target(choice, command.target); }
      console.log('Choose an eligible target.');
    }
  }
}
