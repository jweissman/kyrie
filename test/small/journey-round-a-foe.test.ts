import { describe, expect, it } from 'bun:test';
import { Itineraries } from '../../src/presentation/itinerary';
import { Tiny } from '../support/tiny';

// A journey over open country where something stands that has warned the company off, and is beyond it (OR-12000). On
// s8 a warrior set out for Stonekeep was stood off by a three-horn on a heath, went back a stretch, and was led to set
// out for Stonekeep again, through the same heath, round until nothing was led. The same in miniature: the heath
// between a town and a keep, the beast on it, and a longer way by the fen, or none.
const country = (fen: boolean, more = '') => `
  Place town "Holm" is settlement.
  Place green "the green" is room within town outdoors.
  Place t1 "the common" is wilderness.
  Place t2 "the heath" is wilderness.
  Place t3 "the keep's field" is wilderness.
  Place keep "Stonekeep" is settlement.
  Place gate "the keep's gate" is room within keep outdoors.
  Passage lane "the lane" is path between green and t1 taking 10 minutes.
  Passage over "the heath track" is path between t1 and t2 taking 20 minutes.
  Passage on "the field track" is path between t2 and t3 taking 20 minutes.
  Passage up "the keep road" is path between t3 and gate taking 10 minutes.
  ${fen ? `Place t4 "the fen" is wilderness.
  Passage wet "the fen path" is path between t1 and t4 taking 60 minutes.
  Passage dry "the fen's far path" is path between t4 and t3 taking 60 minutes.` : ''}
  Person horn "the three-horn" at t2 { Role "a three-horn, grazing". Species bear. Numbers 2. Level 6.
    Temperament territorial. Lair t2. }
  Company party "You" of 1 at gate. Initially Set quantity(party, gold) to 5.
  Relation asked(group). ${more}
  Objective ask when not asked(party) toward green "Ask at Holm.".
  Goal false.`;
// From Stonekeep to the common and back, by the fen where there is one, then onto the heath, where the beast warns the
// company off, and back a stretch: the way it would go to Holm from there, and what its page leads with.
const turned = async (fen: boolean, more = '') => {
  const t = (await Tiny.start(country(fen, more), { party: [{ name: 'Tam', raceId: 'human', classId: 'warrior' }],
    horizon: ['services', 'needs', 'inhabitants', 'care'] })).follow('ask');
  const out = fen ? ['the fen', 'the common', 'the fen', 'the keep.s field'] : ['the heath', 'the common'];
  await t.play(...['the keep.s field', ...out, 'the heath', 'the keep.s field'].map(p => `^To ${p}`));
  return { t, by: Itineraries.plan(t.campaign, 't__green')?.legs.map(l => l.to), gold: t.gold.map(a => a.label) };
};
describe('a journey through country something holds', () => {
  it('is laid round it, by a longer way the company knows', async () => {
    const { t, by, gold } = await turned(true);
    expect(by).toEqual(['t__t4', 't__t1', 't__green']);
    expect(gold).toEqual(['Set out for Holm']);
    await t.perform(t.gold[0]!.command!);
    expect(t.where()).toBe('t__green');
  }, 30000);
  it('is not led where no way goes round: the page says who holds it, and where to look for help', async () => {
    const { t, gold } = await turned(false);
    expect(gold).toEqual(['Enter Stonekeep']);
    expect(t.glance.continuance?.said).toContain('The heath: the three-horn are beyond it');
  }, 30000);
  it('goes straight through, once what is there lets the company be', async () => {
    const { by, gold } = await turned(true, 'Initially Assert tolerates(horn, party).');
    expect(by).toEqual(['t__t2', 't__t1', 't__green']);
    expect(gold).toEqual(['Set out for Holm']);
  }, 30000);
});
