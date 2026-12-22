import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// A command's result is final before it is kept, and kept once (OR-10373). Every entry appended to the campaign's
// record is frozen as it is appended: a phase that writes it afterwards (CommandResult.heard, tell and named; the
// coordinator's telling) throws. Today the first such write is CommandResult.tell, from the coordinator, on the second
// command: the pin fails until the telling is derived before the append.
// A barrow-king's hall: lighting a torch, then going up to him, whom the company is warned of.
const howe = `Place flutes "the fluted hall" is room at 0, 0 underground.
  Place throne "the high chamber" is room at 1, 0 underground.
  Passage high "the steps up" is steps between flutes and throne.
  Company party "You" of 1 at flutes.
  Person king "the barrow-king" at throne {
    Role "the last king of the Barrow-Kin". Species revenant. Level 1. Temperament territorial. Lair throne.
    Warns "The king on the seat lifts his skull from his chest.".
  }
  Goal false.`;
const party = [{ name: 'Ama', raceId: 'human', classId: 'warrior' }];
class Frozen {
  static deep(o: unknown): void {
    if (!o || typeof o !== 'object' || Object.isFrozen(o)) { return; }
    Object.freeze(o);
    for (const v of Object.values(o)) { this.deep(v); }
  }
  // The record's own push, wrapped so that what is appended is frozen whole.
  static record(log: object[]): void {
    const push = Array.prototype.push;
    Object.defineProperty(log, 'push', { value: (...xs: object[]) => { xs.forEach(x => this.deep(x)); return push.apply(log, xs); } });
  }
}
describe('the record, frozen as it is appended', () => {
  it('keeps an entry for every command', async () => {
    const t = await Tiny.start(howe, { horizon: ['inhabitants', 'belongings'], party });
    const before = t.campaign.history.length;
    await t.perform('light_item(t__party_1__torch)');
    await t.perform('go(t__high,t__throne)');
    expect(t.campaign.history.length).toBe(before + 2);
  });
  it.failing('is never written once appended', async () => {
    const t = await Tiny.start(howe, { horizon: ['inhabitants', 'belongings'], party });
    Frozen.record((t.campaign as unknown as { record: { entries: object[] } }).record.entries);
    await t.perform('light_item(t__party_1__torch)');
    await t.perform('go(t__high,t__throne)');
  });
});
