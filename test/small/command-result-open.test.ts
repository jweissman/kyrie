import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { PendingPlacements } from '../../src/campaign/pending-placements';
import type { Happening } from '../../src/campaign/campaign-tick';
import { Played } from '../support/played';

// What comes of a command after the world's act is kept with it by its result's hand while the command is open
// (OR-8739): what a placement taken up after it said, heard into the record and told with the act; what the company
// was told of it. Closed, the result is gone, and nothing heard after writes into a record already kept (it had
// written into the record's last entry, whichever command's it was).
const world = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Company party "You" of 1 at yard.
  Action drive(actor: group) "Drive the beasts on" { Requires at(actor, yard). Time 1.
    On success { Set quantity(actor, gold) to 1. } Result "The beasts go in at a run.". }
  Goal false.`;
const bell = { id: 'bell', kind: 'event', text: 'A bell rings on the green.' } as unknown as Happening;
describe('a command\'s result, open until the command closes', () => {
  it('keeps what was heard after the act with it, and nothing once closed', async () => {
    const t = await Tiny.start(world, { horizon: [] }), open: boolean[] = [];
    t.session.extend({ expand: c => {
      open.push(!!c.result); PendingPlacements.heard(c, [bell]); return Promise.resolve([]);
    } });
    const event = await Played.perform(t.session, t.campaign.offered().find(o => o.id.includes('drive'))!.id);
    expect(open).toEqual([true]);
    expect(t.campaign.result).toBeUndefined();
    expect(event.perceptions?.map(p => p.text)).toContain(bell.text);
    expect(t.campaign.history.at(-1)!.perceptions?.map(p => p.text)).toContain(bell.text);
    const kept = JSON.stringify(t.campaign.history);
    PendingPlacements.heard(t.campaign, [{ ...bell, id: 'later', text: 'A dog barks.' } as Happening]);
    expect(JSON.stringify(t.campaign.history)).toBe(kept);
  });
});
