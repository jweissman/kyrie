import { expect } from 'bun:test';
import { ModuleSource } from 'kyr-lang';
import { MintSite } from '../../src/world/deep/mint';
import { Tiny } from './tiny';
import { Beside } from '../../src/campaign/beside';

// The generated site and both greens on just the rules the road and the undercroft use.
const home = { id: 'town', name: 'Larch' }, other = { id: 'ford', name: 'Ford' };
export const body = ModuleSource.text(MintSite.lines(home, other)).join('\n');
export const start = (at = 'town_green', extra = '', site = body) => Tiny.start(`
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
  Goal false.`, { horizon: ['belongings', 'inhabitants', 'probing', 'exploring', 'canon'],
  party: [{ name: 'Ilse', raceId: 'human', classId: 'warrior' }] });
export const at = (t: Tiny, id: string) => t.world.one('at', `t__mint_${id}`);
export const foes = (t: Tiny, band = '3_guard') => Beside.foes(t.world, t.campaign.readout, `t__mint_${band}`);
export const offered = (t: Tiny, name: string) => t.journey.choices().find(c => c.command?.startsWith(name))?.command;
export const play = async (t: Tiny, ...ids: string[]) => {
  for (const id of ids) {
    const raw = id.startsWith('go(') || id.startsWith('take_') || id.startsWith('explore(');
    const name = raw ? id : `t__mint_${id}`;
    const command = offered(t, name);
    expect(command, name).toBeDefined();
    await t.perform(command!);
  }
};
