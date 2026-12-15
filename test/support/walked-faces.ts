import { Earned } from 'kyr-lang';
import { PlayTool } from '../../src/cli/play-tool';
import { Runner } from '../../src/cli/runner';
import { PendingPlacements } from '../../src/campaign/pending-placements';
import { AsMeant } from './as-meant';
import { GoldenWalk } from './golden-walk';

// The golden walk's faces, person by person (OR-8742): played held back or installed whole (--whole).
export class WalkedFaces {
  // Each person's faces in the order the walk showed them (one, where nothing changed it), by the portraits drawn
  // beside their id in what the runner told and the question the session asked.
  static async of(whole: boolean): Promise<{ faces: Record<string, string[]>; waits: string[] }> {
    const o = PlayTool.parse([...GoldenWalk.args(), ...whole ? ['--whole'] : []]);
    const { journey } = await PlayTool.start({ ...o, earned: false });
    Earned.grant(journey.session.campaign);
    const r = new Runner(journey.session), faces: Record<string, string[]> = {};
    this.note(r.said(), faces);
    this.note(journey.session.told?.question, faces);
    for (const line of GoldenWalk.lines()) {
      this.note(await AsMeant.ask(r, line), faces);
      this.note(journey.session.told?.question, faces);
      r.idle();
    }
    return { faces, waits: PendingPlacements.waits(journey.session.campaign).map(w => w.id) };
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
