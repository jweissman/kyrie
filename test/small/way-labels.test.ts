import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { PlayerView } from '../../src/presentation/player-view';
import { ChoiceList } from '../../src/presentation/choice-list';
import { ScreenModel } from '../../src/ui/screen-model';

// A way named for where it goes is not told twice: "Take the road to the Lull to the way into the Lull" had stood on
// every way out of the first town (round 12, B: T24-19). Where the way's own name says where it goes and the place it
// comes to is called by that name too, the way's name is enough. A town, and two roads out of it.
const town = `
  Place reave "Reave" is settlement.
  Place square "the square" is room within reave outdoors.
  Place lullway "the way into the Lull" is room outdoors.
  Place mill "Swale mill" is room outdoors.
  Passage lull_road "the road to the Lull" is road between square and lullway taking 1 hour.
  Passage mill_road "the mill road" is road between square and mill taking 1 hour.
  Company party "You" of 1 at square.
  Goal false.`;

describe('a way out, by its name', () => {
  it('is not told twice where its name says where it goes, and says where it goes where it does not', async () => {
    // As the terminal and every client name the act (the page's own short label is "To …").
    const t = await Tiny.start(town, { horizon: [] });
    const labels = PlayerView.choices(t.campaign).map(r => r.choice.name).filter(l => /road/.test(l));
    expect(labels).toContainEqual(expect.stringMatching(/the road to the Lull$/));
    expect(labels.join(' | ')).not.toMatch(/to the Lull to /);
    expect(labels).toContainEqual(expect.stringMatching(/the mill road to Swale mill/));
  });
  // A place with a way in that the company knows nothing of is told as one with a single way in: "by the door" had said
  // that there was another (OR-12160). Come on the other, each is told by its own name.
  it('does not tell of another way in that the company has not come on', async () => {
    const t = await Tiny.start(`
      Place reave "Reave" is settlement.
      Place square "the square" is room within reave outdoors.
      Place lane "the back lane" is room within reave outdoors.
      Place moor "the moor" is room outdoors.
      Place horn "the Horn" is building within reave.
      Place taproom "the taproom" is room within horn.
      Passage door "the door" is door between square and taproom.
      Passage hatch "the cellar hatch" is door between lane and taproom.
      Passage out "the moor road" is road between square and moor taking 1 hour.
      Passage back "the sheep track" is road between moor and lane taking 1 hour.
      Company party "You" of 1 at square.
      Goal false.`, { horizon: [] });
    const into = () => ChoiceList.ways(ScreenModel.build(t.campaign).exits).choices.map(c => c.label)
      .filter(l => /Into/.test(l));
    expect(into()).toEqual(['Into the Horn']);
    // A step written with the way's own name is that way still.
    await t.play('Into the Horn by the door', 'Out to the square');
    await t.play('To the moor', 'To the back lane');
    expect(into()).toEqual(['Into the Horn by the cellar hatch']);
  });
  // A way off a road, told by how far out of a town it leaves it, to fields named for the town too: the town once
  // ("Take the road, half an hour out of Rainhaven to open fields south of Rainhaven": M21's own play).
  it('names a town once where the way off a road and the stretch it comes to are both named for it', async () => {
    const t = await Tiny.start(`
      Place reave "Reave" is settlement.
      Place square "the square" is room within reave outdoors.
      Place fields "open fields south of Reave" is room outdoors.
      Place far "open fields south of Reave" is room outdoors.
      Passage off "the road, half an hour out of Reave" is road between square and fields taking 30 minutes.
      Passage off2 "the road, two hours out of Reave" is road between square and far taking 2 hours.
      Company party "You" of 1 at square.
      Goal false.`, { horizon: [] });
    const said = PlayerView.choices(t.campaign).map(r => r.choice.name).filter(l => /fields/.test(l));
    expect(said).toContain('Take the road, half an hour out, to open fields south of Reave');
    const page = ChoiceList.ways(ScreenModel.build(t.campaign).exits).choices.map(c => c.label);
    expect(page).toContain('To open fields south of Reave by the road, half an hour out');
  });
  // Inside a site each way says the room it goes to, and none the site's own name or the way's (NM-11: a door inside
  // Lunalac had been "Lunalac", another "toward Out to Lunalac"); and the site's plan has the same rooms.
  it('says the room it goes to inside a site, never the site or the way itself', async () => {
    const t = await Tiny.start(`
      Place hollow "the hollow" is region.
      Place mound "Lunalac" is site.
      Place gate "the gate-passage" is room within mound underground.
      Place pillared "the pillared hall" is room within mound underground.
      Place stair "the long stair" is room within mound underground.
      Passage cut "the cut in the bank" is path between hollow and gate.
      Passage arch "the broken arch" is passage between gate and pillared.
      Passage slab "the speaking door" is door between pillared and stair.
      Company party "You" of 1 at gate.
      Goal false.`, { horizon: [] });
    const ways = () => ChoiceList.ways(ScreenModel.build(t.campaign).exits).choices.map(c => c.label);
    expect(ways()).toEqual(['To the pillared hall', 'To the hollow']);
    await t.play('To the pillared hall');
    expect(ways()).toEqual(['To the gate-passage', 'To the long stair']);
    const { name, cells } = ScreenModel.build(t.campaign).plan!;
    expect([name, cells.map(c => c.name).sort()]).toEqual(['Lunalac',
      ['the gate-passage', 'the hollow', 'the long stair', 'the pillared hall']]);
  });
});
