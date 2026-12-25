import { describe, expect, it } from 'bun:test';
import { ModuleSource, ModuleWriter } from 'kyr-lang';
import { MintSite } from '../../src/world/deep/mint';
import { GreatWorks } from '../../scripts/great-works';
import { Tiny } from '../support/tiny';
import { Beside } from '../../src/campaign/beside';
import key from '../../data/generation/deep/mint.json';

const home = { id: 'town', name: 'Larch' }, other = { id: 'ford', name: 'Ford' };
const body = ModuleSource.text(MintSite.lines(home, other)).join('\n');
const start = (at = 'town_green', extra = '', site = body) => Tiny.start(`
  Place town "Larch" is settlement at 0, 0.
  Place town_green "the green" is room within town at 1, 0 outdoors.
  Place ford_green "Ford" is room at 2, 0 outdoors.
  Person town_innkeeper "Jan" at town_green { Role "the innkeeper". }
  Person town_priest "Ed" at town_green { Role "a priest". }
  Person town_merchant "Kat" at town_green { Role "a seller". }
  Person ford_merchant "Ned" at ford_green { Role "a seller". }
  Initially Set quantity(town_merchant, gold) to 30. Initially Set quantity(ford_merchant, gold) to 20.
  Company party "You" of 1 at ${at}.
  ${site}
  ${extra}
  Goal false.`, { horizon: ['belongings', 'inhabitants', 'probing', 'canon'],
  party: [{ name: 'Ilse', raceId: 'human', classId: 'warrior' }] });
const at = (t: Tiny, id: string) => t.world.one('at', `t__mint_${id}`);
const foes = (t: Tiny, band = '3_guard') => Beside.foes(t.world, t.campaign.readout, `t__mint_${band}`);
const offered = (t: Tiny, name: string) => t.journey.choices().find(c => c.command?.startsWith(name))?.command;
const play = async (t: Tiny, ...ids: string[]) => {
  for (const id of ids) {
    const name = id.startsWith('go(') || id.startsWith('take_') ? id : `t__mint_${id}`;
    const command = offered(t, name);
    expect(command, name).toBeDefined();
    await t.perform(command!);
  }
};
const wait = `Action mint_six "Study the order of march" at mint_1 { Time 360 minutes. }
  Action mint_two "Wait two hours" at mint_1 { Time 120 minutes. }
  Action mint_relieve "Break the siege" at mint_1 { On success { Assert routed(mint_spears). } }`;

describe('the Mint of the Dead', () => {
  it('keeps every road of the desert key and has two more levels beyond the die', () => {
    const plan = GreatWorks.plan('necromancy', 'desert');
    const rooms = key.rooms;
    for (const r of plan.rooms) {
      const live = rooms.find(x => x.id === r.id)!;
      const back = rooms.filter(x => x.links.includes(r.id)).map(x => x.id);
      expect([...live.links, ...back].filter(n => n <= 37).sort((a, b) => a - b), r.name).toEqual(r.links);
    }
    expect(new Set(rooms.map(r => r.seen)).size).toBe(41);
    expect(rooms.filter(r => r.fight)).toHaveLength(28);
    expect(rooms.filter(r => r.risk)).toHaveLength(9);
    expect(key.starts.slice(-2)).toEqual([38, 40]);
  });
  it('warns a novice before the alarm and lets the company draw two pairs out on successive bells', async () => {
    const t = await start();
    await play(t, 'advice', 'take_item(t__mint_light', 'go(t__mint_road');
    expect(JSON.stringify(t.screen)).toContain('four to six adventurers of tenth level');
    expect(t.world.test(ModuleWriter.call('t__mint_alarm'))).toBe(false);
    await play(t, 'go(t__mint_enter', '1_try0', 'go(t__mint_1_mint_2');
    expect(offered(t, 'go(t__mint_2_mint_9')).toBeUndefined();
    expect(foes(t)).toHaveLength(6);
    await play(t, '2_try1', 'dogs', 'listen', 'birds', 'listen');
    expect(at(t, 'hounds')).toBe('t__mint_4');
    expect(at(t, 'hawks')).toBe('t__mint_5');
    expect(foes(t)).toHaveLength(2);
    expect(at(t, '3_guard')).toBe('t__mint_3');
    await play(t, 'go(t__mint_2_mint_9');
    expect(t.where()).toBe('t__mint_9');
  });
  it('leaves four in the hall if the east gate drops too soon', async () => {
    const t = await start('mint_2');
    await play(t, 'dogs', 'birds', 'listen');
    expect(foes(t)).toHaveLength(4);
    expect(at(t, 'hounds')).toBe('t__mint_3');
    expect(at(t, 'hawks')).toBe('t__mint_5');
  });
  it('marches by the milestone and outflanks a town already taken', async () => {
    const t = await start('mint_stone', wait);
    await play(t, 'go(t__mint_enter', 'six');
    expect(at(t, 'spears')).toBe('t__mint_stone');
    await play(t, 'two');
    expect(at(t, 'spears')).toBe('t__town_green');
    await play(t, 'six');
    expect(at(t, 'bows')).toBe('t__ford_green');
    expect(t.world.number(ModuleWriter.call('quantity', 't__town_merchant', 'gold'))).toBe(20);
    expect(t.world.number(ModuleWriter.call('quantity', 't__ford_merchant', 'gold'))).toBe(10);
    await play(t, 'relieve');
    expect(t.world.number(ModuleWriter.call('quantity', 't__town_merchant', 'gold'))).toBe(30);
    expect(t.world.test(ModuleWriter.call('grateful', 't__town_merchant', 'party'))).toBe(true);
  });
  it('diverts the vanguard at the beacons and leaves it in the field after the seal breaks', async () => {
    // Compress the walk between the ledger, the bellows and the headstone.
    const t = await start('mint_stone', `${wait}
      Passage ledger "ledger" is passage between mint_1 and mint_9.
      Passage forge "forge" is passage between mint_9 and mint_19.
      Passage orchard "orchard" is passage between mint_19 and mint_27.`);
    await play(t, 'go(t__mint_enter', 'go(t__mint_enter', 'go(t__mint_road', 'raise', 'go(t__mint_road',
      'go(t__mint_enter', 'six', 'go(t__ledger', '9_try1', 'go(t__forge', '19_try0', 'forge');
    expect(foes(t, '8_guard')).toHaveLength(5);
    expect(at(t, 'reserve')).toBe('t__mint_8');
    await play(t, 'go(t__orchard', '27_try1', 'go(t__mint_37_mint_27', '37_try0',
      'go(t__mint_37_mint_27', 'go(t__orchard', 'go(t__forge', 'go(t__ledger', 'six');
    expect(at(t, 'spears')).toBe('t__ford_green');
    expect(at(t, 'bows')).toBe('t__mint_24');
  });
  it('opens the nursery and then the vault by breaking the die and freeing the boy', async () => {
    // Exercise the locks apart from the two battles.
    const t = await start('mint_37', '', body.replace(/Person mint_(reserve|38_guard) .*? at mint_\d+/g,
      line => line.replace(/ at mint_\d+/, ' at mint_16')));
    expect(offered(t, 'go(t__mint_38_mint_37')).toBeUndefined();
    await play(t, '37_try0', 'go(t__mint_38_mint_37', '38_try1', 'go(t__mint_38_mint_39');
    expect(offered(t, 'go(t__mint_40_mint_39')).toBeUndefined();
    await play(t, '39_try1', 'go(t__mint_40_mint_39');
    expect(t.where()).toBe('t__mint_40');
  });
  it('keeps a trapped hoard closed after the room yields and lets iron spikes vent it safely', async () => {
    const t = await start('mint_4', 'Item spikes "a bag of spikes" is iron_spikes at mint_4.');
    await play(t, '4_try0');
    expect(offered(t, 't__mint_4_pry')).toBeDefined();
    expect(offered(t, 't__mint_4_bleed')).toBeUndefined();
    expect(offered(t, 'take_out(t__mint_4_loot')).toBeUndefined();
    await play(t, 'take_item(t__spikes', '4_bleed', 'take_out(t__mint_4_loot0');
    expect(t.screen.items.some(i => i.kind === 'golden_torc')).toBe(true);
    expect(offered(t, 't__mint_4_pry')).toBeUndefined();
  });
  it('pays the carter’s debt at the mouth and leaves his boots on the road', async () => {
    const t = await start('mint_6', `Initially Assert mint_1_solved().
      Passage path "a way out" is passage between mint_6 and mint_stone.`);
    await play(t, '6_try1', 'erase', 'go(t__path', 'bury');
    expect(at(t, 'hire')).toBe('t__mint_stone');
    expect(offered(t, 't__mint_bury')).toBeUndefined();
  });
});
