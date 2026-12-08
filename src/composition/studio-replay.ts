import type { BundleSource } from '../campaign/bundle-source';
import { PlaySession, type Transcript } from '../session/play-session';
import { DrawnWorld } from './drawn-world';
import { StudioEdits } from './studio-edits';

// Where a replay came to: the session it made, how many of the steps it took, and, where an edit took a command away
// (a topic renamed, a choice cut), the step it stopped at and why, said as where it stopped, never thrown.
export interface Replayed {
  session: PlaySession; steps: number; of: number; ms: number;
  stopped?: { step: number; command: string; why: string };
}

// A session's commands played again to the same point, from the same world, seed and opening, the files read from the
// source given (the edited one among them): the minimal Studio's replay (OR-8136). The transcript is its commands by
// their stable ids (traces replay by semantic id); a module whose text is unchanged is read from the caches (its parse
// and its lowering, by its text's hash: OR-8072), and only the edited one is lowered and compiled again. The digests
// each step was kept with are not held to: an edit is meant to change what the world is.
export class StudioReplay {
  static async replay(t: Transcript, source: BundleSource): Promise<Replayed> {
    const started = performance.now(), session = await this.begun(t, source);
    const steps = t.steps.map(({ digest: _digest, ...step }) => step);
    for (const [i, step] of steps.entries()) {
      try { await session.replay([step]); } catch (error) {
        const why = error instanceof Error ? error.message : String(error);
        return { session, steps: i, of: steps.length, ms: performance.now() - started,
          stopped: { step: i + 1, command: step.command, why } };
      }
    }
    return { session, steps: steps.length, of: steps.length, ms: performance.now() - started };
  }
  // A source with the files edited read as edited (StudioEdits).
  static over(base: BundleSource, edited: Readonly<Record<string, string>>): BundleSource {
    return new StudioEdits(base, edited);
  }
  // Begun again where it began: a drawn world drawn again from its seed and what it was drawn for (the opening among
  // it), else its campaign started with its company, as every replay tool begins a record (Traces.begun).
  static begun(t: Transcript, source: BundleSource): Promise<PlaySession> {
    return t.drawn ? DrawnWorld.start(t.seed, t.drawn, source)
      : PlaySession.start(t.scenario, t.seed, source, t.party);
  }
}
