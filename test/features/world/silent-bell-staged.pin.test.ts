import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';

// The Silent Bell (OR-2151): a kit of the library, staged by a town's own Kyr with its keeper bound to one of its
// people, played to its three ends; its tables swap the bell, who it calls home, the fault, the gifts and the givers by
// the country (Given terrain), drawn by the staging's identity.
describe('the Silent Bell, staged', () => {
  const town = (given = '') => `Module t "A fen town" {
  Place staithe "the staithe" is room at 0, 0 outdoors.
  Company party "You" of 1 at staithe.
  Person sount "Perpetua Sount" at staithe { Role "a bell-founder". }
  Stage bell_night "the night the bell must ring" of silent-bell at staithe {
    keeper bound to sount.
${given}  }
}`;
  const start = (given = '', seed = 'tiny') => Tiny.start(town(given), { horizon: ['conflict'], seed });
  const name = (t: Tiny, id: string) => t.campaign.module.entities.find(e => e.id === `tbellnight__${id}`)?.name;
  const ended = (t: Tiny) => t.world.related('reached').map(r => r.args[0]);
  const learn = async (t: Tiny) => {
    await t.play('Ask Perpetua Sount why', 'Ask Perpetua Sount what a new voice wants');
    const givers = t.journey.matches('^Ask (?!Perpetua)').map(c => c.label);
    expect(givers.length).toBe(2);
    for (const g of givers) { await t.play(g); }
  };

  it('is the keeper\'s to tell, the town\'s to give, and rung before dark it calls them home', async () => {
    const t = await start();
    expect(t.journey.matches('^Cast ').length).toBe(0);
    await learn(t);
    await t.play(`Cast ${name(t, 'bell')!} again`, `Hang ${name(t, 'bell')!}`);
    expect(t.journey.holds('tbellnight__rung', 'tbellnight__bell')).toBe(true);
    while (!ended(t).length && t.campaign.running) { await t.play('Wait an hour'); }
    expect(ended(t)).toEqual(['tbellnight__voice']);
  }, 10000);

  it('without a bell, a fire brings most of them home; with neither, the dark', async () => {
    const fire = await start();
    await fire.play('Ask Perpetua Sount why', `Light ${name(fire, 'beacon')!}`);
    while (!ended(fire).length && fire.campaign.running) { await fire.play('Wait an hour'); }
    expect(ended(fire)).toEqual(['tbellnight__fire']);
    const dark = await start();
    while (!ended(dark).length && dark.campaign.running) { await dark.play('Wait an hour'); }
    expect(ended(dark)).toEqual(['tbellnight__dark_night']);
  }, 10000);

  it('draws its bell, its people and its gifts by the country, the same for the same staging', async () => {
    const fen = await start(), again = await start(), moor = await start('    Given terrain "hills".\n');
    for (const id of ['bell', 'out', 'gift_a', 'giver_a']) { expect(name(again, id)).toBe(name(fen, id)!); }
    expect(['the eel-boats', 'the punts', 'the fowlers']).toContain(name(fen, 'out')!);
    expect(['the peat-cutters', 'the shepherds']).toContain(name(moor, 'out')!);
    const seeds = await Promise.all(['a', 'b', 'c', 'd', 'e'].map(s => start('', s)));
    expect(new Set(seeds.map(t => name(t, 'giver_a'))).size).toBeGreaterThan(1);
  }, 10000);
});
