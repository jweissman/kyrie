import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../src/cli/play-tool';
import { ScreenModel } from '../src/ui/screen-model';
import { Narrator } from '../src/presentation/narrator';
import { Prologue } from '../src/presentation/prologue';
import { Pursuit } from '../src/session/pursuit';
import { Typography } from '../src/presentation/typography';

// The reference game's opening come over the hills, on s0 (the lead's headless play of 27 November): what the opening
// tells the first place says again in no line of its own (OR-1687: the cart in the ditch had been told by the opening,
// then again as the place's life, then "You see the cart."); where work is heard of is said as the aim says it, and why
// it is not an inn (OR-1688); the first aim, followed from the road, leads in gold the way to the house it names
// (OR-1689: it had said nothing here bore on it), which is the church (DR-510: the work is the crypt under it). A whole
// drawn life, about ten seconds: CI's lane (test/lanes.json).
describe('the reference opening, over the hills', () => {
  it('tells nothing twice, says where work is heard of as the aim does, and leads there in gold', async () => {
    const { journey: j } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Wenna',
      '--opening', 'none']));
    const c = j.session.campaign, screen = ScreenModel.build(c);
    const opening = Prologue.of(c, screen, Prologue.title(c, screen))!;
    const glance = Narrator.leaf(c, screen, undefined, opening.opening).glance!;
    const told = [...opening.told.beats, opening.told.meeting?.text ?? ''].map(t => Typography.plain(t));
    const placed = [glance.sight?.text, glance.life?.text, glance.contents?.text].filter((t): t is string => !!t);
    expect(placed.filter(t => told.includes(Typography.plain(t)))).toEqual([]);
    expect(glance.contents).toBeUndefined();
    // Why the church: the village has no inn; the opening names the place the aim names.
    const church = c.module.entities.find(e => e.id === 'region__s1_shrine')!.name;
    expect(opening.told.beats[0]!.replace(/’/g, "'")).toContain(`It has no inn. Ask at ${church}: `);
    expect(screen.objectives[0]).toContain(`Ask at ${church} after the work`);
    // Followed from the road, the gold is the way there.
    Pursuit.follow(c, 'origin__work');
    const gold = Narrator.leaf(c, ScreenModel.build(c)).glance!.acts.filter(a => a.aspects.includes('undertaking'));
    expect(gold.map(a => a.command)).toEqual(['travel:region__s1_shrine']);
    // On the green its keeper calls the company over and says what the work is: there is nothing left to ask after, and
    // the work itself is the aim (OR-13290).
    j.put('party', 'region__s1_green');
    await j.play('Wait a while');
    const held = ScreenModel.build(c).objectives, town = c.module.entities.find(e => e.id === 'region__s1')!.name;
    expect(held.some(o => o.includes('after the work'))).toBe(false);
    expect(held).toContain(`Clear the crypt under the church of ${town}.`);
  }, 60000);
});
