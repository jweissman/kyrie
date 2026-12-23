import type { CombatController, PlaySession } from '../../src/session/play-session';
type Performed = (command: string, controller?: CombatController, id?: unknown) => Promise<CampaignEvent>;
import type { CampaignEvent } from '../../src/record/command-event';
import { Invariants, type Violation } from '../../src/autoplay/invariants';
import { AutoplayRun } from '../../src/autoplay/run';
import type { Trip, Watch } from '../quantity/expeditions';
import { QuantityDays } from '../quantity/days';

// What a long life must keep true at every turn (OR-7364): the autoplay laboratory's invariants (src/autoplay/
// invariants.ts, the seeded headless journeys' own), read after every command the life performs, however the policy
// came to it (its own acts, a journey's legs, the honest player's first walk down): every creature as the rules allow,
// something offered while the game goes on, the company's standing agreeing with whether it goes on, its faces on the
// scene, each command telling something and taking the time the page said. A game kept and opened again is the same
// game, read once an expedition (Invariants.roundtrip: a checkpoint opened whole is too dear for every turn). A throw
// from a command is kept too, before it goes on to the policy, which would have swallowed it.
// Each breach is kept with the turn it came on and the command, so that the same seed and calling, played again,
// meets it at the same turn. And between expeditions, whether the life goes on (QuantityExpeditions' Watch): not when
// it is stuck (expeditions that move nothing), its game days are spent or the runner's wall clock is.
export interface Breach { kind: string; message: string; turn: number; trip: number; command: string }
export interface Cap { days: number; trips: number; ms: number }
export type End = 'died' | 'days' | 'trips' | 'stuck' | 'budget' | 'threw';
export class SoakWatch implements Watch {
  readonly breaches: Breach[] = [];
  // The protagonist's level and hit points after each expedition.
  readonly felt: { level: number; hp: number }[] = [];
  // The expeditions made so far (the policy's own list, as it grows).
  trips: readonly Trip[] = [];
  turn = 0; trip = 0; count = 0; clock = 0; still = 0; last = '';
  end?: End;
  s?: PlaySession;
  // Breaches past so many are counted, not kept: one broken rule repeats every turn after.
  static readonly most = 20;
  // Three expeditions alike that move nothing (the same place, nothing done) is a life stuck.
  static readonly stuck = 3;
  constructor(readonly cap: Cap, readonly began = Date.now()) {}
  start(s: PlaySession): void {
    this.s = s; this.clock = QuantityDays.clock(s);
    // The session's own perform, below its one public lifecycle (OR-9503): every act, each leg of a journey its own,
    // reached as the watch's hook it is.
    const inner = s as unknown as { perform: Performed };
    inner.perform = this.performed.bind(this, inner.perform.bind(s));
  }
  on(s: PlaySession, done: readonly Trip[]): boolean {
    this.trips = done;
    if (done.length) { this.trip = done.length; this.kept(); this.feel(s); }
    const mark = `${s.campaign.world.one('at', 'party')}:${s.campaign.history.length}`;
    this.still = mark === this.last ? this.still + 1 : 0; this.last = mark;
    this.end = SoakWatch.halt({ still: this.still, days: this.days(s), ms: Date.now() - this.began }, this.cap);
    if (this.end) { return false; }
    this.trip = done.length + 1;
    return true;
  }
  days(s: PlaySession): number { return (QuantityDays.clock(s) - this.clock) / 1440; }
  // Whether a life still standing stops before its next expedition, and why: stuck, its days spent, or its budget.
  static halt(at: { still: number; days: number; ms: number }, cap: Cap): End | undefined {
    return at.still >= this.stuck ? 'stuck' : at.days >= cap.days ? 'days' : at.ms >= cap.ms ? 'budget' : undefined;
  }
  feel(s: PlaySession): void {
    const me = SoakWatch.protagonist(s);
    this.felt.push({ level: me?.base.level ?? 0, hp: me?.state.hp ?? 0 });
  }
  static protagonist(s: PlaySession) {
    const r = s.campaign.readout;
    return r.creatures.find(k => r.partyIds.includes(k.id) && /member_party_1$/.test(k.id))
      ?? r.creatures.find(k => k.id === r.partyIds[0]);
  }
  private async performed(perform: Performed, command: string, controller?: CombatController, id?: unknown):
    Promise<CampaignEvent> {
    const s = this.s!, n = ++this.turn, said = this.said(command), from = AutoplayRun.minutes(s);
    let event: CampaignEvent;
    try { event = await perform(command, controller, id); } catch (error) {
      this.keep([{ kind: 'throw', message: (error as Error).message }], command, n);
      throw error;
    }
    this.keep([...Invariants.creatures(s), ...Invariants.offered(s), ...Invariants.party(s), ...Invariants.faces(s),
      ...Invariants.told(event), ...Invariants.time(said, AutoplayRun.minutes(s) - from, event)], command, n);
    return event;
  }
  // The game kept and opened again: once an expedition.
  kept(): void { this.keep(Invariants.roundtrip(this.s!), 'checkpoint'); }
  // What the page said the command would take, where it offers it (a journey's leg aside: none is offered as a row).
  private said(command: string): number | undefined {
    if (/^(travel:|follow:|take-up:)/.test(command)) { return undefined; }
    try { return AutoplayRun.said(this.s!, command); } catch { return undefined; }
  }
  keep(found: Violation[] | { kind: string; message: string }[], command: string, turn = this.turn): void {
    for (const v of found) {
      this.count++;
      if (this.breaches.length < SoakWatch.most) {
        this.breaches.push({ kind: v.kind, message: v.message, turn, trip: this.trip, command });
      }
    }
  }
}
