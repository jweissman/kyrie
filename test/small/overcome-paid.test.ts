import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// A band overcome without a killing pays the experience beating it would, once (OR-10662; Overcome, and the rules'
// overcome): talked round, or faced down, as it lets the company be; never again if it comes to blows after; and one
// lied to, let by for a night, or gone round, nothing. Seeds chosen for the roll each answer needs.
const kyr = `
  Place hall "the hall" is room at 0, 0.
  Place den "the den" is room at 1, 0.
  Passage arch "the arch" is doorway between hall and den taking 1 minute.
  Company party "You" of 1 at den.
  Person gang "the gang" at den { Role "two cutpurses". Ancestry human. Calling commoner. Level 1. Numbers 2.
    Temperament territorial. }`;
const start = (seed: string, rest = '') => Tiny.start(kyr + rest,
  { seed, horizon: ['inhabitants'], party: [{ name: 'Aud', raceId: 'human', classId: 'warrior', level: 4 }] });
const xp = (t: Tiny) => t.session.campaign.readout.creatures
  .find(c => c.id === t.session.campaign.readout.partyIds[0])!.state.experience;
const passed = (t: Tiny) => t.world.related('tolerates').some(r => r.args[0] === 't__gang');
const down = (t: Tiny) => t.session.campaign.readout.creatures.filter(c => /gang/.test(c.id) && !c.state.hp).length;
// The first seed on which an act comes off.
const made = async (act: string) => {
  for (let n = 0; n < 20; n++) {
    const t = await start(`o${n}`), had = xp(t);
    await t.perform(act);
    if (passed(t)) { return { t, gained: xp(t) - had }; }
  }
  throw new Error(`${act} never came off`);
};
const beaten = async () => {
  const t = await start('o0'), had = xp(t);
  await t.perform('attack(t__gang)');
  return xp(t) - had;
};
describe('a band overcome without a killing', () => {
  it('pays what beating it pays, talked round or faced down, and nothing more once it has', async () => {
    const worth = await beaten();
    expect(worth).toBeGreaterThan(0);
    for (const act of ['talk_round(t__gang)', 'face_down(t__gang)']) {
      const { t, gained } = await made(act);
      expect([act, gained]).toEqual([act, worth]);
      await t.perform('wait_hour');
      expect(xp(t) - gained).toBe(xp(await start('o0')));
    }
    const { t } = await made('talk_round(t__gang)'), had = xp(t);
    await t.perform('attack(t__gang)');
    expect(down(t)).toBeGreaterThan(0);
    expect(xp(t)).toBe(had);
  }, 60000);
  it('pays for the whole of one put to flight, the fallen and the fled, and for each of them once', async () => {
    // Two of a kind, one or both of them down as the other breaks: the same experience either way.
    const all = new Set<number>(), fell = new Set<number>();
    for (let n = 0; n < 12; n++) {
      const t = await start(`o${n}`), had = xp(t);
      await t.perform('attack(t__gang)');
      all.add(xp(t) - had); fell.add(down(t));
    }
    expect([...fell].sort()).toEqual([1, 2]);
    expect(all.size).toBe(1);
  }, 60000);
  it('is let by for its price, taken once, and pays the same', async () => {
    const t = await start('o0', ` Initially Set tribute(gang) to 6. Initially Assert setsPrice(gang). Initially Set quantity(party, gold) to 10.`);
    const had = xp(t);
    await t.perform('wait_hour');
    await t.perform('pay_tribute(t__gang)');
    expect([passed(t), t.journey.measure('quantity', 'party', 'gold')]).toEqual([true, 4]);
    expect(xp(t) - had).toBe(await beaten());
  }, 60000);
  it('pays nothing for a lie, which holds a night, nor for a band left where it stands', async () => {
    expect((await made('pass_off(t__gang)')).gained).toBe(0);
    const t = await start('o0'), had = xp(t);
    await t.perform('go(t__arch,t__hall)');
    expect(xp(t)).toBe(had);
  }, 60000);
});
