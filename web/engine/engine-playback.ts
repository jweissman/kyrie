import type { Battle } from '../../src/battle';
import { CompanyMirror } from '../../src/campaign/company-mirror';
import type { Frame } from '../../src/creation/protocol';
import type { CombatScreen } from '../../src/presentation/screen-types';
import { TrialBook } from '../../src/ui/trial-book';
import { FightFrame, type Drawn } from './fight-frame';
import { EngineRehearsal, type Stage } from './engine-rehearsal';
import type { TrialBill } from './trial-bill';

// A trial as it is shown: its fight, by which dice, where it is said to be fought, and how much of it has been told.
interface Showing { battle: Battle; place: Frame; drawn: Drawn; told: number }

// A fight that plays itself on the fight's own page (the owner, 28 December: "the rehearsals possible from the phb
// should be playbacks in the full combat interface, not just a sim -- we should be able to pause, replay etc."; DR-507,
// OR-12920): both sides by the game's own tactics, a blow at a time, each frame the fight's as any other's is told. The
// same dice are the same fight, so that one shown again is that one. Its rows are the engine's (TrialBook): paused, it
// waits; hurried, each blow is shown for less; to its end, the rest is told at once.
export class EnginePlayback {
  static readonly moves = new Set(['watch', 'again', 'dice', 'hold', 'go', 'next', 'pace', 'end']);
  // How long a blow is shown at a fight's own pace, and the page left still after the blows of a turn (ms).
  static readonly beat = 520;
  static readonly rest = 560;
  private at?: Showing;
  private timer?: ReturnType<typeof setTimeout>;
  private playing = false;
  private pace = 1;
  private dice = 1;
  private showings = 0;
  // How each trial watched to its end came out, by its dice.
  private readonly ended = new Map<number, string | null>();
  constructor(private readonly host: Pick<Stage, 'played' | 'fights' | 'back'>, private readonly bill: TrialBill,
    private readonly post: (frame: Frame) => void) {}
  // Let go: another fight is on, or nobody is watching.
  stop(): void { this.playing = false; clearTimeout(this.timer); }
  // A move of the watcher's, and the fight as it then stands. Any stops the clock, which goes on from it again.
  take(move: string): Frame {
    clearTimeout(this.timer);
    let skipped = false;
    if (['watch', 'again', 'dice'].includes(move) || !this.at) {
      this.dice += Number(move === 'dice');
      this.open();
    } else if (move === 'hold') { this.playing = false; }
    else if (move === 'go') { this.playing = true; this.step(); }
    else if (move === 'next') { this.step(); }
    else if (move === 'pace') { this.pace = TrialBook.after(this.pace); }
    else { this.playing = false; skipped = true; while (!this.at.battle.view.outcome) { this.blow(); } }
    return this.shown(skipped);
  }
  private open(): void {
    const { campaign: c } = this.host.played!, { foe } = this.bill, back = this.host.back();
    const battle = c.within(() => CompanyMirror.watched(c, foe, `book:${foe.id}:${this.dice}`));
    const { party } = back.screen, theirs = battle.view.combatants.filter(f => f.team !== 'fighters');
    this.showings++; this.playing = true;
    this.at = { battle, told: 0, drawn: { campaign: c, party, ...this.bill.drawn(battle, party),
      ...foe.called ? { called: new Map(theirs.map(f => [f.id, foe.called!])) } : {} },
    place: { ...back, screen: EngineRehearsal.staged(back.screen, this.bill.place), opening: [this.bill.opening()] } };
  }
  private blow(): void {
    const { battle } = this.at!, c = this.host.played!.campaign;
    c.within(() => battle.step(battle.chosen()));
  }
  // On by whoever's turn it is, and by the next where that one's has nothing to tell.
  private step(): void {
    const { battle } = this.at!, from = this.told();
    while (!battle.view.outcome && this.told() === from) { this.blow(); }
  }
  private told(): number { return this.at!.battle.events.filter(e => e.type === 'action').length; }
  // The frame as it stands, and the next blow after it once this one's have been seen.
  private shown(skipped = false): Frame {
    const at = this.at!, frame = this.frame(at, skipped), told = frame.combat!.exchanges.length;
    const over = !!at.battle.view.outcome, blows = Math.max(1, told - at.told);
    at.told = told;
    this.playing &&= !over;
    if (this.playing) {
      this.timer = setTimeout(() => { this.step(); this.post(this.shown()); },
        (blows * EnginePlayback.beat + EnginePlayback.rest) / this.pace);
    }
    return frame;
  }
  private frame(at: Showing, skipped: boolean): Frame {
    const { battle, place, drawn } = at, over = !!battle.view.outcome, beat = EnginePlayback.beat / this.pace;
    return drawn.campaign.within(() => {
      const combat = { ...over ? this.over(at) : this.on(at), watched: { showing: this.showings, beat,
        rows: over ? [] : TrialBook.watched(this.playing, this.pace), ...skipped ? { skipped } : {} } };
      return EngineRehearsal.frame({ ...place, combat }, { kind: 'place' });
    });
  }
  // While it is fought: nobody's hand in it, so no moves offered; its clock running, or held.
  private on({ battle, drawn }: Showing): CombatScreen {
    const seen = this.host.fights.waits(battle, drawn);
    return { ...seen, abilities: [],
      ...seen.time ? { time: { ...seen.time, ...this.playing ? { running: true } : {} } } : {} };
  }
  private over({ battle, drawn }: Showing): CombatScreen {
    this.ended.set(this.dice, battle.view.outcome);
    const seen = FightFrame.ended(battle, battle.events, drawn);
    return { ...seen, after: [...seen.after ?? [], ...TrialBook.tally([...this.ended.values()])],
      onward: TrialBook.onward(this.bill.foe) };
  }
}
