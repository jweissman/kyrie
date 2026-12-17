import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ScreenModel } from '../../src/ui/screen-model';
import { Travel } from '../../src/session/travel';
import { Played } from '../support/played';

// Going about a town is not going back to its square every time (the owner's interim report: the same few places
// walked between, over and over): from a shop, the town's other places are offered, each walked to by the town's own
// ways, and the walk comes there. A town of a shop, a green and an inn (OR-7494: kite had drawn a whole country
// for it).
const town = `
  Place hythe "Hythe" is settlement.
  Place shop "the shop" is room within hythe at 0, 0 indoors.
  Place green "the green" is room within hythe at 1, 0 outdoors.
  Place taproom "the taproom of the Bell" is room within hythe at 2, 0 indoors.
  Passage shopdoor "the shop door" is door between shop and green.
  Passage inndoor "the inn door" is door between green and taproom.
  Company party "You" of 1 at shop.`;
describe('going about a town', () => {
  it('offers its other places from anywhere in it, and walks there', async () => {
    const t = await Tiny.start(town, { horizon: [] }), c = t.campaign;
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
});
