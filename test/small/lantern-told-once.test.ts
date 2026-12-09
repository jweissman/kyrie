import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// Lighting a lantern is told once (OR-6186, split from NP-05: three near-identical lines of it, unverified since 11
// November): the act's one line, and the flask it spent, said once beside it.
const cellar = `
  Place shop "the shop" is room at 0, 0.
  Place cellar "the cellar" is room at 1, 0 underground.
  Passage stair "the stair" is passage between shop and cellar.
  Initially Assert unlit(cellar).
  Person mabel "Mabel" at shop { Role "a chandler". Ancestry human. Peaceable. Pronouns she.
    Sells lantern for 7 coin from 2. Sells lamp_oil for 1 coin from 6. }
  Company party "You" of 1 at shop.
  Goal false.`;

describe('a lantern lit', () => {
  it('is told in one line, the oil it spent beside it', async () => {
    const t = await Tiny.start(cellar, { horizon: ['belongings', 'services'] });
    t.journey.coin(20); t.look();
    await t.play('Buy › A flask of lamp oil', 'Buy › A lantern');
    await t.perform('go(t__stair,t__cellar)');
    await t.perform(t.journey.choices().find(c => /^Fill a lantern\b/.test(c.label))!.command);
    const lines = (t.leaf.exchange?.lines ?? []).map(l => l.text);
    expect(lines).toEqual(['You fill a lantern and light it.', 'You no longer carry a flask of lamp oil.']);
    expect([...t.leaf.situation, ...t.leaf.changed].filter(l => /lantern|light/i.test(JSON.stringify(l)))).toEqual([]);
  });
});
