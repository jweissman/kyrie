import { afterAll, describe, expect, it } from 'bun:test';
import { PlayTool } from '../src/cli/play-tool';
import { Runner } from '../src/cli/runner';
import { HostTransitions } from '../src/campaign/host-transitions';
import { AsMeant } from './support/as-meant';
import { GoldenWalk } from './support/golden-walk';

// The host runs transitions, over the golden walk (the language lane's brief, lang4-1201 item 2: "every golden-walk
// turn's offered acts and their results equal the Operator path's"): the warrior's walk replayed with the Operator's
// path run beside the transition's at every offer and commit of the family the IR runs (HostTransitions.oracle), which
// throws where they differ. test/small/host-transitions proves the same on a tiny world.
describe('the host running change_thing through the transition IR, over the golden walk', () => {
  afterAll(() => { HostTransitions.oracle = false; });
  it('offers and commits on every turn as the Operator path did', async () => {
    HostTransitions.oracle = true;
    const { journey } = await PlayTool.start(PlayTool.parse(GoldenWalk.args()));
    const r = new Runner(journey.session);
    r.said();
    const refused: string[] = [];
    for (const line of GoldenWalk.lines()) {
      const said = await AsMeant.ask(r, line);
      if ('error' in said) { refused.push(`${line}: ${said.error}`); }
    }
    expect(refused).toEqual([]);
    // 87 offers and one commit compared, 1 December.
    expect(HostTransitions.checked.offered).toBeGreaterThan(50);
    expect(HostTransitions.checked.committed).toBeGreaterThan(0);
    // Talk (lang5-1201): topics asked and answers given, offered and committed through the IR.
    console.log(JSON.stringify(Object.fromEntries(HostTransitions.checkedBy)));
    expect(HostTransitions.checkedBy.get('talk')?.offered).toBeGreaterThan(50);
    expect(HostTransitions.checkedBy.get('talk')?.committed).toBeGreaterThan(0);
  }, 120000);
});
