import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { Runner, type Offered, type Said } from '../../../src/cli/runner';
import type { CombatEvent } from '../../../src/model';
import { Played } from '../../support/played';
import { TalkWay } from '../../support/talk-way';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Conflict › A recruit's own arms (OR-2660, OR-2890).
// The reference loop's soldier, taken on at the herb-wife's fire, had gone down into the barrow's second level with
// her fists: the walk had sold her battleaxe for a coil of rope, unasked, and her fists' stuns (Orsino's bludgeoning,
// which the SRD's unarmed strike lacks) had won its fight. On a fragment of the rules, no world: a warrior met in a
// taproom carries her calling's arms in hand; taken on, she fights with them, never her fists, and her weapon's sale
// at the counter is asked about first, in the runner as on the page.
const inn = `
  Place taproom "the taproom" is room indoors.
  Place den "the den" is room outdoors.
  Passage track "the track" is path between taproom and den.
  Company party "You" of 1 at taproom.
  Person thea "Thea" at taproom { Role "a soldier paid off". Ancestry human. Calling warrior. Level 1. Peaceable.
    Pronouns she. }
  Person mabel "Mabel" at taproom { Role "an armourer". Ancestry human. Peaceable. Pronouns she.
    Sells battleaxe for 10 coin from 1. Sells longsword for 15 coin from 1. Sells torch for 1 coin from 4. }
  Initially Assert dealsIn(mabel, trade_arms). Initially Set quantity(mabel, gold) to 100.
  Initially Assert willing(thea, party). Initially Set hire(thea) to 0.
  Person rats "the rats" at den { Role "rats, fat and bold". Species rat. Numbers 3. Level 1. Lair den. }
  Goal false.`;
const flat = (os: Offered[]): Offered[] => os.flatMap(o => [o, ...flat(o.opens ?? [])]);
const all = (s: Said) => flat([...s.offer.primary, ...s.offer.rest, ...Object.values(s.offer.lenses ?? {}).flat()]);
const ask = async (r: Runner, line: object): Promise<Said> => {
  const said = await r.ask(JSON.stringify(line));
  if ('error' in said) { throw new Error(said.error); }
  return said as Said;
};
// Taken on, with the weapon she carries in hand before she joined: her calling's, from its table.
const joined = async () => {
  const t = await Tiny.start(inn, { horizon: ['conflict', 'belongings', 'services'] }), c = t.campaign;
  const kit = c.readout.creatures.find(x => x.id === 't__thea_person')!.state.inventory ?? [];
  const weapon = kit.find(i => i.equipped && c.catalog.find(i.definition)?.weapon)!;
  t.journey.coin(20);
  await t.play('Ask Thea to join the company');
  return { t, thea: c.readout.creatures.find(x => x.id === 't__thea_person')!, weapon };
};

describe('Conflict › A recruit\'s own arms', () => {
  it('a companion fights with the weapon she carries, never her fists', async () => {
    const { t, thea, weapon } = await joined();
    expect([weapon.definition, t.campaign.readout.partyIds.includes(thea.id)]).toEqual(['longsword', true]);
    await t.play('the den');
    const events: CombatEvent[] = [];
    events.push(...(await Played.leg(t.session, 'attack(t__rats)')).combat);
    const blows = events.filter(e => e.type === 'attack' && e.actor === thea.id);
    expect(blows.length).toBeGreaterThan(0);
    expect([...new Set(blows.map(e => e.type === 'attack' ? e.weapon : ''))]).toEqual([weapon.definition]);
  });
  it('her weapon\'s sale is asked about first, in the runner as on the page', async () => {
    const { t, weapon } = await joined();
    const r = new Runner(t.session);
    let s = await ask(r, { look: true });
    // Her talk, its Trade, and the selling side of it (buying first: TradeQuestion, OR-8628).
    for (const step of [/^(Talk to|Ask) Mabel/, /^Trade/, /^Sell…/]) {
      const o = all(s).find(TalkWay.called(step));
      if (o) { s = await ask(r, { act: o.id }); }
    }
    const sale = all(s).find(o => (o.does ?? o.id).startsWith(`sell_ware(${weapon.id},`));
    expect(sale?.marks).toContain('grave');
  });
});
