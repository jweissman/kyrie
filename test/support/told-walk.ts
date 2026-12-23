import type { Journey } from '../../src/session/journey';
import type { CombatController } from '../../src/session/command-carrier';
import { PlayerView } from '../../src/presentation/player-view';
import { ScreenModel } from '../../src/ui/screen-model';
import { ToldContract } from './told-contract';
import { TurnContract } from './turn-contract';
import { PlayTool } from '../../src/cli/play-tool';
import type { Battle } from '../../src/battle';
import type { Command } from '../../src/model';

// A cold run replayed headless, the telling's contract (ToldContract, OR-10066) held at every turn: each step played
// as the run pressed it (a roll forced where the run's die is the point), its breaches kept by the step's words.
// The careful reader's runs replayed (test/opening-players) walk by it.
export type ToldStep = string | [string, 'pass' | 'fail'];
export class ToldWalk {
  readonly contract = new ToldContract();
  readonly breaches: string[] = [];
  // What the walk saw said, each a claim held true: a pattern read in the pages told, or a fact read as it stood.
  readonly seen: boolean[] = [];
  constructor(readonly j: Journey) {}
  // The careful reader's life (talirawe, Gytha, a hero ranger of the debt origin, begun in the oubliette).
  static async gytha(): Promise<Journey> {
    return (await PlayTool.start(PlayTool.parse(['--world', 'talirawe', '--origin', 'debt', '--as', 'human/ranger/Gytha',
      '--standing', 'hero', '--opening', 'oubliette']))).journey;
  }
  saw(...said: (RegExp | boolean)[]): void {
    this.seen.push(...said.map(r => typeof r === 'boolean' ? r : r.test(this.j.page)));
  }
  // A company that does nothing in a fight, to lose it as the run lost it.
  static idle(this: void, b: Battle): Promise<Command> {
    const legal = b.legalCommands();
    return Promise.resolve(legal.find(x => x.ability === 'wait') ?? legal[0]!);
  }
  // One turn: what the page offered before it, the play, and the breaches of what it told.
  async turn(play: () => Promise<unknown>, label: string): Promise<void> {
    const c = this.j.campaign, from = c.history.length, snapshot = PlayerView.observe(c);
    this.contract.before(ScreenModel.build(c));
    await play();
    this.breaches.push(...this.contract.turn(c, { from, snapshot, screen: ScreenModel.build(c) })
      .map(b => `${label}: ${ToldContract.said(b)}`));
  }
  async played(...steps: ToldStep[]): Promise<void> {
    for (const step of steps) {
      const [words, roll] = typeof step === 'string' ? [step, undefined] : step;
      this.j.roll(roll);
      try { await this.turn(() => this.j.play(words), words); } finally { this.j.roll(); }
    }
  }
  // A step whose fight is fought as the run fought it (a controller of the spec's), its roll forced as above; each
  // question the fight asks held to what is told of its turns (TurnContract).
  async fought(words: string, how: CombatController, roll?: 'pass' | 'fail'): Promise<void> {
    this.j.roll(roll);
    const held = TurnContract.held(this.j.campaign, how, b => { this.breaches.push(`${words}: ${b}`); });
    try { await this.turn(() => this.j.fight(words, held), words); } finally { this.j.roll(); }
  }
}
