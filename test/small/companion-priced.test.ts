import { describe, expect, it } from 'bun:test';
import { PresenterNode } from '../../src/presentation/presenter-graph';
import { Tiny } from '../support/tiny';
import { Companions } from '../../src/presentation/companions';

// Nothing is advertised that cannot be acted on (OR-8851; the owner's play of 19 December, night, on pufopude: "There
// a potential companion advertised but then I couldn't ask them (I don't think I had enough coins but in that case it
// shouldn't be advertised)"). A sword for hire at the inn asks four coin to join (people.kyr's recruit): a company with
// three is not shown her as one who might join (Companions, the one source of the companionship facet, the mark and
// the four's "would join you"), and once it has four she is, and the ask is offered.
const inn = `
  Place taproom "the taproom" is room at 0, 0.
  Company party "You" of 1 at taproom.
  Person sell "the sellsword" at taproom { Role "a sword for hire". Ancestry human. Calling warrior. Peaceable. }
  Initially Assert willing(sell, party). Initially Set hire(sell) to 4.`;
const asks = (t: Tiny) => t.campaign.offered().some(o => o.id.startsWith('recruit(party,t__sell,'));
const advertised = (t: Tiny) => Companions.possible(t.campaign).has('t__sell');
const companion = (t: Tiny) => t.glance.acts.filter(a => a.why === 'companion' || a.aspects.includes('companionship'));
describe('one who would join for a price', () => {
  it('keeps the answer through a wait and checks the changed purse against a fresh reading', async () => {
    const t = await Tiny.start(inn, { horizon: ['people'] }), c = t.campaign;
    const oracle = PresenterNode.oracle, told = PresenterNode.told;
    let reads = 0;
    try {
      PresenterNode.oracle = true;
      PresenterNode.told = name => { if (name === 'companions') { reads++; } };
      t.journey.coin(3);
      const before = Companions.possible(c), first = reads;
      expect(before.size).toBe(0);
      await t.perform('wait');
      expect(Companions.possible(c)).toBe(before);
      expect(reads).toBe(first);
      t.journey.coin(4);
      expect(Companions.possible(c).has('t__sell')).toBe(true);
      expect(reads).toBeGreaterThan(first);
    } finally { PresenterNode.oracle = oracle; PresenterNode.told = told; }
  });
  it('is not advertised while the company cannot pay, and is, with the ask, once it can', async () => {
    const t = await Tiny.start(inn, { horizon: ['people'] });
    t.journey.coin(3);
    t.look();
    expect({ asks: asks(t), advertised: advertised(t), marked: companion(t).length }).toEqual({ asks: false,
      advertised: false, marked: 0 });
    t.journey.coin(4);
    t.look();
    expect({ asks: asks(t), advertised: advertised(t) }).toEqual({ asks: true, advertised: true });
    expect(companion(t).length).toBeGreaterThan(0);
  });
});
