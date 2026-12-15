import { Earned } from 'kyr-lang';
import { PlayTool } from '../../src/cli/play-tool';
import { Runner } from '../../src/cli/runner';
import { PendingPlacements } from '../../src/campaign/pending-placements';
import { AsMeant } from './as-meant';
import { GoldenWalk } from './golden-walk';
import { LazyProof } from './lazy-proof';
import type { PlaySession } from '../../src/session/play-session';

// The golden walk played held back or installed whole (--whole), or with what is near held through the first frame
// too (--frame, as the page begins a life): its faces person by person (OR-8742), and what the company could know step
// by step (OR-7850).
export class WalkedFaces {
  // Each person's faces in the order the walk showed them (one, where nothing changed it), by the portraits drawn
  // beside their id in what the runner told and the question the session asked; and, step by step, what the company
  // could know (LazyProof.seen) and what it was told, but the world's changes listed for agents (`changed`: a fact
  // written far off is listed where its placement is caught up, not where the world installed whole wrote it).
  static async of(whole: boolean | 'frame'): Promise<{ faces: Record<string, string[]>; waits: string[];
    held: string[]; steps: unknown[]; session: PlaySession }> {
    const o = PlayTool.parse([...GoldenWalk.args(), ...whole === 'frame' ? ['--frame'] : whole ? ['--whole'] : []]);
    const { journey } = await PlayTool.start({ ...o, earned: false }), session = journey.session;
    Earned.grant(session.campaign);
    const r = new Runner(session), faces: Record<string, string[]> = {}, steps: unknown[] = [];
    const held = PendingPlacements.held(session.campaign).map(p => p.id);
    this.note(r.said(), faces);
    this.note(session.told?.question, faces);
    for (const line of GoldenWalk.lines()) {
      const said = await AsMeant.ask(r, line);
      this.note(said, faces);
      this.note(session.told?.question, faces);
      steps.push([line, { ...said, changed: undefined }, LazyProof.seen(session)]);
      r.idle();
    }
    return { faces, waits: PendingPlacements.waits(session.campaign).map(w => w.id), held, steps, session };
  }
  private static note(x: unknown, faces: Record<string, string[]>): void {
    if (Array.isArray(x)) { for (const y of x) { this.note(y, faces); } return; }
    if (!x || typeof x !== 'object') { return; }
    const o = x as Record<string, unknown>, p = o.portrait as { src?: string } | string | undefined;
    const src = typeof p === 'string' ? p : p?.src;
    if (typeof o.id === 'string' && src) {
      const seen = faces[o.id] ??= [];
      if (seen.at(-1) !== src) { seen.push(src); }
    }
    for (const v of Object.values(o)) { this.note(v, faces); }
  }
}
