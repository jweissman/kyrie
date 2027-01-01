import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// Whoever is about their own business is told so on the page that first shows them. Linger's innkeeper, out on the
// green for the Assembly with the inn behind her, was "Dorcas Trewin keeping the inn, but no way is open to them."
// (OR-12487).
const town = (folk: string) => `
  Place town "Linger" is settlement.
  Place street "the street" is room within town outdoors.
  Place green "the green" is room within town outdoors.
  Place inn "the inn" is room within town indoors.
  Passage walk "the walk" is path between street and green.
  Passage door "the inn door" is path between green and inn.
  Company party "You" of 1 at street.
  ${folk}
  Goal false.`;
const seen = async (folk: string) => {
  const t = await Tiny.start(town(folk), { horizon: ['inhabitants'], pages: true, unread: true });
  await t.perform('go(t__walk,t__green)');
  return JSON.stringify(t.leaf.glance);
};
describe('what somebody in view is about', () => {
  it('is not their trade when they are away from it with no way there', async () => {
    const told = await seen(`Person dorcas "Dorcas Trewin" at inn { Ancestry human. Peaceable. Profession innkeeper. }
      Topic roof with dorcas "Ask {dorcas} about the roof" when true { Says "'It leaks,' she says.". }
      Rule out when at(dorcas, inn) { Assert at(dorcas, green). }`);
    expect(told).toContain('Dorcas'); expect(told).not.toContain('keeping the inn');
  });
  it('is where they are set on going, and that they can find no way, when they were on a journey', async () => {
    expect(await seen(`Person bran "Bran Hale" at green { Ancestry human. Peaceable. Pronouns he. }
      Topic roof with bran "Ask {bran} about the roof" when true { Says "'It leaks,' he says.". }
      Pursuit home for bran "making for the inn" priority 20 when true seeks at(bran, inn).`))
      .toContain('Bran Hale is making for the inn, but no way is open to them.');
  });
});
