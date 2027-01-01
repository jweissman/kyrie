import { describe, expect, it, spyOn } from 'bun:test';
import type { PlaySession } from '../../src/session/play-session';
import { QuantityDescents, type Delver } from '../../scripts/quantity/descending';
import { QuantityPlaces } from '../../scripts/quantity/places';
import { QuantityWay } from '../../scripts/quantity/way';
import { Tiny } from '../support/tiny';

// The world gate's five outings press what a player presses (QuantityWay): known ground is one walk of the page's
// (OR-13449), and the outings had gone over the crypt a room at a time on every trip, down and up.
const country = `
  Place town "Lakeland" is settlement.
  Place green "the green" is room within town outdoors.
  Place church "the church" is room within town indoors.
  Place crypt "the crypt" is room within town underground 1 down.
  Place vault "the vault" is room within town underground 1 down.
  Place stair "the stair" is room within town underground 1 down.
  Relation secured(place).
  Passage lych "the church door" is doorway between green and church.
  Passage steps "the steps" is stair between church and crypt.
  Passage arch "the arch" is path between crypt and vault.
  Passage hole "the hole" is path between vault and stair.
  Company party "You" of 1 at green.
  Goal false.`;
describe('the outings\' way over ground they know', () => {
  it('is the page\'s own walks, and a step only where it has none', async () => {
    const t = await Tiny.start(country, { horizon: ['inhabitants', 'probing', 'belongings'] }), pressed: string[] = [];
    const d: Delver = { ids: () => [], here: () => t.where()!, standing: () => true, depth: () => 0,
      act: async (_: PlaySession, id?: string) => { pressed.push(id!); await t.perform(id!); return true; } };
    const walk = async (to: string) => {
      pressed.length = 0;
      await QuantityWay.walk(t.session, to, d);
      return [...pressed];
    };
    // Never been there: a step at a time.
    expect(await walk('t__stair')).toEqual(['go(t__lych,t__church)', 'go(t__steps,t__crypt)', 'go(t__arch,t__vault)',
      'go(t__hole,t__stair)']);
    expect([await walk('t__green'), t.where()]).toEqual([['travel:t__green'], 't__green']);
    const down = await walk('t__stair');
    expect([down.at(-1), down.length < 4, t.where()]).toEqual(['travel:t__stair', true, 't__stair']);
  }, 30000);
  // s6's haulage hall: the page's walk out went by one way, where a band stopped it, and the shortest way went back by
  // the other; each time it came to the hall the page's walk was taken again, 2,792 acts on the fourth trip and no end.
  it('takes the page\'s walk from a room once, and goes on from it way by way when it comes back', async () => {
    const t = await Tiny.start(country, { horizon: ['inhabitants', 'probing', 'belongings'] }), pressed: string[] = [];
    const d: Delver = { ids: () => [], here: () => t.where()!, standing: () => true, depth: () => 0,
      act: async (_: PlaySession, id?: string) => {
        pressed.push(id!);
        if (pressed.length > 20) { throw new Error(`round and round: ${pressed.slice(0, 6).join(', ')}`); }
        await t.perform(id!); return true;
      } };
    for (const way of ['go(t__lych,t__church)', 'go(t__steps,t__crypt)']) { await t.perform(way); }
    const out = spyOn(QuantityDescents, 'out').mockImplementation(() => t.where() === 't__crypt' ? 'travel:t__green'
      : undefined);
    try { await QuantityWay.walk(t.session, 't__vault', d); } finally { out.mockRestore(); }
    expect([pressed.filter(x => x === 'travel:t__green').length, t.where()]).toEqual([1, 't__vault']);
  }, 30000);
  it('counts the crypt under the church as below, and the church above', async () => {
    const t = await Tiny.start(country, { horizon: [] }), side = (at: string) => QuantityPlaces.side(t.campaign, at);
    expect([side('t__green'), side('t__church')]).toEqual(['above', 'above']);
    expect([side('t__crypt'), side('t__stair')]).toEqual(['below', 'below']);
  });
});
