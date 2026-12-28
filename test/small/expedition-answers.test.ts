import { describe, expect, it } from 'bun:test';
import { QuantityExpeditions } from '../../scripts/quantity/expeditions';
import { QuantityEarnings } from '../../scripts/quantity/earnings';
import { FreshSeeds } from '../../src/world/fresh-seeds';

// The five expeditions' explicit branches for OR-1392's grammars (scripts/quantity/expeditions.ts): a band that talks
// is answered with the words the page gives the best odds, talking round before a lie before a warning where they are
// as good, never words it says are beyond the company; a band that lets the company be is asked what it knows; and
// each command is counted as the kind of answer it is.
const row = (command: string, label: string) => ({ command, label });
describe('the expeditions\' answers', () => {
  it('speak at the best odds the page gives, and ask what a band that lets them be knows', () => {
    const even = [row('face_down(cap)', 'Warn the captain off · an even chance · one try'),
      row('pass_off(cap)', 'Pretend to the captain you are after the same thing · an even chance · one try'),
      row('talk_round(cap)', 'Ask the captain to let you by · an even chance · one try')];
    expect(QuantityExpeditions.words(even, new Set())).toBe('talk_round(cap)');
    const lie = [row('talk_round(cap)', 'Ask the captain to let you by · unlikely · one try'),
      row('pass_off(cap)', 'Pretend to the captain you are after the same thing · likely · one try')];
    expect(QuantityExpeditions.words(lie, new Set())).toBe('pass_off(cap)');
    expect(QuantityExpeditions.words([row('talk_round(cap)', 'Ask the captain to let you by · beyond you')],
      new Set())).toBeUndefined();
    const asked = [...even, row('cap_tells', 'Ask the captain what is worth having down here')];
    expect(QuantityExpeditions.words(asked, new Set())).toBe('cap_tells');
    expect(QuantityExpeditions.words(asked, new Set(['cap_tells']))).toBe('talk_round(cap)');
  });
  // A calling's own way (OR-11383) stands in the lie's place on the page, and the walker had passed by it (OR-11921).
  it('take a calling\'s own way past a band at the best odds, and say the office only of the dead that could end it', () => {
    const beasts = [row('try_art(rats,wary,druid,easy,den)', 'Drive the rats off · likely · one try'),
      row('face_down(rats)', 'Warn them off · unlikely · one try')];
    expect(QuantityExpeditions.words(beasts, new Set())).toBe('try_art(rats,wary,druid,easy,den)');
    expect(QuantityExpeditions.words([row('talk_round(cap)', 'Ask the captain to let you by · an even chance · one try'),
      row('try_art(cap,sworn)', 'Give the captain the sign · an even chance · one try')], new Set())).toBe('talk_round(cap)');
    const office = [row('office_at(mourners,hall,hard,stair)', 'Say the office at the door of the hall · likely · one try')];
    expect(QuantityExpeditions.words(office, new Set(), g => g === 'mourners')).toBe('office_at(mourners,hall,hard,stair)');
    expect(QuantityExpeditions.words(office, new Set(), () => false)).toBeUndefined();
  });
  it('take up what lies about by the act, not its words, and keep the gear they go down with (OR-1620)', () => {
    const kinds: Record<string, string> = { mirror: 'bronze_mirror', ring: 'ring_of_protection', brand: 'torch' };
    const kind = (act: string) => kinds[/\(([^,)]+)/.exec(act)?.[1] ?? ''] ?? '';
    const lying = [row('take_item(brand,me)', 'Take'), row('take_item(mirror,me)', 'Take'),
      row('take_out(ring,pack,me)', 'Take a ring of protection from a rotted pack'),
      row('change_thing(coins_gather)', 'Gather up the coins')];
    expect(QuantityExpeditions.loot(lying, new Set(), kind)).toBe('take_item(mirror,me)');
    expect(QuantityExpeditions.loot(lying, new Set(['take_item(mirror,me)']), kind)).toBe('take_out(ring,pack,me)');
    expect(QuantityExpeditions.loot(lying.slice(0, 1), new Set(), kind)).toBeUndefined();
    // Nor what lies in the lair of one that could end a life (the king's crown under the king: OR-1622).
    expect(QuantityExpeditions.loot(lying, new Set(), kind, act => act.includes('mirror'))).toBe('take_out(ring,pack,me)');
  });
  it('go into a room never been in before the way through, deeper first (OR-1620)', () => {
    const ways = [{ id: 'go(halls_through,kings_door)', to: 'kings_door' }, { id: 'go(g,well)', to: 'well' },
      { id: 'go(g,mourners)', to: 'mourners' }, { id: 'go(g,stair)', to: 'stair' }];
    const depth = new Map([['kings_door', 1], ['well', 1], ['mourners', 1], ['stair', 0]]);
    const at = { now: new Set<string>(), ever: new Set(['kings_door', 'stair', 'mourners']), depth };
    expect(QuantityExpeditions.onward(ways, at)).toBe('go(g,well)');
    expect(QuantityExpeditions.onward(ways, { ...at, listen: 'listen(well)' })).toBe('listen(well)');
    // Every room been in once: the way through, then a room not been in on this expedition.
    const all = { ...at, ever: new Set([...at.ever, 'well']) };
    expect(QuantityExpeditions.onward(ways, all)).toBe('go(halls_through,kings_door)');
    expect(QuantityExpeditions.onward(ways, { ...all, now: new Set(['kings_door', 'well']) })).toBe('go(g,mourners)');
    // A room of the level never been in, out of reach of a step, is gone toward before the way through (OR-1622: the
    // halls' well, passed by off the long gallery); a room never been in next door still first.
    expect(QuantityExpeditions.onward(ways, { ...all, seek: 'go(g,mourners)' })).toBe('go(g,mourners)');
    expect(QuantityExpeditions.onward(ways, { ...at, seek: 'go(g,mourners)' })).toBe('go(g,well)');
  });
  it('try a lock below that the calling has a hand for, once, and pick no herbs for it (OR-13003)', () => {
    const rows = ['listen(hall_casket)', 'wood_pick(me,wood)', 'hall_casket_pick(me)', 'stair_order_pick'];
    expect(QuantityExpeditions.lock(rows, new Set())).toBe('hall_casket_pick(me)');
    expect(QuantityExpeditions.lock(rows, new Set(['hall_casket_pick(me)']))).toBe('stair_order_pick');
    expect(QuantityExpeditions.lock(rows.slice(0, 2), new Set())).toBeUndefined();
    expect(QuantityExpeditions.answer('hall_casket_pick(me)')).toBe('work');
  });
  // Four thieves of the reading had sold their armour and their tools at the first homecoming, and gone down a second
  // time without them (OR-13000).
  it('sell at home what they found below, and nothing that the life set out with (OR-13000)', () => {
    const kind = (act: string) => /__(\w+),/.exec(act)?.[1] ?? '', found = QuantityExpeditions.found;
    const offered = ['sell_ware(region__party_1__studded,shop)', 'sell_ware(region__party_1__thieves_tools,shop)',
      'sell_ware(cell__rope,shop)', 'sell_ware(cell__helm,shop)'];
    try {
      QuantityExpeditions.found = new Set(['cell__rope', 'cell__helm']);
      expect(QuantityExpeditions.sale(offered, kind)).toBe('sell_ware(cell__helm,shop)');
      expect(QuantityExpeditions.sale([...offered, 'sell_valuable(cell__bell,shop)'], kind)).toBe('sell_valuable(cell__bell,shop)');
      expect(QuantityExpeditions.sale(offered.slice(0, 3), kind)).toBeUndefined();
    } finally { QuantityExpeditions.found = found; }
  });
  it('count each command as the answer it is', () => {
    expect(['attack(cap)', 'pass_off(cap)', 'try_art(rats)', 'office_at(dead)', 'face_down(cap)', 'cap_tells',
      'listen(door)', 'change_thing(seal)', 'go(a,b)'].map(id => QuantityExpeditions.answer(id)))
      .toEqual(['fight', 'lie', 'art', 'art', 'threaten', 'ask', 'listen', 'work', undefined]);
  });
});

// s8 begins in a dwarf's mountain town whose deep lies under the vault under it, and no new life is rolled there: the
// expeditions had played it one trip, and thrown on the second for a way the company does not know (OR-10544).
describe('the lives the five expeditions are made on', () => {
  it('are each begun in the reference game\'s town, those of the wider reading and the page\'s pool too', () => {
    const lives = [...QuantityExpeditions.seeds, ...QuantityExpeditions.wider, ...QuantityEarnings.seeds];
    expect(lives.filter(seed => !FreshSeeds.referenced(seed))).toEqual([]);
  });
  it('are none other: a life begun elsewhere is refused before it is played, and says why', async () => {
    await expect(QuantityExpeditions.run(0, { grammar: true }, 's8')).rejects
      .toThrow('No expeditions are made on s8: its first town is not the reference game\'s');
  }, 60_000);
});
