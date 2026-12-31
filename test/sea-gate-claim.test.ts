import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../src/cli/play-tool';
import { Runner, type Said } from '../src/cli/runner';
import { ModuleWriter } from 'kyr-lang';

// The last sea-gate's claim made by someone with a stake in it (ST-03; mission-22/story-sheets.md): cold play 5 wound
// the gate shut at its 24th line, and the sawn pin's question had nobody to answer it. Played on from there: Ifan's
// boat comes up the cut against the shut gate, and the company decides what the gate is for (test/weir-life).
const said = (x: Said | { error: string }): Said => { if ('error' in x) { throw new Error(x.error); } return x; };
const offered = (s: Said) => [...s.offer.primary, ...s.offer.rest].flatMap(o => [o, ...o.opens ?? []]);
describe('the last sea-gate, shut', () => {
  // ST-04: how Bran was got out reaches the gate. With Mardle shown up the smugglers have lost the man they paid, and
  // are at the gatehouse a day sooner (the second morning, not the third).
  it('hears of the gatehouse prowled a day sooner once Mardle is shown up', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 'iscoed', '--as', 'human/warrior/Wenna']));
    const r = new Runner(journey.session), c = journey.session.campaign;
    c.commitWorld(c.world.apply([{ kind: 'assert', call: ModuleWriter.call('knows', 'party', 'drove__mardle_shown') }]));
    const told: string[] = [];
    for (let i = 0; i < 30 && !c.world.test(ModuleWriter.call('gate__prowled', 'party')); i++) {
      const wait = offered(r.said()).find(o => /^Wait an hour/.test(o.label))!;
      told.push(...said(await r.ask(JSON.stringify({ act: wait.id }))).scene.lines);
    }
    expect(told.join(' ')).toContain('a pry-bar has been left by the windlass');
  }, 240000);
});
