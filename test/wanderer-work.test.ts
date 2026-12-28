import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../src/cli/play-tool';
import { Runner, type Said } from '../src/cli/runner';
import { Narrator } from '../src/presentation/narrator';
import { ScreenModel } from '../src/ui/screen-model';
import { TalkWay } from './support/talk-way';

// Come over the hills to no trouble in particular (thorn's Misthythe), the first aim is whoever keeps the inn, where
// work is heard of; and asked, they tell of it. The aim had been seen through on the threshold (OR-310), at first with
// nothing said of any work (round 9's diagnosis of the owner's OR-60): it stands until its keeper is spoken with, who
// is led to in gold, and who sends the company to the notice on the well-post, its aim till it is read: a lead then in
// the Notes, whoever gives its first job the aim (OR-12910), and each job one only when its giver is asked (HP-01).
describe('the wanderer come to the inn', () => {
  it('is told where the work is, and led to the notice, which says the jobs', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 'thorn', '--origin', 'wanderer',
      '--as', 'human/warrior/Wenna']));
    const r = new Runner(journey.session);
    let s = r.said() as Said;
    expect(s.aims?.map(a => a.text))
      .toEqual([expect.stringMatching(/^Ask at the taproom of the Laughing Flame after work/)]);
    for (const label of [/^To the landing at/, /^Into the Laughing Flame/]) {
      const o = [...s.offer.primary, ...s.offer.rest].find(TalkWay.called(label))!;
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
    // Sent to the notice, the company has it to read, and that is the aim (OR-12904): taken as read for being told of,
    // it had stood on no page, and no page said what the jobs were.
    expect(s.aims?.map(a => a.text)).toEqual([expect.stringMatching(/^Read the notice on the well-post/)]);
    const notes = () => ScreenModel.build(journey.session.campaign).knowledge.map(k => k.text).join(' ');
    expect(notes()).not.toMatch(/A notice on the post by the well/);
    const led = [];
    for (let i = 0; i < 4 && s.aims?.some(a => /^Read the notice/.test(a.text)); i++) {
      const next = Narrator.leaf(c, ScreenModel.build(c)).glance!.acts.find(a => a.continues)!;
      led.push(next.label);
      s = await r.ask(JSON.stringify({ act: next.command ?? next.choice })) as Said;
    }
    expect(led.at(-1)).toBe('Read the notice on the well-post');
    // Read, it says each job, what it pays and whom to ask; each an aim only when that one is asked (HP-01).
    expect(s.scene.lines.join(' ')).toMatch(/A notice on the post by the well.* coin.* Ask [^.']+ at /);
    expect((s.aims ?? []).filter(a => /_u_\w+_job/.test(a.id))).toEqual([]);
    // And whom to ask is the aim now, by what it is about and where they are; taken up, the gold goes there.
    expect(s.aims?.map(a => a.text)).toEqual([expect.stringMatching(/^Ask \S+ about .+, at .+: it is on the notice/)]);
    s = await r.ask(JSON.stringify({ act: `follow:${s.aims![0]!.id}` })) as Said;
    expect(Narrator.leaf(c, ScreenModel.build(c)).glance!.acts.filter(a => a.continues).length).toBe(1);
    expect(notes()).toMatch(/A notice on the post by the well.* Ask [^.']+ at /);
  }, 120000);
});
