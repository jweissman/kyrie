import { afterEach, describe, expect, it, mock, spyOn } from 'bun:test';
import { DangerSense } from '../../src/presentation/danger-sense';
import { Outmatched } from '../../src/presentation/outmatched';
import { Undertakings } from '../../src/presentation/undertakings';
import { Tiny } from '../support/tiny';

// Which of a contested opening's aims leads, where the first it holds is beside a fight beyond the company
// (Outmatched.contested, OR-13141). In the wheel cellar of the mill, Aled let out, the gear lay in a heap by the door
// and Kell stood by it, who minds nobody at it. Reckoned beyond the two of them, he had the gold go by the gear, up
// through the whole mill, into the wet pen and out again, and down to the cellar for it last: thirty minutes and six
// rooms more.
const mill = (gear: string, minds = false) => `
  Place mill "the mill" is site.
  Place cellar "the cellar" is room within mill indoors.
  Place floor "the grinding floor" is room within mill indoors.
  Passage ladder "the ladder" is path between cellar and floor.
  Person kell "Kell" at cellar { Role "a hired man". Species human. Temperament territorial. }
  ${minds ? '' : 'Initially Assert tolerates(kell, party).'}
  Relation geared(group). Relation climbed(group).
  Objective gear when not geared(party) toward ${gear} "Take back what is yours.".
  Objective up when not climbed(party) toward floor "Go up.".
  Company party "You" of 2 at cellar.
  Goal false.`;
const people = ['Aud', 'Aled'].map(name => ({ name, raceId: 'human' as const, classId: 'warrior' as const }));
// Put back after each: the small lane runs many specs in one process.
afterEach(() => { mock.restore(); });
const leads = async (kyr: string, party = people, walk: string[] = []) => {
  const t = await Tiny.start(kyr, { horizon: ['inhabitants', 'conflict'], party });
  if (walk.length) { await t.play(...walk); }
  spyOn(DangerSense, 'beyond').mockReturnValue(true);
  return Outmatched.contested(t.campaign, Undertakings.held(t.campaign))?.id;
};
describe('the first of a contested opening\'s aims', () => {
  it('leads beside someone beyond the company who minds nobody at it', async () => {
    expect(await leads(mill('cellar'))).toBe('t__gear');
  });
  it('gives way to the next where he would fall on them, where it names him, or where he is somewhere else', async () => {
    expect(await leads(mill('cellar', true))).toBe('t__up');
    expect(await leads(mill('kell'))).toBe('t__up');
    expect(await leads(mill('cellar'), people, ['To the grinding floor'])).toBe('t__up');
  });
  it('gives way to the next for one alone, whose first need is a friend', async () => {
    expect(await leads(mill('cellar').replace('of 2 at', 'of 1 at'), people.slice(0, 1))).toBe('t__up');
  });
});
