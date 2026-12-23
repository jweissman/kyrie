import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';

// The Short-Handed Passage (OR-2151): a kit of the library, staged at a quay by its own Kyr with the master and the
// landing bound to its own; she sails at her hour whoever is aboard, a hand meets the trouble on the way and is paid at
// the far end; its tables swap the vessel, the trouble and the pay by the country, drawn by the staging's identity.
describe('the Short-Handed Passage, staged', () => {
  const quay = (given = '') => `Module t "A dry harbour" {
  Place quay "the old quay" is room at 0, 0 outdoors.
  Place pan "the far landing" is room at 1, 0 outdoors.
  Company party "You" of 1 at quay.
  Person pomfret "Tamar Pomfret" at quay { Role "a sand-ship's master". }
  Stage crossing "the crossing to the far landing" of short-handed at quay {
    master bound to pomfret.
    landing bound to pan.
${given}  }
}`;
  const start = (given = '', seed = 'tiny') => Tiny.start(quay(given), { horizon: ['conflict', 'probing'], seed });
  const name = (t: Tiny, id: string) => t.campaign.module.entities.find(e => e.id === `tcrossing__${id}`)?.name;
  const ended = (t: Tiny) => t.world.related('reached').map(r => r.args[0]);
  const until = async (t: Tiny, done: () => boolean) => {
    for (let n = 0; n < 24 && !done() && !ended(t).length && t.campaign.running; n++) { await t.play('Wait an hour'); }
  };

  it('a hand aboard at the hour meets the trouble, and is paid at the far end', async () => {
    const t = await start(), vessel = name(t, 'boat')!;
    await t.play('Ask Tamar Pomfret where', 'Sign on with Tamar Pomfret');
    await t.play(`To ${name(t, 'deck')!}`);
    await until(t, () => t.journey.holds('tcrossing__troubled', 'tcrossing__boat'));
    expect(t.journey.holds('tcrossing__shipped', 'tcrossing__boat')).toBe(true);
    await t.play(`Work ${vessel} through`);
    const gold = t.journey.measure('quantity', 'party', 'gold');
    await until(t, () => ended(t).length > 0);
    expect(ended(t)).toEqual(['tcrossing__paid_off']);
    expect(t.journey.measure('quantity', 'party', 'gold')).toBe(gold + t.journey.measure('tcrossing__pay', 'tcrossing__boat'));
  }, 10000);

  it('she does not wait, and a trouble not met costs her cargo', async () => {
    const left = await start();
    await until(left, () => false);
    expect(ended(left)).toEqual(['tcrossing__left_behind']);
    const hard = await start();
    await hard.play(`To ${name(hard, 'deck')!}`);
    await until(hard, () => false);
    expect(ended(hard)).toEqual(['tcrossing__hard_passage']);
  }, 10000);

  it('draws the vessel, the trouble and the pay by the country, the same for the same staging', async () => {
    const fen = await start(), again = await start(), sand = await start('    Given terrain "desert".\n');
    for (const id of ['boat', 'deck', 'trouble']) { expect(name(again, id)).toBe(name(fen, id)!); }
    expect(['the sand-ship Contrary Mary', 'the sand-ship Prosper']).toContain(name(sand, 'boat')!);
    expect(name(sand, 'deck')).toBe('the deck');
  }, 10000);
});
