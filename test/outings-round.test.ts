import { describe, expect, it, spyOn } from 'bun:test';
import type { PlaySession } from '../src/session/play-session';
import { QuantityDescents, type Delver } from '../scripts/quantity/descending';
import { QuantityWay } from '../scripts/quantity/way';
import { Tiny } from './support/tiny';

// The world gate's player on ground with two ways out (QuantityWay). It pins the gate's own going and nothing of the
// game's, so it stands outside the small specs, whose whole is held (small.whole).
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
describe('the outings\' way where the page goes home by another', () => {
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
});
