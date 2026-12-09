import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// A proud band's price is offered only where one was named (OR-1480): an unset tribute had read as nothing, and
// "Pay … the price named" took no coin and said it was paid. Where the price is set, the coin paid is that price.
const wharf = (tribute: string) => `Module t "The toll" {
  Place wharf "the wharf" is settlement.
  Place shed "the net shed" is room within wharf at 0, 0.
  Company party "You" of 1 at shed.
  Person sons "Skell's sons" at shed { Role "three brothers at dice". Ancestry human. Numbers 3.
    Temperament proud. Warns "Abel looks up from the dice, and the other two stand.". }
  ${tribute}
  Initially Set quantity(party, gold) to 10.
  Goal false.
}`;
const start = (tribute: string) => Tiny.start(wharf(tribute),
  { horizon: ['inhabitants'], seed: 'journey', party: [{ name: 'Pip', raceId: 'human', classId: 'thief' }] });

describe('a price named', () => {
  it('is not offered where none was set', async () => {
    const j = (await start('')).journey;
    await j.play('Wait a while');
    expect(j.campaign.world.test({ kind: 'call', name: 'warned', args: ['t__sons', 'party'] })).toBe(true);
    expect(j.offers("Pay Skell's sons the price named")).toBe(false);
  }, 10000);
  it('takes the price set, and no other sum', async () => {
    const j = (await start('Initially Set tribute(sons) to 5.')).journey;
    await j.play('Wait a while');
    expect(j.offers("Pay Skell's sons the price named")).toBe(true);
    expect(await j.play('Pay')).toContain("You pay Skell's sons, and are let be.");
    expect(j.measure('quantity', 'party', 'gold')).toBe(5);
  }, 10000);
});
