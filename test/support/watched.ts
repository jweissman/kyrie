import { afterAll } from 'bun:test';
import { appendFileSync } from 'node:fs';
import { PlaySession } from '../../src/session/play-session';
import { PlayerView } from '../../src/presentation/player-view';
import { ScreenModel } from '../../src/ui/screen-model';
import type { Campaign } from '../../src/campaign/campaign';
import { AimOrder, type AimRule } from '../../src/presentation/aim-order';
import { GlanceLeads } from '../../src/presentation/glance-leads';
import { GlanceRows } from '../../src/presentation/glance-rows';
import { FourSeats } from '../../src/frame/four-seats';
import { ToldContract } from './told-contract';

// The telling's contract (ToldContract, OR-10066) held at every press any spec makes, and not at a few walks' alone:
// preloaded where asked for, it stands round the one way a client acts (PlaySession.command), reads the page before
// the press and after it, and writes a line for each breach and one for each spec's presses. It watches and no more:
// what it finds fails nothing, a fault of its own is written as one, and the spec's answer is the session's. Summed
// by scripts/watched.ts. A press costs two pages more, so a spec that counts what is read or timed is not watched
// with sense: the run is one of its own, whose own passes and failures are not read.
// And which rule of the aim's order gave its answer (AimOrder), at every glance taken: one that never does is to go.
// So with the passes a page is made by (GlanceRows, GlanceLeads, FourSeats): how often each changed what it was given.
//   KYRIE_WATCH=<file> bun test --preload ./test/support/watched.ts <specs>; bun scripts/watched.ts <file>
export interface Watched { spec: string; world: string; presses?: number; kind?: string; act?: string; said?: string;
  fault?: string; rules?: Record<string, number>; passes?: Record<string, number> }
export class Watching {
  private static readonly games = new WeakMap<Campaign, ToldContract>();
  private static readonly out = process.env.KYRIE_WATCH;
  private static readonly rules: Record<string, number> = {};
  private static readonly passes: Record<string, number> = {};
  // Each rule counted as it answers, under its name, and written once, as the specs end.
  private static counted(rule: AimRule): void {
    const of = rule.of, { rules } = this;
    (rule as { of: AimRule['of'] }).of = function counted(c) {
      const answer = of(c);
      if (answer) { rules[rule.name] = (rules[rule.name] ?? 0) + 1; }
      return answer;
    };
  }
  // Each pass counted as it changes what it is given: the rows, or the acts led and the aim's step among them.
  private static changing<T, P>(pass: { readonly name: string; of(made: T, page: P): T },
    drawn: (made: T) => unknown): void {
    const of = pass.of, { passes } = this;
    (pass as { of(made: T, page: P): T }).of = function changing(made, page) {
      const was = JSON.stringify(drawn(made)), now = of(made, page);
      if (JSON.stringify(drawn(now)) !== was) { passes[pass.name] = (passes[pass.name] ?? 0) + 1; }
      return now;
    };
  }
  static begin(): void {
    if (!this.out) { return; }
    for (const rule of [...AimOrder.rules, ...AimOrder.led]) { this.counted(rule); }
    for (const pass of [...GlanceRows.held, ...GlanceRows.about]) { this.changing(pass, rows => rows); }
    for (const pass of GlanceLeads.passes) { this.changing(pass, l => [l.acts, l.continuance, l.pull, l.past]); }
    for (const pass of FourSeats.passes) { this.changing(pass, at => at); }
    afterAll(this.ended.bind(this));
    const carried = Object.getOwnPropertyDescriptor(PlaySession.prototype, 'command')!.value as PlaySession['command'];
    PlaySession.prototype.command = async function command(this: PlaySession, given, controller) {
      // A journey's legs are told as the journey is, at its end.
      if (typeof given.movement === 'object') { return carried.call(this, given, controller); }
      const c = this.campaign, contract = Watching.contract(c), before = Watching.sure(c, () => {
        contract.before(ScreenModel.build(c));
        return { from: c.history.length, snapshot: PlayerView.observe(c) };
      });
      const done = await carried.call(this, given, controller);
      if (before) {
        Watching.sure(c, () => {
          const found = contract.turn(c, { ...before, screen: ScreenModel.build(c) });
          Watching.write(c, { presses: 1 });
          for (const b of found) { Watching.write(c, { kind: b.kind, act: b.act, said: ToldContract.said(b) }); }
        });
      }
      return done;
    };
  }
  private static ended(): void {
    appendFileSync(this.out!, `${JSON.stringify({ spec: '', world: '', rules: this.rules, passes: this.passes })}\n`);
  }
  private static contract(c: Campaign): ToldContract {
    const kept = this.games.get(c) ?? new ToldContract();
    this.games.set(c, kept);
    return kept;
  }
  private static sure<T>(c: Campaign, read: () => T): T | undefined {
    try { return read(); } catch (e) {
      this.write(c, { fault: String((e as Error).message ?? e).slice(0, 300) });
      return undefined;
    }
  }
  private static write(c: Campaign, line: Partial<Watched>): void {
    const spec = Bun.main.replace(`${process.cwd()}/`, '');
    appendFileSync(this.out!, `${JSON.stringify({ spec, world: c.module.id, ...line })}\n`);
  }
}
Watching.begin();
