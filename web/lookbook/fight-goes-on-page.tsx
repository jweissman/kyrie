import { createRoot } from 'react-dom/client';
import { FightHand } from '../../src/frame/fight-hand';
import { SheetTree } from '../../src/frame/sheet-tree';
import type { Choice } from '../../src/presentation/choice-list';
import { FightPace } from '../../src/presentation/fight-pace';
import { RehearsalRows as R } from '../../src/presentation/rehearsal-view';
import type { CombatScreen } from '../../src/presentation/screen-types';
import { EngineClient } from '../reader/engine-client';
import { TrialReader } from '../reader/trial-reader';
import type { Asked, FightRecord, Stretch } from './fight-record';
import bats from './fight-bats.json';

// A fight that goes on by itself (OR-14114, DR-684; the owner, 31 December: "The normal condition of combat should be
// forward progression"), a first cut to be judged, on a page of the lookbook's alone (DR-234): the fight's one page, as
// a trial of the books' is shown on it, played from a record the engine wrote (scripts/fight-goes-on.ts). One turn is
// told at a time, each as long as the fight's own clock waits for an order (FightPace.wait, DR-378), and twice as long
// where somebody falls or is struck hard. It stops where one of the company could fall and an act would change it, asks
// of that one danger, and goes on from the answer. No rule is here, and no dice: what came of each answer is written.
export class FightGoesOnPage extends TrialReader {
  static readonly records: readonly FightRecord[] = [bats as unknown as FightRecord];
  static readonly slower = 2;
  // No engine is asked anything: the record has it all.
  private readonly alone = Object.assign(this.engine, { request: FightGoesOnPage.never });
  private readonly record = FightGoesOnPage.records.find(r => r.id === this.props.query.get('fight'))
    ?? FightGoesOnPage.records[0]!;
  private on: Stretch = this.record.on;
  private at = 0;
  private playing = false;
  private showing = 0;
  private heard: CombatScreen['exchanges'] = [];
  private timer?: ReturnType<typeof setTimeout>;
  static start() {
    const el = document.getElementById('fight-goes-on');
    if (!el) { return; }
    // The page would begin the game's engine for itself: it is given one that does nothing.
    const { quiet } = FightGoesOnPage;
    Object.assign(window, { [EngineClient.begun]: { postMessage: quiet, terminate: quiet } });
    createRoot(el).render(<FightGoesOnPage query={new URLSearchParams(location.search)} />);
  }
  private static quiet(this: void): void { /* nothing is sent */ }
  private static never(this: void): Promise<never> { return new Promise(FightGoesOnPage.quiet); }
  protected override boot(): Promise<void> {
    document.title = this.record.title;
    this.begin();
    return Promise.resolve();
  }
  override componentWillUnmount() { clearTimeout(this.timer); super.componentWillUnmount(); }
  protected override taken(row: Choice): boolean {
    const move = R.move(row.command);
    if (move === undefined) { return false; }
    clearTimeout(this.timer);
    if (move === 'leave') { this.leave(); }
    else if (move === 'again') { this.begin(); }
    else if (move === 'hold') { this.playing = false; this.shown(); }
    else if (move === 'go') { this.playing = true; this.next(); }
    else { this.answer(Number(move)); }
    return true;
  }
  override leave() { location.href = 'lookbook/index.html#frames'; }
  private begin() {
    this.showing++; this.heard = [];
    this.go(this.record.on);
  }
  private answer(n: number) { this.go(this.on.asked!.answers[n]!.on); }
  private go(on: Stretch) {
    this.on = on; this.at = 0; this.playing = true;
    this.hear(); this.shown();
  }
  private next() {
    if (this.at >= this.on.blows.length - 1) { return; }
    this.at++;
    this.hear(); this.shown();
  }
  private hear() { this.heard = [...this.heard, ...this.on.blows[this.at]!.combat.exchanges]; }
  // The fight as it now stands, and the next turn of it after this one has been seen.
  private shown() {
    const blow = this.on.blows[this.at]!, { combat } = blow, last = this.at === this.on.blows.length - 1;
    const asked = last ? this.on.asked : undefined, long = blow.slow ? FightGoesOnPage.slower : 1;
    const beat = FightPace.wait * long, more = Math.max(0, combat.exchanges.length - 1);
    this.playing &&= !last;
    const rows = asked ? this.answers(asked) : this.playing ? [R.row('hold', 'Hold'), this.away]
      : [R.row('go', 'Go on'), R.row('again', 'From the start'), this.away];
    this.drawn({ ...combat, exchanges: this.heard,
      ...asked ? { halted: asked.said } : {},
      ...combat.time ? { time: { ...combat.time, ...this.playing ? { running: true as const } : {} } } : {},
      ...combat.outcome ? { onward: [R.row('again', 'From the start'), this.away] } : {},
      watched: { showing: this.showing, beat, rows: combat.outcome ? [] : rows } });
    if (this.playing) { this.timer = setTimeout(this.next.bind(this), beat * (more + 1)); }
  }
  // The fight over its place, with its own question as the engine asks it (MenuTree.question).
  private drawn(combat: CombatScreen) {
    const { record } = this, asked = SheetTree.fight(combat)!;
    this.stand({ ...record.frame, opening: [record.opening], combat, question: { focus: { kind: 'place' }, fight: asked,
      hand: FightHand.of(asked.sections, false, !!combat.time) } });
  }
  // At most three, each with what becomes of whoever could fall, and the way back.
  private answers(asked: Asked): Choice[] {
    return [...asked.answers.map((a, n) => ({ ...R.row(String(n), a.label, a.note), stakeBrief: a.note })), this.away];
  }
  private readonly away = R.row('leave', 'Back to the lookbook');
}
