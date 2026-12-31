import { Config } from '../ports/config';
// What went wrong in play and was kept from the player (the owner, 30 November: never let an exception bubble through
// to the player, or show a literal error in a production build;
// doc/architecture/rca/2026-11-30-ambiguous-command.md (archived: docs-compact-2026-12-28)). The counts since the
// process began, which the census and /health read, never the page:
//   collided: offered acts that met another's public id, told apart or offered once (ActionPresentation.apart);
//   twinned:  one act grounded twice, the same words and bindings, offered once (apart: OR-4701, the sev-0's pair
//             of one act, which the census had not counted and so no scan or walk could have seen);
//   pruned:   offers dropped because presenting them threw, the rest drawn (the soft prune: PlayCensus.row);
//   caught:   engine errors caught at a client's boundary, the act refused and the frame kept (PlayCensus.refused).
// Under `bun test` nothing is caught: the throw is the spec's to see (strict), unless a spec of the boundary itself
// says otherwise.
export interface Caught { at: string; command?: string; error: string }
export class PlayCensus {
  // What the player is told of an act the engine could not carry out: the act refused, in the world's words.
  static readonly cannot = 'That can\'t be done just now.';
  // What the engine answers of a game let go for another (EngineHost): nothing of the one now played.
  static readonly past: readonly string[] = ['That game is no longer under way.', 'Another game was begun meanwhile.'];
  // A game that could not be kept (OR-5262), said once in every client; play goes on, and the keep is tried again.
  static readonly unkept = 'This game could not be kept just now. Play on: it is kept again as you go.';
  static collided = 0;
  static twinned = 0;
  static pruned = 0;
  static caught = 0;
  // The last few caught or pruned, for the census and /health to say what they were.
  static readonly last: Caught[] = [];
  // undefined: strict under `bun test` alone (read when asked, never as the module loads).
  static strict?: boolean;
  static get strictly(): boolean { return this.strict ?? Config.current.env === 'test'; }
  static get counts(): { collided: number; twinned: number; pruned: number; caught: number } {
    return { collided: this.collided, twinned: this.twinned, pruned: this.pruned, caught: this.caught };
  }
  // An engine error at a client's boundary: rethrown where strict, else counted and the refusal's words given.
  static refused(error: unknown, at: string, command?: string): string {
    if (this.strictly) { throw error; }
    return this.counted(error, at, command);
  }
  // The same, never rethrown: for a client that always kept going past a throw (the terminal said it and asked again).
  static counted(error: unknown, at: string, command?: string): string {
    this.caught++;
    this.noted({ at, ...command ? { command } : {}, error: this.said(error) });
    return this.cannot;
  }
  // One offer presented, or none where presenting it threw (strict: the throw), counted.
  static row<T>(present: () => T, at: string, command?: string): T | undefined {
    try { return present(); } catch (error) {
      if (this.strictly) { throw error; }
      this.pruned++;
      this.noted({ at, ...command ? { command } : {}, error: this.said(error) });
      return undefined;
    }
  }
  static said(error: unknown): string { return error instanceof Error ? `${error.name}: ${error.message}` : String(error); }
  private static noted(caught: Caught) {
    this.last.push(caught);
    if (this.last.length > 12) { this.last.shift(); }
  }
}
