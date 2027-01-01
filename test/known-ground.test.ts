import { describe, expect, it } from 'bun:test';
import { MenuTree } from '../src/frame/menu-tree';
import { Tiny } from './support/tiny';

// Ground the company knows is walked whole by the gold (AimStride, SiteWalks.under, OR-13449). A church's crypt, the
// bone-house, the vault and the stair of its deep are rooms of no site, and had no walks: the way home from the first
// ruin went by one walk as far as the vault and then a press to a room, and down again the same, every time. Of 477
// moves that sixteen led lives made back over their own ground, 345 were rooms gone straight through.
const country = `
  Place town "Lakeland" is settlement.
  Place inn "the inn" is room within town indoors.
  Place green "the green" is room within town outdoors.
  Place church "the church" is room within town indoors.
  Place crypt "the crypt" is room within town underground.
  Place stair "the stair" is room within town underground.
  Place works "the old workings" is site within town.
  Place mouth "the mouth" is room within works underground.
  Place adit "the adit" is room within works underground.
  Place drain "the drain" is room within works underground.
  Place sump "the sump" is room within works underground.
  Passage door "the inn door" is doorway between inn and green.
  Passage lych "the church door" is doorway between green and church.
  Passage steps "the steps" is stair between church and crypt.
  Passage hole "the hole" is path between crypt and stair.
  Passage wayin "the way in" is path between stair and mouth.
  Passage drift "the drift" is path between mouth and adit.
  Passage winze "the winze" is path between adit and drain.
  Passage gut "the gut" is path between drain and sump.
  Relation told(group).
  Action tell(actor: group, site: place) "Tell the host" {
    Requires able(actor) and at(actor, site) and at(actor, inn).
    Time 1 minute.
    On success { Assert told(actor). }
    Result "Told.".
  }
  Objective down when not been(party, sump) toward sump "Go down to {sump}, in the old workings.".
  Objective home when not told(party) toward inn "Tell the host at {inn}.".
  Company party "You" of 1 at green.
  Goal been(party, sump) and told(party).`;
const rooms = ['lych,t__church', 'steps,t__crypt', 'hole,t__stair', 'wayin,t__mouth', 'drift,t__adit',
  'winze,t__drain'];
// The gold's presses from here until it leads to none, each by what it says and where it comes to.
const walked = async (t: Tiny, aim: string, to: string) => {
  const out: [string, string][] = [];
  t.follow(aim);
  while (t.where() !== to && out.length < 9) {
    const [gold] = t.gold;
    if (!gold?.command) { break; }
    await t.perform(gold.command);
    out.push([gold.label, t.where()!]);
  }
  return out;
};
describe('ground the company knows', () => {
  // And no more rows of the page for it, which has none of the walks that the gold does not go by.
  it('is gone over in one walk home from the bottom of a ruin under the church, and in one down again', async () => {
    const t = await Tiny.start(country, { horizon: ['inhabitants', 'probing', 'belongings'] });
    for (const s of rooms) { await t.perform(`go(t__${s})`); }
    t.follow('home');
    const framed = MenuTree.framed({ entries: [], screen: t.screen, leaf: t.leaf } as never);
    const page = (n: number) => MenuTree.question(framed, { kind: 'place', page: n }).place!;
    const pages = Array.from({ length: page(0).page.of }, (_, n) => page(n).rows.map(r => r.label));
    expect((t.screen.around ?? []).filter(d => d.round).map(d => d.name))
      .toEqual(['the mouth', 'the stair', 'the crypt', 'the inn', 'the church']);
    expect(pages[0]).toEqual(['Out to the inn', 'To the sump', 'Search here', 'Back to the adit']);
    expect(pages.flat().filter(r => /mouth|stair|crypt/.test(r))).toEqual([]);
    expect(await walked(t, 'home', 't__inn')).toEqual([['Out to the inn', 't__inn']]);
    // Down by the door of the ruin, through what it has been in of it, and into the first room it has not (Onward).
    expect(await walked(t, 'down', 't__sump')).toEqual([['Down to the sump', 't__sump']]);
  }, 30000);
  // The aim's own way is one row whatever ground it goes over, streets never seen and a house at its end too, and a
  // place passed is told in a line (Onward, OR-14182): eight led lives had made 265 presses of a walk's two or more.
  const street = (more = '') => `
  Place town "Lakeland" is settlement.
  Entity town_q_low: quarter "the low town".
  Place town_shop "the shop" is room within town indoors.
  Place town_green "the green" is room within town outdoors.
  Place town_lane "the lane" is room within town outdoors.
  Place town_inn "the inn" is room within town indoors.
  Passage door "the shop door" is doorway between town_shop and town_green.
  Passage out "the lane's end" is path between town_green and town_lane.
  Passage inndoor "the inn door" is doorway between town_lane and town_inn.
  Initially Assert heartOf(town_q_low, town_lane).
  Observe lane_scene at town_lane when true "Ruts run full of rain between the walls. A dog watches them.".
  Objective home when not been(party, town_inn) toward town_inn "Go to {town_inn}.".
  ${more}
  Company party "You" of 1 at town_green.
  Goal been(party, town_inn).`;
  const from = async (more?: string) => {
    const t = await Tiny.start(street(more), { horizon: ['inhabitants', 'probing', 'belongings'] });
    await t.perform('go(t__door,t__town_shop)');
    t.follow('home');
    return t;
  };
  it('is gone over in one press by the aim, out of a house and by streets never seen', async () => {
    const t = await from();
    expect(await walked(t, 'home', 't__town_inn')).toEqual([['To the inn', 't__town_inn']]);
    expect((t.leaf.exchange?.lines ?? []).map(l => l.text))
      .toContain('You pass the lane. Ruts run full of rain between the walls.');
  }, 30000);
  it('stops such a walk where somebody never met stands, and says so first', async () => {
    const t = await from('Person tam "Tam Godsell" at town_lane { Ancestry human. Peaceable. Pronouns he. }');
    await t.perform(t.gold[0]!.command!);
    expect(t.where()).toBe('t__town_lane');
    expect(t.session.journeyed?.stopped).toBe('Tam Godsell is here');
  }, 30000);
});
