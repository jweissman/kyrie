import type { ActionIdentity } from 'kyr-lang';
// One command, from resolved to committed (MT-24, command-receipt.md's second step): the phases it went through, in
// order, and the receipt written once at its end, or its being undone. The session runs it (PlaySession.perform):
// resolved (the choice found offered), executed (the campaign carried it out), expanded (what came of it drawn: the
// country beyond), told (what is said of it), settled (the aims after it), and committed (its step kept, its receipt
// written); or undone, at whichever phase failed, nothing of it kept. The order is enforced, not only recorded (the
// external review of 25 November: a phase skipped, repeated or reached after the end had been accepted silently):
// each phase after the one before it, undone from any not yet ended, nothing after either end, one receipt.
export type Phase = 'resolved' | 'executed' | 'expanded' | 'told' | 'settled' | 'committed' | 'undone';
// What a command came to, written once as it is committed: the command as sent, the revision it moved the game to
// (the steps kept: a transcript replays to it), and its outcome, or undone if it failed.
// Where its time went, in milliseconds (the architecture review of 1 December: every request's receipt says it, so
// that a measure says where its time went): the command resolved; executed (the world's act, a fight's waits on its
// controller within it); expanded (the country beyond drawn and installed); narrated (what is told of it); settled
// (its aims, after it and resumed); checkpointed (its step's digest, and the game kept by a host); projected (its
// frame: the screen, the narrator's leaf, the question and its rows); and background (what is reckoned or prepared
// ahead while the player reads); and, of the narrator's leaf, its glance apart (what the place offers at a glance,
// its lead and its ways: Glance.of), so that the telling and the glance are each measured (OR-8474). What comes after
// the receipt is written (projected, checkpointed by a host, background) is charged to it by whoever does it
// (PlaySession.spend), as the work of the request it answers.
export type Spent = 'resolve' | 'execute' | 'expand' | 'narrate' | 'glance' | 'settle' | 'checkpoint' | 'project'
  | 'background';
export type Timings = Record<Spent, number>;
// act: the act committed, by its one identity, as the campaign's event carried it out (CampaignEvent.act, OR-7968):
// what a receipt is keyed by, whatever the command's words or the name its installation stores the act by.
export interface Receipt {
  id: string; revision: number; outcome: 'success' | 'failure' | 'undone'; timings: Timings; act?: ActionIdentity;
  // The question the row pressed was offered with, and whom it was asked of, where this act is that question put once
  // the talk was open (FourAsks).
  asked?: { act: string; of: string };
  // The lifecycle's diagnostic: an act committed that did nothing, wrote nothing and said nothing (InertAct, OR-10200).
  inert?: true;
  // Speech or narration with no other effect, or just clock bookkeeping (OR-10216).
  wordsOnly?: 'alone' | 'clock';
}
export class OpenCommand {
  // The phases each may follow: expanded only where something is drawn beyond (else told follows executed), and an aim
  // followed (follow:) is committed as it is resolved.
  private static readonly after: Record<Phase, readonly Phase[]> = {
    resolved: [], executed: ['resolved'], expanded: ['executed'], told: ['executed', 'expanded'], settled: ['told'],
    committed: ['settled', 'resolved'], undone: ['resolved', 'executed', 'expanded', 'told', 'settled'],
  };
  readonly phases: Phase[] = ['resolved'];
  readonly timings: Timings;
  // resolved: what resolving it took, before it was open.
  constructor(readonly id: string, resolved = 0) { this.timings = { ...OpenCommand.none, resolve: resolved }; }
  static readonly none: Readonly<Timings> = { resolve: 0, execute: 0, expand: 0, narrate: 0, glance: 0, settle: 0,
    checkpoint: 0, project: 0, background: 0 };
  // A part of it done and timed: charged to its receipt.
  time<T>(spent: Spent, f: () => T): T {
    const began = performance.now();
    try { return f(); } finally { OpenCommand.charge(this.timings, spent, performance.now() - began); }
  }
  async timed<T>(spent: Spent, f: () => Promise<T>): Promise<T> {
    const began = performance.now();
    try { return await f(); } finally { OpenCommand.charge(this.timings, spent, performance.now() - began); }
  }
  // Charged from when it began to now, if there is a receipt to charge.
  static since(this: void, timings: Timings | undefined, spent: Spent, began: number): void {
    if (timings) { OpenCommand.charge(timings, spent, performance.now() - began); }
  }
  static charge(timings: Timings, spent: Spent, ms: number): void { timings[spent] += ms; }
  get phase(): Phase { return this.phases.at(-1)!; }
  // Ended, committed or undone: nothing more happens to it.
  get ended(): boolean { return this.phase === 'committed' || this.phase === 'undone'; }
  reach(phase: Phase): void {
    if (!OpenCommand.after[phase].includes(this.phase)) {
      throw new Error(`Command ${this.id}: ${phase} cannot follow ${this.phase} (${this.phases.join(' → ')})`);
    }
    this.phases.push(phase);
  }
  // Its receipt, once, as it ends: the revision its step moves the game to, and what came of it.
  receipt(revision: number, outcome: Receipt['outcome'], act?: ActionIdentity): Receipt {
    this.reach(outcome === 'undone' ? 'undone' : 'committed');
    return { id: this.id, revision, outcome, timings: this.timings, ...act ? { act } : {} };
  }
}
