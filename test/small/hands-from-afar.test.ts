import { describe, expect, it, spyOn } from 'bun:test';
import { AimAgain } from '../../src/presentation/aim-again';
import { AimAside } from '../../src/presentation/aim-aside';
import { AimReason } from '../../src/presentation/aim-reason';
import { AimStops } from '../../src/presentation/aim-stops';
import type { Screen } from '../../src/presentation/screen-types';
import { DeepSounds } from '../../src/world/deep/deep-sounds';
import { Tiny } from '../support/tiny';

// More hands wanted before a fight whoever plays may well fall in (LedFight): the way to them is gold from the place
// it is wanted at to where they are. In a barrow's long passage, an offering of coins beside her, a cleric sent out for
// a hand was told that the barrow was still to be explored, nothing gold (OR-13147); and an hour along the road from a
// toll-house, how far off the toll-house was, and led back to it (OR-13149).
const adit = (more = '', band = 'goblin. Level 1. Numbers 2') => `
  Place holm "Holm" is settlement. Place green "the green" is room within holm outdoors.
  Place bank "the old bank" is region outdoors.
  Place workings "the workings" is site.
  Place mouth "the adit mouth" is room within workings outdoors.
  Place adit "the adit" is room within workings underground.
  Place hall "the low hall" is room within workings underground.
  Passage road "the road" is road between green and bank taking 60 minutes.
  Passage track "the track" is path between bank and mouth taking 60 minutes.
  Passage way_in "the way in" is path between mouth and adit.
  Passage arch "the arch" is path between adit and hall.
  Person band "the band" at hall { Role "a band". Species ${band}. Temperament territorial.
    Lair hall. }
  Initially Assert drawable(band).
${DeepSounds.beside({ id: 'band', room: 'hall', temperament: 'territorial' }, ['adit']).join('\n')}
  Person hob "Hob" at green { Role "a hired hand". Ancestry human. Calling warrior. Peaceable. Pronouns he. }
  Entity named: fact "Holm keeps a green, where hands are hired.". Initially Assert established(named).
  Initially Assert knows(party, named). Initially Assert leadsTo(named, green). Initially Assert willing(hob, party).
  Initially Set hire(hob) to 0.
  Objective find when not been(party, hall) toward hall "Go in to {hall}.".
  Company party "You" of 2 at green.
  ${more}
  Goal false.`;
const party = [{ name: 'Sib', raceId: 'human' as const, classId: 'mage' as const },
  { name: 'Car', raceId: 'human' as const, classId: 'warrior' as const }];
const wants = 'The way on, to the low hall, goes into a fight you may not come out of: more hands, or more seasoning, first.'
  + ' Hob, at the green, might come along.';
const come = async (kyr: string, ...ways: string[]) => {
  const t = await Tiny.start(kyr, { horizon: ['conflict', 'inhabitants', 'probing', 'services'],
    party: party as never });
  t.follow('find');
  for (const way of ['go(t__road,t__bank)', 'go(t__track,t__mouth)', 'go(t__way_in,t__adit)', ...ways]) { await t.perform(way); }
  return t;
};
const stood = async (...ways: string[]) => {
  const t = await come(adit('Item torc is aquamarine at mouth.'), ...ways);
  return { gold: t.gold.map(a => a.label), said: t.glance.continuance?.said };
};
describe('more hands wanted before a fight that whoever plays may well fall in', () => {
  it('are led to from where they are wanted', async () => {
    expect(await stood()).toEqual({ gold: ['Out to the old bank'], said: wants });
  });
  it('are led to past what lies on the way to be had', async () => {
    expect(await stood('go(t__way_in,t__mouth)')).toEqual({ gold: ['To the old bank'], said: wants });
  });
  it('are led to from along the road, out of sight of the place', async () => {
    expect(await stood('go(t__way_in,t__mouth)', 'go(t__track,t__bank)')).toEqual({ gold: ['Enter Holm'], said: wants });
  });
  // Told out of the toll-house that his aim waited on the rats in its warehouse, a thief took up other work there, and
  // was never led back: nothing was kept of what it had waited on.
  it('are what the aim waits on as it is set aside there, asked again of where it was stopped', async () => {
    const t = await come(adit('', 'bear. Numbers 3'), 'go(t__way_in,t__mouth)', 'go(t__track,t__bank)');
    const kept = spyOn(AimAside, 'kept').mockImplementation((_c, from) => from === 't__adit' ? AimReason.of(wants) : undefined);
    try { expect(AimAgain.waited(t.campaign)).toEqual({ from: 't__adit', hands: 2 }); } finally { kept.mockRestore(); }
  });
  // From another country the aim leads to the outside of the site alone, and what stopped it lies within.
  it('are wanted still where the way back goes to the outside of the site alone', () => {
    const stop = { said: wants, held: true };
    const at = (within: readonly string[]) => new AimStops({ place: { id: 'bank' },
      exits: [{ id: 'exit:toll', destination: { id: 'toll' } }] } as unknown as Screen,
    { from: () => ['toll'], further: (p: string) => p === 'toll' ? within : [], been: () => true, falls: () => false,
      name: (p: string) => p, over: () => [], called: () => undefined, wants: () => undefined, waits: () => undefined,
      ends: () => false, shut: () => undefined, within: (p: string, whole: string) => p === whole,
      stopped: (p: string) => p === 'counting' ? stop : undefined });
    const read = (within: readonly string[]) => [at(within).said({ choice: 'x', exit: 'exit:toll' }), at(within).behind()?.said];
    expect([read(['hall', 'counting', 'strong']), read([])]).toEqual([[wants, wants], [undefined, undefined]]);
  });
  // Under a town, in no site: let go on to at each who joined, the vault's stair was gone down to and up from again for
  // the next, who stood at the same counter (OR-14273; test/first-quarter walks it).
  it('are wanted still of a fight under a town, heard past the next way, until it is one to go into', async () => {
    const held = async (band: string) => {
      const t = await Tiny.start(`Place holm "Holm" is settlement. Place green "the green" is room within holm outdoors.
  Place croft "the undercroft" is room within holm underground. Place vault "the vault" is room within holm underground.
  Passage steps "the steps" is stair between green and croft. Passage stair "the stair" is stair between croft and vault.
  Person band "the band" at vault { Role "a band". Species ${band}. Temperament territorial. Lair vault. }
  Initially Assert drawable(band).
${DeepSounds.beside({ id: 'band', room: 'vault', temperament: 'territorial' }, ['croft']).join('\n')}
  Company party "You" of 2 at green. Goal false.`, { horizon: ['conflict', 'inhabitants', 'probing', 'services'],
        party: party as never });
      await t.perform('go(t__steps,t__croft)');
      return AimAside.held(t.campaign, { aim: 'find', source: 'toward', next: ['t__vault'] } as never, 't__croft');
    };
    expect([await held('bear. Numbers 3'), await held('rat. Numbers 1')]).toEqual(['t__vault', undefined]);
  });
});
