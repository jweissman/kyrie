import { describe, expect, it } from 'bun:test';
import { Kindling } from '../../src/presentation/kindling';
import { Tiny } from '../support/tiny';

// The light the company goes by in its last minutes, another to hand and the gold going on into the dark, the next is
// lit first (AimRelit, OR-12836): a mage's gold went on to an ore bin by a candle with ten minutes left, a torch in the
// pack; the candle went out as the three came in, and what was there fell on them in the dark and killed them.
const cellar = `
  Place yard "the yard" is room outdoors.
  Place stair "the stair foot" is room underground.
  Place hall "the hall" is room underground.
  Passage steps "the steps" is stair between yard and stair.
  Passage arch "the arch" is path between stair and hall.
  Initially Assert unlit(stair). Initially Assert unlit(hall).
  Objective bottom when not been(party, hall) toward hall "Find the bottom.".
  Company party "You" of 1 at yard.
  Goal false.`;
const inside = async (kyr = cellar) => {
  const t = (await Tiny.start(kyr, { horizon: ['belongings', 'services', 'inhabitants'] })).follow('bottom');
  await t.perform('go(t__steps,t__stair)');
  const torch = t.screen.items.find(i => i.kind === 'torch')!;
  await t.perform(`light_item(${torch.id})`);
  return t;
};
const spend = async (t: Tiny, left: number) => {
  for (let i = 0; i < 12 && (t.screen.expedition.flame?.left ?? 0) > left; i++) { await t.perform('wait'); }
  return t;
};
const golds = (t: Tiny) => t.gold.map(a => a.label);
const told = (t: Tiny) => (t.leaf.exchange?.lines ?? []).map(l => l.text);
describe('a light in its last minutes', () => {
  it('is lit from before the gold goes on into the dark, and the page says why', async () => {
    const t = await inside();
    expect(golds(t)).toEqual(['To the hall']);
    await spend(t, 20);
    expect(golds(t)).toEqual(['To the hall']);
    expect(told(t).join(' ')).not.toContain('burns low');
    // To the minute, and told as it comes to its last ones, a page before the dark (OR-12255).
    await spend(t, 10);
    expect(t.screen.expedition.flame).toMatchObject({ kind: 'torch', left: 7 });
    expect(told(t)).toContain('Your torch burns low, with a few minutes left in it.');
    expect(t.screen.expedition.light).toContain('your torch, a few minutes left');
    expect(golds(t)).toHaveLength(1);
    expect(golds(t)[0]).toMatch(/^Light a /);
    expect(t.glance.need?.join(' ')).toBe('The torch is in its last minutes: light the next before you go on.');
    await t.perform(t.gold[0]!.command!);
    expect(golds(t)).toEqual(['To the hall']);
  });
  // An hour's torch, lit at the crypt's mouth, went out as the first prize was taken up, in three first hours of four:
  // nothing had said that it would, and what takes a minute was led to by a light with a minute left (OR-12255).
  it('is lit from before what is here is taken up, and goes out on no page with it', async () => {
    const t = await inside(cellar.replace('Company party', `Item pin "your sister's cloak-pin" is cloak_pin at stair.
      Company party`).replace(/Objective[^\n]*/, 'Objective bottom when not carries(party, pin) toward stair "Take up the pin.".'));
    const pin = t.gold.map(a => a.label);
    await spend(t, 10);
    expect(golds(t)).not.toEqual(pin);
    expect(golds(t)[0]).toMatch(/^Light a /);
    const said: string[] = [];
    while (!t.world.test({ kind: 'call', name: 'carries', args: ['party', 't__pin'] })) {
      expect(t.screen.dark).toBeFalsy();
      await t.perform(t.gold[0]!.command!);
      said.push(told(t).join(' '));
    }
    expect(said).toHaveLength(2);
    expect(said.join(' ')).not.toContain('burns low');
    expect(t.screen.dark).toBeFalsy();
  });
  // A candle lit by a warrior beside his friend's torch, she was asked to light one too.
  it('is in no last minutes while another burns beside it', async () => {
    const { expedition } = (await spend(await inside(), 10)).screen, { alight = [] } = expedition;
    expect(Kindling.failing({ expedition })).toBe(true);
    const beside = { owner: 't__party_2', kind: 'candle' as const, left: 120 };
    expect(Kindling.failing({ expedition: { ...expedition, alight: [...alight, beside] } })).toBe(false);
  });
  it('is left to go out where the gold goes out into the day', async () => {
    const t = await inside(cellar.replace('Company party', `Relation told(group).
      Objective home when been(party, stair) and not told(party) toward yard "Go up and tell them.".
      Company party`));
    t.follow('home');
    await spend(t, 10);
    expect(golds(t)).toEqual(['Up to the yard']);
  });
  // A first-level Light is ten minutes long, and is in its last minutes as soon as it is cast: a company with no other
  // was led to cast it again over each of its four, twice each, and again a room on (OR-13333).
  it('is no reason to cast a light no longer than the one that burns', async () => {
    const t = (await Tiny.start(cellar, { party: [{ name: 'Ivo', raceId: 'human', classId: 'mage' }],
      horizon: ['belongings', 'services', 'inhabitants', 'care'] })).follow('bottom');
    await t.perform('put_item(t__party_1__candle)');
    await t.perform('go(t__steps,t__stair)');
    await t.perform('field_spell(t__member_party_1,conjure_light,t__member_party_1)');
    expect(t.screen.expedition.flame).toMatchObject({ kind: 'conjured', left: 5 });
    expect(Kindling.failing(t.screen)).toBe(true);
    expect(golds(t)).toEqual(['To the hall']);
  });
  // It goes about with whoever has it: a place's page had held a row for each of the company (OR-13338).
  it('is one row by a spell, whoever of the company it may be cast on', async () => {
    const party = [['Wat', 'warrior'], ['Ivo', 'mage']].map(([name, classId]) => ({ name: name!, raceId: 'human',
      classId: classId! }));
    const t = await Tiny.start(cellar.replace('of 1 at yard', 'of 2 at yard'), { party,
      horizon: ['belongings', 'services', 'inhabitants', 'care'] });
    await t.perform('go(t__steps,t__stair)');
    expect(t.screen.party[1]!.acts.filter(a => a.light)).toHaveLength(2);
    expect(Kindling.choices(t.screen).filter(c => c.does === 'field_spell').map(c => c.label))
      .toEqual(['Ivo: cast Light on you']);
  });
});
