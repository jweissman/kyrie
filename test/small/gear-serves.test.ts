import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Canon } from '../../src/canon/canon';
import { GearWork } from '../../src/rules/gear-work';
import { ItemKnown } from '../../src/presentation/item-known';

// A kind of thing that does the work of what is asked (the catalog's `serves`; OR-9741: "an obstacle asks for what is
// needed, never one thing that gives it"; OR-9862). Where a way or a change asks for a rope, a climber's harness has
// one; where a change or a try asks for a flame, flint and steel strikes it; where iron spikes are asked for, a piton
// is one. It is not the means held ready: nothing that asks who carries fire (capable) reads a tinderbox.
const party = [{ name: 'Ilse', raceId: 'human' as const, classId: 'fighter' as const }];
const start = (kyr: string) => Tiny.start(`${kyr}\n  Company party "You" of 1 at yard.\n  Goal false.`,
  { party, horizon: ['probing', 'belongings'] });
const commands = (t: Tiny) => t.journey.choices().map(c => c.command);
const take = async (t: Tiny) => t.perform(commands(t).find(c => c?.startsWith('take_item('))!);
const beacon = (thing: string) => `
  Place yard "the beacon yard" is room outdoors.
  Thing beacon "the beacon" at yard {
    State out "The beacon's basket is full of dry furze, and cold.".
    State lit "The beacon burns.".
    Change light "Light the beacon" from out to lit needing flame.
  }
  Thing webs "the webs" at yard {
    State whole "Old webs hang across the arch, thick as sacking.".
    State burnt "Black threads hang where the webs were.".
    Tries burning.
  }
  Rule webs_catch when tried(webs, burning) and state(webs, whole) { Assert state(webs, burnt). }
  ${thing}`;
const shaft = (thing: string) => `
  Place yard "the rim of the well" is room outdoors.
  Place foot "the foot of the well" is room underground.
  Passage drop "the well shaft" is shaft between yard and foot needing rope.
  Thing props "the leaning props" at yard {
    State loose "The props lean, and grit runs down between them.".
    State shored "The props stand, spiked back into line.".
    Change shore "Wedge the props and spike them back into line" from loose to shored needing iron_spikes.
  }
  ${thing}`;

describe('a thing that does the work of what is asked', () => {
  it('flint and steel strikes the flame a change and a try ask for', async () => {
    const bare = await start(beacon(''));
    expect(commands(bare)).not.toContain('change_thing(t__beacon_light)');
    expect(commands(bare)).not.toContain('burn(t__webs)');
    const t = await start(beacon('Item tinder "a flint and steel" is flint_and_steel at yard.'));
    await take(t);
    await t.perform('change_thing(t__beacon_light)');
    expect(t.world.one('state', 't__beacon')).toBe('t__lit');
    await t.perform('burn(t__webs)');
    expect(t.world.one('state', 't__webs')).toBe('t__burnt');
  });
  it('is no flame held ready: nothing that asks who carries fire reads it', async () => {
    const t = await start(beacon('Item tinder "a flint and steel" is flint_and_steel at yard.'));
    await take(t);
    expect(t.world.test({ kind: 'call', name: 'meets', args: ['party', 'flame'] })).toBe(true);
    expect(t.world.test({ kind: 'call', name: 'capable', args: ['party', 'flame'] })).toBe(false);
  });
  it('a climber\'s harness has the rope a shaft asks for, and a piton is the iron a prop is spiked with', async () => {
    const bare = await start(shaft(''));
    expect(commands(bare)).not.toContain('go(t__drop,t__foot)');
    expect(commands(bare)).not.toContain('change_thing(t__props_shore)');
    const roped = await start(shaft('Item gear "a climber\'s harness" is climbing_harness at yard.'));
    await take(roped);
    await roped.perform('go(t__drop,t__foot)');
    expect(roped.where()).toBe('t__foot');
    const spiked = await start(shaft('Item spike "a piton" is piton at yard.'));
    await take(spiked);
    expect(commands(spiked)).not.toContain('go(t__drop,t__foot)');
    await spiked.perform('change_thing(t__props_shore)');
    expect(spiked.world.one('state', 't__props')).toBe('t__shored');
  });
  it('is what the page leads to where it is sold, and says so of itself', async () => {
    const t = await Tiny.start(`
  Place town "Holm" is settlement.
  Place green "the green" is room within town outdoors.
  Place shop "the chandlery" is room within town indoors.
  Passage shop_door "the chandlery door" is door between green and shop.
  Place fell "the fell" is wilderness.
  Place rim "the rim of the pot" is room within fell outdoors.
  Passage track "the fell track" is path between green and rim taking 30 minutes.
  Place pot "the pot" is site within fell.
  Place foot "the foot of the pot" is room within pot underground.
  Passage drop "the pitch" is shaft between rim and foot needing rope.
  Person nest "Nest" at shop { Role "a chandler". Peaceable. Pronouns she. Sells climbing_harness for 2 coin from 1. }
  Initially Set quantity(party, gold) to 5.
  Objective down when not been(party, foot) toward foot "Get to the foot of the pot.".
  Company party "You" of 1 at green.
  Goal false.`, { party, horizon: ['belongings', 'services'], follow: 'down', unread: true });
    await t.perform('go(t__shop_door,t__shop)');
    await t.perform('go(t__shop_door,t__green)');
    await t.perform('go(t__track,t__rim)');
    expect(t.glance.need).toContain('The pitch: needs a coil of rope; Nest, a chandler, sells a climber\'s harness');
    expect(ItemKnown.use(t.campaign.catalog, 'flint_and_steel')).toBe('serves for flame');
  });
  it('names only what something can ask for', () => {
    const serving = Object.entries(Canon.items).filter(([, i]) => i.serves?.some(s => !GearWork.known(s)));
    expect(serving.map(([id, i]) => [id, i.serves])).toEqual([['climbing_harness', ['rope']], ['flint_and_steel', ['flame']],
      ['piton', ['iron_spikes']], ['rope_of_climbing', ['rope']]]);
    // And every work a shared rule asks a thing in hand for has a thing that does it.
    const done = new Set(Object.values(Canon.items).flatMap(i => i.serves ?? []));
    expect(GearWork.all.filter(work => !done.has(work))).toEqual([]);
  });
});
