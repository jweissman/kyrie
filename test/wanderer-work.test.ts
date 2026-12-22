import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../src/cli/play-tool';
import { Runner, type Said } from '../src/cli/runner';
import { Narrator } from '../src/presentation/narrator';
import { ScreenModel } from '../src/ui/screen-model';

// Come over the hills to no trouble in particular (thorn's Misthythe), the first aim is whoever keeps the inn, where
// work is heard of; and asked, they tell of it. The aim had been seen through on the threshold (OR-310), at first with
// nothing said of any work (round 9's diagnosis of the owner's OR-60): it stands until its keeper is spoken with, who
// is led to in gold, and who sends the company to the notice on the well-post; and the company knows what is on it: a
// lead in the Notes, each job an aim only when its giver is asked (HP-01).
describe('the wanderer come to the inn', () => {
  it('is told where the work is, and knows the notice\'s jobs as leads', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 'thorn', '--origin', 'wanderer',
      '--as', 'human/warrior/Wenna']));
    const r = new Runner(journey.session);
    let s = r.said() as Said;
    expect(s.aims?.map(a => a.text))
      .toEqual([expect.stringMatching(/^Ask at the taproom of the Laughing Flame after work/)]);
    for (const label of [/^To the landing at/, /^Into the Laughing Flame/]) {
      const o = [...s.offer.primary, ...s.offer.rest].find(x => label.test(x.label))!;
      s = await r.ask(JSON.stringify({ act: o.id })) as Said;
    }
    // Come in at the door, the aim stands, and nothing is told unasked; its keeper spoken with, it is seen through.
    const told = (x: Said) => x.scene.lines.some(l => /‘Work\?’ says/.test(l));
    expect([told(s), s.aims?.some(a => /after work/.test(a.text))]).toEqual([false, true]);
    s = await r.ask(JSON.stringify({ act: 'follow:origin__work' })) as Said;
    const c = journey.session.campaign, keeper = 'talk_to(region__s1_innkeeper)';
    const gold = Narrator.leaf(c, ScreenModel.build(c)).glance!.acts.filter(a => a.continues);
    expect(gold.map(a => a.command)).toEqual([keeper]);
    s = await r.ask(JSON.stringify({ act: keeper })) as Said;
    expect(s.aims?.some(a => /after work/.test(a.text)) ?? false).toBe(false);
    expect(s.scene.lines.some(l => /‘Work\?’ says .*The notice on the well-post has jobs on it/.test(l))).toBe(true);
    expect((s.aims ?? []).filter(a => /_u_\w+_job/.test(a.id))).toEqual([]);
    const notes = ScreenModel.build(journey.session.campaign).knowledge.map(k => k.text).join(' ');
    expect(notes).toMatch(/A notice on the post by the well.* Ask [^.']+ at /);
  }, 120000);
});
