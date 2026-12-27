import type { Frame, Request } from '../../src/creation/protocol';
import { PlayCensus, type Caught } from '../../src/presentation/play-census';
import { EngineAside } from './engine-aside';
import { EngineHost } from './engine-host';
import { EngineTakeUp } from './engine-take-up';
import { BuildStamp } from '../../src/session/build-stamp';
import { Oracle, type OracleDecision, type OracleReport } from '../../src/presentation/oracle';
import { FlightMarks } from './flight-marks';

interface FirstAnswer { sent?: number; timing?: Frame['timing'] }
export interface EngineHealth { commit: string; stamp: string; counts: typeof PlayCensus.counts; last: Caught[] }

// Never thrown to the page (the owner, 30 November;
// doc/architecture/rca/2026-11-30-ambiguous-command.md (archived: docs-compact-2026-12-28)): the host the page's worker
// runs, for the painted page and the Spectrum alike. An exception from the engine in an act (a command performed, a
// journey) is caught here, at the boundary. The act is refused: a thrown command commits nothing (Campaign's rollback,
// MT-24), so the frame is the world's as it was, built again and told with the refusal in the world's words; else,
// where the frame itself cannot be built, the frame last told. Counted (PlayCensus), for the census and /health. The
// host's own refusals (one command at a time, no game, another begun) are the protocol's, and go to the page as they
// did; so does anything once the game it was asked of is no longer played.
export class EngineGuard extends EngineHost {
  static readonly protocol = new Set(['A command is already in progress', 'No game is under way',
    'That game is no longer under way.', 'Another game was begun meanwhile.']);
  static readonly acts = new Set<Request['kind']>(['perform', 'travel', 'rehearsal']);
  static readonly starts = new Set<Request['kind']>(['begin', 'set-out', 'resume']);
  // The start's time and each decision's, for the crystal ball (CrystalBall).
  private readonly timings: { start?: number; decisions: OracleDecision[] } = { decisions: [] };
  // When the first frame went out during the act under way: a fight's opening answers the act, while the request
  // itself stays open until the fight is over, so an attack's time had been the whole fight, the player's thinking
  // included (OR-9214: the crystal ball's "6576 ms attack", the engine's part under 150 ms).
  // Keep the first answer with its pending request. A long fight can outlive
  // any window of recent frames. Only the timestamp and timing fields are retained.
  private readonly pending: Set<FirstAnswer>;
  constructor(post: ConstructorParameters<typeof EngineHost>[0]) {
    const pending = new Set<FirstAnswer>();
    super(m => {
      if (m.kind === 'frame' && pending.size) {
        const sent = performance.now();
        for (const answer of pending) { answer.sent = sent; answer.timing = m.frame.timing; }
        pending.clear();
      }
      post(m);
    });
    this.pending = pending;
  }
  override async handle(request: Request): Promise<unknown> {
    if (request.kind === 'health') { await this.checked(); return EngineGuard.health(); }
    // The oracle's report with the start's and the decisions' times this host has seen (OR-1151, the crystal ball).
    if (request.kind === 'about') { return Oracle.timings(await super.handle(request) as OracleReport, this.timings); }
    if (request.kind === 'record') { return this.played ? Oracle.record(this.played) : null; }
    const start = EngineGuard.starts.has(request.kind), decided = EngineGuard.acts.has(request.kind);
    if (!start && !decided) { return super.handle(request); }
    const game = this.game, began = performance.now(), answer: FirstAnswer = {};
    this.pending.add(answer);
    try {
      const done = await super.handle(request);
      const took = (answer.sent ?? performance.now()) - began;
      if (start) { this.timings.start = took; this.timings.decisions.length = 0; }
      if (decided && game === this.game) {
        // Never attach the closing frame's costs to a fight's opening.
        const timing = answer.sent === undefined ? (done as Partial<Frame> | undefined)?.timing : answer.timing;
        this.timings.decisions.push(EngineGuard.decision(request, timing, took));
      }
      return done;
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      if (!decided || !this.played || game !== this.game
        || EngineGuard.protocol.has(message)) { throw error; }
      return this.refused(error, EngineGuard.act(request));
    } finally { this.pending.delete(answer); }
  }
  // The frame built, its projection marked for the flight recorder (OR-9661).
  protected override settled(): Frame { return FlightMarks.projected(() => super.settled()); }
  // An act asked of the engine, by the command its row has.
  private static act(request: Request): string {
    return 'command' in request ? request.command : 'move' in request ? `trial:${request.move}`
      : `travel:${(request as { destination?: string }).destination ?? ''}`;
  }
  // A decision as the crystal ball tells it: its act and its frame's parts (Frame.timing).
  private static decision(request: Request, timing: Frame['timing'], ms: number): OracleDecision {
    return { ms, act: EngineGuard.act(request), ...timing ? { parts: Object.fromEntries(Object.entries(timing)
      .filter(([, v]) => typeof v === 'number').map(([k, v]) => [k, Math.round(v)])) } : {} };
  }
  // The checks the life played still owes made before /health is told, so that one that fails is in its counts
  // (OwedChecks; pages.yml's smoke is red by them).
  private async checked(): Promise<void> {
    await this.idle();
    if (this.played) { Array.from(EngineTakeUp.owed(this.played)); }
  }
  // What is true of this build as it runs, for /health (health.html): nothing of it leaves the browser.
  static health(): EngineHealth {
    return { ...BuildStamp.about, counts: PlayCensus.counts, last: [...PlayCensus.last] };
  }
  private refused(error: unknown, command: string): Frame {
    const said = PlayCensus.refused(error, 'host', command);
    this.fought = undefined; this.told = undefined;
    try { return this.asked(EngineAside.followed(this.settled(), said)); } catch {
      const shown = this.aside.last;
      if (!shown) { throw error; }
      return this.asked(EngineAside.followed(shown, said));
    }
  }
}
