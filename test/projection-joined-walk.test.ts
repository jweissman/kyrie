import { afterEach, describe, expect, it, spyOn } from 'bun:test';
import { PlayTool } from '../src/cli/play-tool';
import { Runner } from '../src/cli/runner';
import { Projection } from '../src/campaign/projection';
import { Redeclared } from '../src/campaign/redeclared';
import { AsMeant } from './support/as-meant';
import { GoldenWalk } from './support/golden-walk';

// A module joined projects again only whose projection reads what it declares (Redeclared; OR-5060, OR-4970), held
// to the old way: the warrior's golden walk played with everyone projected again at every install (Projection.afresh)
// and as the game plays it. Every step's digest the transcript keeps is the same, and so is the checkpoint at the end,
// byte for byte: the world's facts and their order, the creatures and the log. test/projection-joined holds each
// install to the whole as it happens.
async function walked(afresh: boolean) {
  Projection.afresh = afresh;
  const { journey } = await PlayTool.start(PlayTool.parse(GoldenWalk.args()));
  const r = new Runner(journey.session), lines: string[] = [];
  for (const line of GoldenWalk.lines()) { lines.push(JSON.stringify(await AsMeant.ask(r, line))); }
  const checkpoint = journey.session.checkpoint();
  return { lines, digests: checkpoint.transcript.steps.map(s => s.digest), checkpoint: JSON.stringify(checkpoint),
    installed: journey.session.campaign.installed.length };
}
describe('a module joined, projected for what it declares, over the golden walk', () => {
  afterEach(() => { Projection.afresh = false; });
  it('keeps the digests and the checkpoint of everyone projected again at every install', async () => {
    const whole = await walked(true), joined = spyOn(Redeclared, 'between'), kept = await walked(false);
    // The modules joined after the first projection (the company's at Play among them), each narrowed.
    expect(joined.mock.calls.length).toBeGreaterThan(0);
    joined.mockRestore();
    expect(kept.installed).toBeGreaterThan(30);
    for (const [i, d] of kept.digests.entries()) { expect({ i, d }).toEqual({ i, d: whole.digests[i] }); }
    expect(kept.digests.length).toBe(whole.digests.length);
    for (const [i, line] of kept.lines.entries()) { expect({ i, line }).toEqual({ i, line: whole.lines[i]! }); }
    expect(kept.checkpoint === whole.checkpoint).toBe(true);
  }, 300000);
});
