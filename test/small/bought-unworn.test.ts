import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// What can be worn is not put on by being bought, and the sale says so (OR-13639): two hundred and one coin had gone on
// a pair of boots, found in the pack ten presses later (impatient-presser-v3-13, P52 to P64).
const shop = `
  Place shop "the shop" is room.
  Person mabel "Mabel" at shop { Role "a chandler". Ancestry human. Peaceable. Pronouns she.
    Sells dagger for 2 coin from 2. Sells torch for 1 coin from 6. }
  Company party "You" of 1 at shop.
  Goal false.`;

describe('a thing bought', () => {
  it('that can be worn or held is said to go into the pack, and one that cannot is not', async () => {
    const t = await Tiny.start(shop, { horizon: ['belongings', 'services'] });
    t.journey.coin(20); t.look();
    await t.play('Buy › A dagger');
    expect(t.journey.latest).toContain('It goes into the pack, not yet worn or in hand.');
    await t.play('Buy › A torch');
    expect(t.journey.latest).not.toContain('goes into the pack');
  });
});
