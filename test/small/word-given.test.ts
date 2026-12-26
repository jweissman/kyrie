import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';

// Speech has terms and authority (OR-10604): a word given binds whoever serves the one who gave it, for its term, until
// it is broken; and one who serves can give none for who they serve.
const start: typeof Tiny.start = (kyr, options = {}) =>
  Tiny.start(kyr, { horizon: ['inhabitants', 'people', 'services'], ...options });
const camp = (more = '') => `
  Place green "the green" is room outdoors.
  Place camp "the camp" is room outdoors.
  Place shaft "the shaft" is room outdoors.
  Passage lane "the lane" is path between green and camp.
  Passage plank "the plank" is path between camp and shaft.
  Company party "You" of 1 at green.
  Person clerk "Pell" at green { Role "a clerk". Ancestry human. Peaceable. Pronouns he. }
  Person foreman "Marrow" at camp { Role "a foreman". Ancestry human. Calling warrior. Level 1. Temperament territorial. Pronouns she. }
  Person sentry "Dunnock" at shaft { Role "a sentry". Ancestry human. Calling warrior. Level 1. Temperament territorial. Pronouns he. }
  Initially Assert serves(foreman, clerk). Initially Assert serves(sentry, foreman).
  Topic leave with clerk "Ask {clerk} for leave to walk the camp" when true once {
    Says "'Three hours,' says {clerk}.".
    On discuss { Assert admits(clerk, actor). Set admittedUntil(clerk, actor) to watch(clock) + 18. }
  }
  ${more}
  Goal false.`;
const lets = (t: Tiny, who: string) => t.world.test(ModuleWriter.call('tolerates', `t__${who}`, 'party'));
const fact = (t: Tiny, name: string, ...args: string[]) => t.world.test(ModuleWriter.call(name, ...args));

describe('A word given (OR-10604)', () => {
  it('binds whoever serves the giver, and whoever serves those', async () => {
    const t = await start(camp());
    expect(['foreman', 'sentry'].map(who => lets(t, who))).toEqual([false, false]);
    await t.play('Ask Pell for leave to walk the camp');
    expect(['foreman', 'sentry'].map(who => lets(t, who))).toEqual([true, true]);
    await t.play('To the camp', 'To the shaft');
    expect(fact(t, 'warned', 't__sentry', 'party')).toBe(false);
  });
  it('runs out when its time does, and they warn a stranger again', async () => {
    const t = await start(camp());
    await t.play('Ask Pell for leave to walk the camp', 'Wait until dark');
    expect(t.world.related('admits')).toEqual([]);
    expect(['foreman', 'sentry'].map(who => lets(t, who))).toEqual([false, false]);
    await t.play('To the camp');
    expect(fact(t, 'warned', 't__foreman', 'party')).toBe(true);
  });
  it('is broken by falling out with anyone it was given for', async () => {
    const t = await start(camp());
    await t.play('Ask Pell for leave to walk the camp');
    t.journey.assert('hostile', 'foreman', 'party');
    await t.play('Wait an hour');
    expect(t.world.related('underWord')).toEqual([]);
    expect(['foreman', 'sentry'].map(who => lets(t, who))).toEqual([false, false]);
  });
  // Kell had been told to let the company be and then was not, and the wait he broke off said only that something
  // changed.
  it('breaks off a wait beside one who let the company by for it alone, as it ends', async () => {
    const t = await start(camp());
    await t.play('Ask Pell for leave to walk the camp', 'To the camp', 'Wait until dark');
    expect(t.journey.latest).toMatch(/Marrow will let you be no longer|has run out/);
    expect(fact(t, 'tolerates', 't__foreman', 'party')).toBe(false);
  });
  // A lone warrior had paid the Spade-Company's foreman twelve coin for the freedom of her camp, and died of her hands
  // on the same press (OR-11547): the peace was written in the moment that their patience ran out.
  it.each([
    ['territorial', 'Pay Marrow for the freedom of the camp', `Action buy_leave(actor: group, site: place)
      "Pay {foreman} for the freedom of the camp" { Requires at(actor, site) and not tolerates(foreman, actor).
      On success { Assert admits(foreman, actor). } }`],
    ['proud', 'Pay Marrow the price named',
      'Initially Set tribute(foreman) to 3. Initially Set quantity(party, gold) to 30.'],
  ])('holds in the press that buys it of a %s one, for those who serve them too', async (temper, press, more) => {
    const t = await start(camp(more).replace('Temperament territorial', `Temperament ${temper}`)
      .replace('"Dunnock" at shaft', '"Dunnock" at camp'));
    await t.play('To the camp');
    expect(t.world.related('warned')).toHaveLength(2);
    await t.play(press);
    expect(t.world.related('assails')).toEqual([]);
    expect(['foreman', 'sentry'].map(who => lets(t, who))).toEqual([true, true]);
  });
  it('is no one\'s to give for whom they serve', async () => {
    const t = await start(camp('Initially Assert admits(sentry, party).'));
    await t.play('Wait an hour');
    expect(['foreman', 'sentry'].map(who => lets(t, who))).toEqual([false, true]);
  });
  it('is given by one talked round, for those who serve them, for a day and a night', async () => {
    for (const seed of ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']) {
      const t = await start(camp(), { seed });
      await t.play('To the camp', 'Ask Marrow to let you by');
      expect(lets(t, 'sentry')).toBe(lets(t, 'foreman'));
      if (!lets(t, 'foreman')) { continue; }
      expect(JSON.stringify(t.campaign.history.at(-1))).toContain('people will let you by too');
      expect(t.world.number(ModuleWriter.call('admittedUntil', 't__foreman', 'party'))).toBeGreaterThan(144);
      return;
    }
    throw new Error('talked round on none of eight seeds');
  });
  // Fled from or lost to, Morrow had kept his word for a company that had drawn on him (OR-11081).
  it('is ended by a blow struck at the one who gave it, and stands where the blow falls on one who only serves them', async () => {
    for (const [ways, stands] of [[['To the camp'], false], [['To the camp', 'To the shaft'], true]] as const) {
      const t = await start(camp('Initially Assert admits(foreman, party).'));
      await t.play(...ways);
      expect(fact(t, 'admits', 't__foreman', 'party')).toBe(true);
      t.journey.roll('fail');
      await t.play('Attack');
      expect(fact(t, 'admits', 't__foreman', 'party')).toBe(stands);
    }
  });
});
