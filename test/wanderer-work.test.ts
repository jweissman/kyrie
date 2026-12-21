import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../src/cli/play-tool';
import { Runner, type Said } from '../src/cli/runner';
import { ScreenModel } from '../src/ui/screen-model';

// OR-60, HP-01. At Thorn's inn the question stays open until the keeper tells the company about the
// notice. Its jobs are leads. Each becomes an aim only when its giver is asked.
describe('the wanderer come to the inn', () => {
  it('is told where the work is, and knows the notice\'s jobs as leads', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 'thorn', '--origin', 'wanderer',
      '--as', 'human/warrior/Wenna']));
    const r = new Runner(journey.session);
    let s = r.said() as Said;
    expect(s.aims?.map(a => a.text))
      .toEqual([expect.stringMatching(/^Go to the taproom of the Laughing Flame and ask/)]);
    for (const label of [/^To the landing at/, /^Into the Laughing Flame/]) {
      const o = [...s.offer.primary, ...s.offer.rest].find(x => label.test(x.label))!;
      s = await r.ask(JSON.stringify({ act: o.id })) as Said;
    }
    const work = () => journey.screen().aims?.some(a => a.id === 'origin__work') ?? false;
    expect(work()).toBe(true);
    expect(journey.holds('knows', 'party', 'region__s1_u_notice')).toBe(false);
    await journey.play('Ask about work in');
    expect(journey.latest).toContain('well-post');
    expect(work()).toBe(false);
    expect(journey.holds('knows', 'party', 'region__s1_u_notice')).toBe(true);
    expect(journey.screen().aims?.filter(a => /_u_\w+_job/.test(a.id)) ?? []).toEqual([]);
    const notes = ScreenModel.build(journey.session.campaign).knowledge.map(k => k.text).join(' ');
    expect(notes).toMatch(/A notice on the post by the well.* Ask [^.']+ at /);
  }, 120000);
});
