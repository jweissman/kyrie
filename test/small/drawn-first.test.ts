import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { PlayerView } from '../../src/presentation/player-view';

// What is in a room is one act to draw out (OR-1950). The deep renewed sends its newcomers into the room where the
// company killed a band; on s4 they came into the haulage beside its pump's dwellers, and two bands to draw out of one
// room had been two acts of the same words ("Draw out what is in the haulage, and wait for it here"), so the engine
// refused to draw the page at all ("Ambiguous public command") and the five expeditions stopped there. Now the band
// that was there before the newcomers comes first, the newcomers after it.
const world = `
  Place yard "the shaft bottom" is room underground.
  Place haulage "the haulage" is room underground.
  Passage run "the haulage way" is passage between yard and haulage.
  Person pumpers "the pump's dwellers" at haulage { Role "what lives by the pump". Species rat. Numbers 2. Level 1. Temperament savage. }
  Person newcomers "the newcomers" at haulage { Role "what came in after". Species rat. Numbers 2. Level 1. Temperament savage. }
  Initially Assert drawable(pumpers). Initially Assert drawable(newcomers).
  Initially Assert deepHeld(newcomers, haulage).
  Company party "You" of 1 at yard.
  Goal false.`;
const draws = (t: Tiny) => PlayerView.choices(t.campaign).filter(x => x.choice.name.startsWith('Draw out'));
describe('two bands to draw out of one room', () => {
  it('is one act, the band there before the newcomers drawn first', async () => {
    const t = await Tiny.start(world, { horizon: ['inhabitants', 'canon'],
      party: [{ name: 'Odile', raceId: 'human', classId: 'warrior' }] });
    const offered = draws(t);
    expect(offered.map(x => x.choice.name)).toEqual(['Draw out what is in the haulage, and wait for it here']);
    expect(offered[0]!.action.id).toContain('t__pumpers');
  });
  // Four wraiths and the kobold dead beside them, both of a kind that comes to a noise, in s0's drowned shallows.
  it('is one act where a band and the one beside it would both come', async () => {
    const t = await Tiny.start(world.replace('deepHeld(newcomers, haulage)', 'beside(newcomers, pumpers)'), {
      horizon: ['inhabitants', 'canon'], party: [{ name: 'Odile', raceId: 'human', classId: 'warrior' }] });
    expect(draws(t).map(x => x.action.id.includes('t__pumpers'))).toEqual([true]);
  });
});

// Whoever stands beside one drawn out comes with it (OR-12305): on s0 the burned man had come into the cross-chamber
// alone and been beaten there, the two rats that stand with him still at the back-stone.
const party = `
  Place chamber "the chamber" is room underground. Place back "the back-stone" is room underground.
  Passage arm "the far arm" is passage between chamber and back.
  Person man "the burned man" at back { Role "a dead man". Species zombie. Numbers 1. Level 1. Temperament territorial. }
  Person rats "the rats" at back { Role "rats". Species rat. Numbers 2. Level 1. Temperament territorial. }
  Person moths "the moths" at back { Role "moths". Species rat. Numbers 1. Level 1. Temperament territorial. }
  Person eels "the eels" at back { Role "eels". Species rat. Numbers 1. Level 1. Temperament territorial. }
  Person bats "the bats" at back { Role "bats of their own". Species bat. Numbers 1. Level 1. Temperament wary. }
  Initially Assert drawable(man).
  Initially Assert beside(rats, man). Initially Assert beside(moths, rats). Initially Assert beside(eels, man).
  Initially Assert keepsWater(eels).
  Company party "You" of 1 at chamber.
  Goal false.`;
describe('a party of several kinds drawn out of a room', () => {
  it('comes whole, whoever stands beside it with it, and is met ready', async () => {
    const t = await Tiny.start(party, { horizon: ['inhabitants', 'canon'],
      party: [{ name: 'Odile', raceId: 'human', classId: 'warrior' }], unread: true });
    await t.play('To the back-stone — draw out what is in there');
    expect(['man', 'rats', 'moths', 'eels', 'bats'].map(g => t.where(`t__${g}`)))
      .toEqual(['t__chamber', 't__chamber', 't__chamber', 't__back', 't__back']);
    const awaited = t.world.related('awaits', 'party').map(r => r.args[1]!).sort();
    expect(awaited).toEqual(['t__man', 't__moths', 't__rats']);
  });
});
