import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ScreenModel } from '../../src/ui/screen-model';
import { MenuTree } from '../../src/frame/menu-tree';
import type { Frame } from '../../src/creation/protocol';
import { Travel } from '../../src/session/travel';
import { Played } from '../support/played';

// Going about a town is not going back to its square every time (the owner's interim report: the same few places
// walked between, over and over): from a shop, the town's other places are offered, each walked to by the town's own
// ways, and the walk comes there. A town of a shop, a green and an inn (OR-7494: kite had drawn a whole country
// for it), its yard behind it. A village is another matter (DR-510, OR-13284): where every house is a step from the one
// green, a house gives only its way out, and the green has the rest.
const town = `
  Place hythe "Hythe" is settlement.
  Place shop "the shop" is room within hythe indoors.
  Place green "the green" is room within hythe outdoors.
  Place taproom "the taproom of the Bell" is room within hythe indoors.
  Passage shopdoor "the shop door" is door between shop and green.
  Passage inndoor "the inn door" is door between green and taproom.
  Company party "You" of 1 at shop.`;
const yard = `
  Place yard "the yard of the Bell" is room within hythe outdoors.
  Passage yarddoor "the back door" is door between taproom and yard.`;
describe('going about a town', () => {
  it('offers its other places from anywhere in it, and walks there', async () => {
    const t = await Tiny.start(town.replace('  Company party', `${yard}  Company party`), { horizon: [] }), c = t.campaign;
    // The town walked once, its rooms known, and back in the shop.
    await t.play('the green', 'the taproom of the Bell', 'the green', 'the shop');
    expect(c.world.one('at', 'party')).toBe('t__shop');
    const around = ScreenModel.build(c).around ?? [];
    const taproom = around.find(d => /taproom/.test(d.name))!;
    expect(taproom.legs.map(l => l.to)).toHaveLength(2);
    // Nothing a step away is offered twice: the green, from the shop, is a way about the place.
    expect(around.some(d => ScreenModel.build(c).exits.some(e => e.destination.id === d.id))).toBe(false);
    const done = await Travel.go({ campaign: c, perform: (command: string) => Played.leg(t.session, command) },
      taproom.id);
    expect([done.arrived, c.world.one('at', 'party')]).toEqual([true, taproom.id]);
  });
  // What a house of a village has a row for: its way out, and the way an aim goes by (OR-13284).
  it('is out by the green in a village, no house of it naming the others again but where the aim goes', async () => {
    // Its ways by the page, but the way back it came by, which is the page's own last row.
    const rows = (t: Tiny) => {
      const frame = MenuTree.framed({ entries: [], screen: t.screen, leaf: t.leaf } as unknown as Frame);
      const page = (n: number) => MenuTree.question(frame, { kind: 'place', page: n }).place!;
      return Array.from({ length: page(0).page.of }, (_, n) => page(n).rows.map(r => r.id)).flat()
        .filter(id => /^(exit|travel):/.test(id)).sort();
    };
    const idle = await Tiny.start(town, { horizon: [] }), led = await Tiny.start(town.replace('  Company party', `
  Place far "the far fold" is room outdoors.
  Objective bed when not been(party, far) toward taproom "A bed is kept at {taproom}.".
  Company party`), { horizon: [] });
    for (const t of [idle, led.follow('bed')]) {
      await t.play('the green', 'the taproom of the Bell', 'the green');
      expect(rows(t)).toEqual(['exit:t__shop', 'exit:t__taproom']);
      await t.play('the shop');
    }
    expect([rows(idle), rows(led)]).toEqual([[], ['travel:t__taproom']]);
  });
});
