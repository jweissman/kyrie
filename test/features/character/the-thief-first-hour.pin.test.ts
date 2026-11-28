import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { DeepRooms } from '../../../src/world/deep/deep-rooms';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › The thief's first hour (the owner, 28
// November, "really dialing things back": a human of four callings; register OR-2090). In the reference game's barrow
// the first rooms keep a riddle casket and a chest that opens to marks pressed in an order (data/generation/deep/
// rooms.kyrt). A thief's hands open either without the answer: a try at the catch, by lockwork, a while and one try,
// and missed, the casket breathes cold and the chest's marks spring back (OR-2093: the thief's locks had never come up
// in the first hour, the barrow holding no lock a thief could pick). A warrior is offered no such try. Each as the deep
// sites write it, in a fragment.
const room = (id: string) => `Place ${id} "the light-box" is room at 0, 0.`;
const casket = [
  room('v'),
  ...DeepRooms.section('casket', { id: 'v_casket', room: 'v', breath: '1d4', question: 'What has a mouth and never eats?',
    row: 'words' }),
  ...DeepRooms.section('right', { id: 'v_casket', room: 'v', n: '0', word: 'River', unit: 'word' }),
  ...DeepRooms.section('wrong', { id: 'v_casket', room: 'v', n: '1', word: 'Wolf', unit: 'word' }),
  'Company party "You" of 1 at v.', 'Goal false.',
].join('\n');
const as = (classId: string) => [{ name: 'Aud', raceId: 'human', classId }];
const state = (t: Tiny) => t.world.related('state').find(f => f.args[0] === 't__v_casket')?.args[1];
const catchOf = (t: Tiny) => t.journey.choices().map(c => c.label).filter(l => /^Feel along the casket's lid/.test(l));
describe('Character › The thief\'s first hour', () => {
  it('opens the barrow\'s riddle casket by its catch, a thief\'s one try, without the answer', async () => {
    const t = await Tiny.start(casket, { party: as('thief'), horizon: ['probing'] });
    expect(catchOf(t)).toHaveLength(1);
    t.journey.roll('pass');
    await t.play("Feel along the casket's lid for the catch");
    expect(state(t)).toBe('t__open');
    expect(t.campaign.history.at(-1)?.response).toContain('a catch no word was needed for');
  });
  it('is breathed on and may not try again when the catch will not turn; a warrior has no such try', async () => {
    const t = await Tiny.start(casket, { party: as('thief'), horizon: ['probing'] });
    t.journey.roll('fail');
    await t.play("Feel along the casket's lid for the catch");
    expect(state(t)).toBe('t__sealed');
    expect(catchOf(t)).toEqual([]);
    const w = await Tiny.start(casket, { party: as('warrior'), horizon: ['probing'] });
    expect(catchOf(w)).toEqual([]);
  });
});
