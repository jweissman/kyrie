import { RoundsTold } from '../ui/rounds-told';
import type { Battle } from '../battle';
import type { CampaignView } from '../campaign-view';
import type { Screen } from '../presentation/screen-types';
import type { Command } from '../model';
import { SparedUses } from '../spared-uses';
import { Tactics } from '../tactics';
import { Pressing } from '../pressing';
import { Foregone } from '../ui/foregone';
import { Figures } from '../figures';
import { FoeIntents } from '../foe-intents';
import { ItemCatalog } from '../item-catalog';
import { ItemNames, type ArenaAbility } from 'kyr-lang';
import { CombatChoices, type ActionChoice } from '../ui/combat-choices';
import { CombatTelling, type Telling } from '../ui/combat-telling';
import { FightAnswers, type Answers } from '../ui/fight-answers';
import { FightStakes } from '../presentation/fight-stakes';
import { FightPace } from '../presentation/fight-pace';
import { ConditionMarks } from '../presentation/condition-marks';
import { RowPerson } from '../presentation/row-person';
import { FightStopped } from '../ui/fight-stopped';
import type { ActType } from '../presentation/offer';
import { ActionFeedbackView, type ActionFeedback } from '../presentation/action-feedback';

// A fight as the runner gives it to an agent, turn by turn, as the terminal and the page do: the hand (each move at
// each target, the weapon's blow first), "auto" for this turn as the rules would play it, and "through" to the end.
// A fight had been played whole inside the act that began it, so that a blind walk never had a turn to flee (the
// laboratory's matrix, 15 November).
export interface FightChoice { id: string; label: string; aspects: string[]; type: ActType; marks: string[];
  // It guards against a heavy blow gathered against the one acting (HeavyBlow).
  guards?: true }
export class RunnerFight {
  static readonly auto = 'fight:auto';
  static readonly through = 'fight:through';
  private pending?: { battle: Battle; resolve: (c: Command) => void };
  // The battle last waited in, and what of it was left untold when it ended (see closed).
  private battle?: Battle;
  private closing?: Telling[];
  // What the fight opened on, told then and not again as it closes (GR-05).
  private opening: string[] = [];
  private waking?: () => void;
  private from = 0;
  // Pressed on from where it was asked for, until the engine's one rule stops it (see PressOn), and why it stopped,
  // told with the turn it stopped at.
  private rest = false;
  private pressed = new Pressing();
  private foregone: Foregone;
  // campaign: whose fights they are (Foregone).
  constructor(private readonly campaign?: () => CampaignView) { this.foregone = new Foregone(undefined, '', campaign); }
  // The act set going, on the screen it was offered on, whose row says how its fight would go.
  sets(screen: Screen, act: string): this { this.foregone = new Foregone(screen, act, this.campaign); return this; }
  private halted?: string;
  private opened = false;
  private ground = false;
  // What was left untold of a fight the command met before this one is told before this one's (OR-10210):
  // its last blows had been lost, the telling begun again at the next fight's own count of events.
  private left: Telling[] = [];
  // The controller the session's leg is given: each of the company's turns waits for the agent, unless it said through.
  readonly controller = (battle: Battle): Promise<Command> => {
    if (this.battle && this.battle !== battle) {
      const b = this.battle;
      this.left = this.left.concat(CombatTelling.since(b.events, this.from, b.state)); this.from = 0;
    }
    if (this.battle !== battle) { this.left = this.left.concat(RoundsTold.onset(battle)); }
    this.battle = battle;
    // One it would easily win is fought through, as the page's host fights it (Foregone).
    this.rest = this.foregone.through(battle, this.rest);
    if (this.rest || battle.company?.halted) {
      this.halted = this.pressed.halt(battle) && FightStopped.why(this.pressed, battle);
      if (!this.halted) { return Promise.resolve(Pressing.turn(battle)); }
      this.rest = false;
    }
    return new Promise(resolve => { this.pending = { battle, resolve }; this.waking?.(); });
  };
  // The leg's end, or the next turn the agent must choose in, whichever comes first.
  async next<T>(leg: Promise<T>): Promise<{ done: T } | { turn: true }> {
    // A turn already waiting (asked for before this was listened for) is the next.
    if (this.pending) { return { turn: true }; }
    const turn = new Promise<{ turn: true }>(resolve => { this.waking = resolve.bind(undefined, { turn: true }); });
    const out = await Promise.race([leg.then(done => ({ done })), turn]);
    if ('done' in out) {
      const b = this.battle;
      this.closing = b && [...this.left, ...CombatTelling.since(b.events, this.from, b.state)]; this.left = [];
      this.pending = undefined; this.battle = undefined; this.rest = false; this.halted = undefined; this.from = 0;
      this.opened = false; this.ground = false;
    }
    return out;
  }
  // A fight told turn by turn ends by its last blows, told once as its turns were (BP-02: the outcome had told the
  // whole fight again, "Rat 1" become "the first rat"), then what was witnessed meanwhile and how it ended, as the
  // page's host tells it (EngineHost.unfought); a fight that never waited on the agent keeps its one telling.
  closed(feedback: ActionFeedback): ActionFeedback {
    const closing = this.closing, opened = this.opening;
    this.closing = undefined; this.opening = [];
    return closing ? ActionFeedbackView.fought(feedback, closing, feedback.result ? [feedback.result] : [], opened)
      : feedback;
  }
  get fighting(): boolean { return !!this.pending; }
  // What has happened since the agent last chose, and who stands as they are.
  // begun: what the fight opens on (see FightBegun), said on its first turn.
  lines(begun?: () => string[]): string[] {
    const b = this.pending?.battle;
    if (!b) { return []; }
    const opening = this.opened ? [] : begun?.() ?? [];
    if (!this.opened) { this.opening = opening; }
    this.opened = true;
    const events = b.events, told = [...this.left, ...CombatTelling.since(events, this.from, b.state)].map(t => t.text);
    this.left = [];
    this.from = events.length;
    // Each side named as a side (cold play 7, CL-60: "Bryn 10/10 · Nettle 6/6 · …" had read a hob as one of the
    // company).
    const who = `${RunnerFight.side(b, true)} | against you: ${RunnerFight.side(b, false)}`;
    // What is coming before the company's turn comes round again (see FoeIntents).
    const halted = this.halted ? [`${this.halted} Choose again.`] : [], coming = FoeIntents.lines(b);
    // A fight the company's blows barely bite, said once as it is seen (see FightTurn), and not again where pressing
    // on stopped for it.
    const grind = this.ground ? undefined : FightStopped.turn(b);
    if (grind) { this.ground = true; }
    const turned = grind && grind !== this.halted ? [grind] : [];
    this.halted = undefined;
    return [...opening, ...told, ...coming, ...turned, ...halted, who];
  }
  choices(): FightChoice[] {
    const b = this.pending?.battle;
    if (!b) { return []; }
    const state = b.state;
    // The fight's own repertoire, as the page's (CombatModel): what the company carries to use up among it (cold play
    // 3, CL-14: a warrior died with two healing draughts in her pack, never offered in the fight).
    const hand = CombatChoices.offered(b)
      .sort((x, y) => Number(!['melee', 'ranged'].includes(x.ability.id)) - Number(!['melee', 'ranged'].includes(y.ability.id)))
      .flatMap(c => c.commands.map(m => ({ id: `fight:${m.ability}:${m.target}`, type: 'fight' as const, marks: [],
        aspects: ['flee', 'demand'].includes(c.ability.id) ? [] : ['danger'],
        label: RunnerFight.called(b, c.ability, m.target, c.requiresTarget) + RunnerFight.stake(b, c, m.target),
        ...RunnerFight.answers(b, c.ability).turns ? { guards: true as const } : {} })));
    if (b.company && !b.company.direct) { return hand; }
    const turn = FightPace.turn(RunnerFight.name(b, state.actor), state.actor === state.you);
    // Fought on where the page offers it (FightPace.on): once the company has acted, or as good as won.
    const sides = { foes: state.combatants.filter(f => f.team !== 'fighters'),
      allies: state.combatants.filter(f => f.team === 'fighters') }, ours = new Set(sides.allies.map(f => f.id));
    return [...hand, { id: RunnerFight.auto, label: turn, type: 'fight', aspects: [], marks: [] },
      ...FightPace.on(sides, b.events.some(e => e.type === 'action' && ours.has(e.command.actor)))
        .map(c => ({ id: c.id, label: c.label, type: 'fight' as const, aspects: [], marks: [] }))];
  }
  // The four led with in a fight, as the page's hand leads: the weapon's blow, the way out, this turn, the rest of it.
  offer(): { primary: FightChoice[]; rest: FightChoice[] } { return RunnerFight.four(this.choices()); }
  // By what each is, never by where it falls: the third had been the second-last row, which, with no pressing on to
  // be had, was the last thing in the hand ("Use a minor potion of healing on Hugh Lamb", Hugh unhurt and the leader
  // at 4 of 11: OR-693). The call to yield (Parley) leads after the blow when it is offered.
  static four(all: FightChoice[]): { primary: FightChoice[]; rest: FightChoice[] } {
    const kinds = [/^fight:demand:/, /^fight:flee:/, /^fight:auto$/, /^fight:through$/];
    // A guard against a heavy blow gathered, beside the blow for that turn (FightStakes).
    const guard = all.find(c => c.guards);
    const asked = guard ? kinds.filter(re => re !== kinds[2]) : kinds;
    const primary = [all[0], guard, ...asked.map(re => all.find(c => re.test(c.id)))]
      .filter((c, i, list): c is FightChoice => !!c && list.indexOf(c) === i);
    return { primary, rest: all.filter(c => !primary.includes(c)) };
  }
  // A carried thing is used ("Use a minor potion of healing on Wenna"), as the page calls it; an ability is aimed. The
  // one who plays is "yourself" on their own turn and "you" on another's (OR-10997).
  private static called(b: Battle, ability: { id: string; name: string }, target: string, aimed: boolean): string {
    const whom = RowPerson.aimed(b.state, target) ?? RunnerFight.name(b, target);
    if (ItemCatalog.carried(ability.id)) { return `Use ${ItemNames.called(ability.name)}${aimed ? ` on ${whom}` : ''}`; }
    return aimed ? `${ability.name} at ${whom}` : ability.name;
  }
  // What a move does to a heavy blow gathered against the company, as the page's row says it (FightStakes).
  private static stake(b: Battle, { ability, why }: ActionChoice, target: string): string {
    const a = RunnerFight.answers(b, ability), broken = FightAnswers.broken(a, target, why);
    const said = FightAnswers.said(a).turns ?? FightStakes.breaks({ id: target, name: target, ...broken });
    const step = Figures.would(b.view, b.view.combatants.find(f => f.id === b.view.actor)!, ability, { target });
    const all = [step?.said, said].filter(Boolean).join('; ');
    return all ? ` (${all})` : '';
  }
  private static answers(b: Battle, ability: ArenaAbility): Answers {
    const state = b.view;
    return FightAnswers.of(state, state.combatants.find(f => f.id === state.actor)!, ability);
  }
  private static side(b: Battle, ours: boolean): string {
    return b.state.combatants.filter(f => (f.team === 'fighters') === ours).map(f => [`${f.name} ${f.hp}/${f.maxHp}`,
      ...f.statuses.flatMap(s => ConditionMarks.steps(s) ?? [])].join(', ')).join(' · ');
  }
  private static name(b: Battle, id: string): string { return b.state.combatants.find(f => f.id === id)?.name ?? id; }
  // Why a fight act asked for is not offered: it is another's turn (cold play 3, CL-21: Prepare Charge refused, it
  // being Carlin's turn, and nothing said so).
  whose(id: string): string {
    const b = this.pending?.battle, [, , actor] = /^fight:([^:]+):(.+)$/.exec(id) ?? [];
    if (!b) { return ''; }
    const { state } = b, now = RunnerFight.name(b, state.actor), yours = state.actor === state.you;
    return actor && actor !== state.actor && state.combatants.some(f => f.id === actor && f.team === 'fighters')
      ? ` (it is ${yours ? 'your' : `${now}'s`} turn)` : ` (${yours ? 'you act' : `${now} acts`} now)`;
  }
  // The agent's choice for the turn, by its id.
  choose(id: string): boolean {
    const p = this.pending;
    if (!p) { return false; }
    const legal = p.battle.legalCommands();
    const [, ability, target] = /^fight:([^:]+):(.+)$/.exec(id) ?? [];
    const command = id === RunnerFight.auto || id === RunnerFight.through
      ? Tactics.choose(p.battle.state, SparedUses.by(p.battle, legal))
      : legal.find(c => c.ability === ability && c.target === target);
    if (!command) { return false; }
    if (id === RunnerFight.through) { this.rest = true; }
    this.pending = undefined;
    p.resolve(command);
    return true;
  }
}
