import type { Frame, Request } from '../../src/creation/protocol';
import { PlayCensus, type Caught } from '../../src/presentation/play-census';
import { EngineAside } from './engine-aside';
import { EngineHost } from './engine-host';
import { BuildStamp } from '../../src/session/build-stamp';
import { Oracle, type OracleDecision, type OracleReport } from '../../src/presentation/oracle';
import { FlightMarks } from './flight-marks';

export interface EngineHealth { commit: string; stamp: string; counts: typeof PlayCensus.counts; last: Caught[] }

// Never thrown to the page (the owner, 30 November; doc/architecture/rca/2026-11-30-ambiguous-command.md): the host
// the page's worker runs, for the painted page and the Spectrum alike. An exception from the engine in an act (a
// command performed, a journey) is caught here, at the boundary. The act is refused: a thrown command commits nothing
// (Campaign's rollback, MT-24), so the frame is the world's as it was, built again and told with the refusal in the
// world's words; else, where the frame itself cannot be built, the frame last told. Counted (PlayCensus), for the
// census and /health. The host's own refusals (one command at a time, no game, another begun) are the protocol's, and
// go to the page as they did; so does anything once the game it was asked of is no longer played.
export class EngineGuard extends EngineHost {
  static readonly protocol = new Set(['A command is already in progress', 'No game is under way',
    'That game is no longer under way.', 'Another game was begun meanwhile.']);
  static readonly acts = new Set<Request['kind']>(['perform', 'travel']);
  static readonly starts = new Set<Request['kind']>(['begin', 'set-out', 'resume']);
  // The start's time and each decision's, for the crystal ball (CrystalBall).
  private readonly timings: { start?: number; decisions: OracleDecision[] } = { decisions: [] };
  // When the first frame went out during the act under way: a fight's opening answers the act, while the request
  // itself stays open until the fight is over, so an attack's time had been the whole fight, the player's thinking
  // included (OR-9214: the crystal ball's "6576 ms attack", the engine's part under 150 ms).
  // The times of the frames lately sent, each request's answer the first of them after it began (requests overlap: a
  // fight's blows are asked while the act that opened it is still under way).
  private readonly frames: number[];
  constructor(post: ConstructorParameters<typeof EngineHost>[0]) {
    const frames: number[] = [];
    super(m => { if (m.kind === 'frame') { frames.push(performance.now()); if (frames.length > 64) { frames.shift(); } } post(m); });
    this.frames = frames;
  }
  override async handle(request: Request): Promise<unknown> {
    if (request.kind === 'health') { return EngineGuard.health(); }
    // The oracle's report with the start's and the decisions' times this host has seen (OR-1151, the crystal ball).
    if (request.kind === 'about') { return Oracle.timings(await super.handle(request) as OracleReport, this.timings); }
    if (request.kind === 'record') { return this.played ? Oracle.record(this.played) : null; }
    const game = this.game, began = performance.now();
    try {
      const done = await super.handle(request), framed = this.frames.find(at => at >= began);
      // An act answered by a frame before its request ends (a fight opened) is timed to that frame.
      const took = (framed ?? performance.now()) - began;
      if (EngineGuard.starts.has(request.kind)) { this.timings.start = took; this.timings.decisions.length = 0; }
      const decided = EngineGuard.acts.has(request.kind);
      if (decided) { this.timings.decisions.push(EngineGuard.decision(request, done, took)); }
      return done;
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      if (!EngineGuard.acts.has(request.kind) || !this.played || game !== this.game
        || EngineGuard.protocol.has(message)) { throw error; }
      return this.refused(error, 'command' in request ? request.command
        : `travel:${(request as { destination?: string }).destination ?? ''}`);
    }
  }
  // The frame built, its projection marked for the flight recorder (OR-9661).
  protected override settled(): Frame { return FlightMarks.projected(() => super.settled()); }
  // A decision as the crystal ball tells it: its act and its frame's parts (Frame.timing).
  private static decision(request: Request, done: unknown, ms: number): OracleDecision {
    const act = 'command' in request ? request.command : `travel:${(request as { destination?: string }).destination ?? ''}`;
    const timing = (done as Partial<Frame> | undefined)?.timing as Record<string, number> | undefined;
    return { ms, act, ...timing ? { parts: Object.fromEntries(Object.entries(timing)
      .filter(([, v]) => typeof v === 'number').map(([k, v]) => [k, Math.round(v)])) } : {} };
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
