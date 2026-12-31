import { describe, expect, it } from 'bun:test';
import { Tiny } from './support/tiny';
import { CoinReading } from '../src/presentation/coin-reading';
import { Knowing } from '../src/presentation/knowing';
import { RefusalReading } from '../src/presentation/refusal-reading';

// What an act is short of, who refuses it and what it would teach are read of its condition, whether its author wrote
// it out or gave it a name (OR-11556, OR-13927): of a price asked under a name, nothing had been told.
// (Of an adventure's own, the printer's at Wrayford: test/the-third-night-small.)
class Shop {
  static readonly asked = { price: 'quantity(actor, gold) >= 50', will: 'at(actor, shop) and not refusesService(joan, actor)',
    lesson: 'rung(bell) and not lit(lamp)' };
  static async start(named: boolean): Promise<Tiny> {
    const { price, will, lesson } = this.asked, own = (w: string) => w.replaceAll('actor', 'a');
    return Tiny.start(`
      Place shop "the shop" is room indoors. Company party "You" of 1 at shop.
      Person joan "Joan" at shop { Role "a printer". Ancestry human. Peaceable. Pronouns she. }
      Thing bell "the bell" at shop { State hung "A bell.". } Thing lamp "the lamp" at shop { State stood "A lamp.". }
      Relation rung(entity). Relation lit(entity). Relation printed(group).
      Entity crack: fact "The bell is cracked.".
      ${named ? `Query canPay(a: group) means ${own(price)}. Query served(a: group) means ${own(will)}.
        Query tolled() means ${lesson}. Query ready(a: group) means canPay(a).` : ''}
      Action print(actor: group) "Have a sheet printed" { Requires ${named ? 'ready(actor)' : price}. On success { Assert printed(actor). } }
      Action proof(actor: group) "Read a proof" { Requires ${named ? 'served(actor)' : will}. On success { Assert printed(actor). } }
      Action ring(actor: group) "Ring the bell" { Requires true. On success { Assert rung(bell). } }
      Observe cracked at shop when ${named ? 'tolled()' : lesson} "It has no note in it." teaches crack.
      Initially Assert refusesService(joan, party). Goal false.`, { horizon: ['services', 'inhabitants', 'probing'] });
  }
  static async told(named: boolean) {
    const { campaign } = await this.start(named), ring = campaign.offered().find(a => a.id.startsWith('t__ring'))!;
    return { short: CoinReading.read(campaign).filter(s => s.choice.name === 'Have a sheet printed').map(s => s.cost),
      refused: RefusalReading.read(campaign).map(r => `${r.choice.name}: ${RefusalReading.why(campaign, r)}`),
      teaches: Knowing.of(campaign).taught(ring) };
  }
}

describe('what is read of an act\'s condition, written out and named', () => {
  it('is the same price, the same refusal and the same lesson', async () => {
    const written = await Shop.told(false);
    expect(written).toEqual({ short: [50], refused: ['Read a proof: Joan will not serve you.'], teaches: ['t__crack'] });
    expect(await Shop.told(true)).toEqual(written);
  });
});
