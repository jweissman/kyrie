import type { Frame, Request } from '../../src/creation/protocol';
import { PlayCensus, type Caught } from '../../src/presentation/play-census';
import { EngineAside } from './engine-aside';
import { EngineHost } from './engine-host';
import { BuildStamp } from '../../src/session/build-stamp';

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
  override async handle(request: Request): Promise<unknown> {
    if (request.kind === 'health') { return EngineGuard.health(); }
    const game = this.game;
    try { return await super.handle(request); } catch (error) {
      const message = error instanceof Error ? error.message : '';
      if (!EngineGuard.acts.has(request.kind) || !this.played || game !== this.game
        || EngineGuard.protocol.has(message)) { throw error; }
      return this.refused(error, 'command' in request ? request.command
        : `travel:${(request as { destination?: string }).destination ?? ''}`);
    }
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
