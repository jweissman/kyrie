import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// Not every trader buys everything (OR-8628; the owner, 15 December: "a fishwife buys no swords"): a ware is sold
// only to one who deals in its trade (data/rules/belongings.kyr, sell_ware: dealsIn and tradeOf). A storekeeper who
// deals in gear and a smith who deals in arms stand in one market, each with coin enough, before a warrior carrying a
// calling's kit of both; each is offered the wares of their own trade and none of the other's.
const market = `
  Place vale "the vale" is settlement.
  Place shop "the market" is room within vale at 0, 0 indoors.
  Company party "You" of 1 at shop.
  Person levan "Levan" at shop { Role "a storekeeper". Ancestry human. Peaceable. Pronouns she. }
  Person bryn "Bryn" at shop { Role "a smith". Ancestry human. Peaceable. Pronouns he. }
  Initially Set quantity(levan, gold) to 600. Initially Assert dealsIn(levan, trade_gear).
  Initially Set quantity(bryn, gold) to 600. Initially Assert dealsIn(bryn, trade_arms).
  Goal false.`;

describe('what a trader buys', () => {
  it('is what is of their own trade: gear to the storekeeper, arms to the smith, neither the other\'s', async () => {
    const t = await Tiny.start(market, { horizon: ['conflict', 'belongings', 'services'],
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' } as never] });
    const sold = t.journey.choices().flatMap(c => /^sell_ware\(t__party_1__(\w+),t__(\w+)\)$/.exec(c.command ?? '')
      ?.slice(1, 3).join(' to ') ?? []).sort();
    expect(sold).toEqual(['battleaxe to bryn', 'candle to levan', 'pole to levan', 'ring to bryn', 'torch to levan']);
    // Each ware's trade is the world's own word, and no ware here is of both.
    const trade = (ware: string) => t.world.related('tradeOf', ware).map(f => f.args[1]);
    expect(['torch', 'pole', 'candle'].map(trade)).toEqual([['trade_gear'], ['trade_gear'], ['trade_gear']]);
    expect(['battleaxe', 'ring'].map(trade)).toEqual([['trade_arms'], ['trade_arms']]);
    expect(sold.filter(s => /(battleaxe|ring) to levan|(torch|pole|candle) to bryn/.test(s))).toEqual([]);
  });
});
