import { describe, expect, it } from 'bun:test';
import { City, Q } from './support/quittance';
import type { Journey } from '../src/session/journey';

// Pip's Tin (pt_): a coal in a tin, going out by the end of the third day; to sit with it, to say the words, to carry
// it where a fire will love it (with the child's leave, or without), and the name it is to be given. Every resolution.
const gap = ['^To the foot of the outer wall', 'Pay the gap boys', '^To Salt Lane'];
const stair = [...gap, '^Into the tenement'];
const learn = ['Talk to Pip', 'Take your leave', 'the tin: Examine', 'Talk to Hester', 'why she calls it a lent coal', 'how long the coal has',
  'where else it could be kept', 'Take your leave'];
const nameGran = ['Talk to Hester', 'what the coal wants', 'Say that it is called for Hester', 'Take your leave'];
const namePip = ['Talk to Hester', 'what the coal wants', 'Say that it is called for Pip', 'Take your leave'];
const nameNone = ['Talk to Hester', 'what the coal wants', 'Say that it is not yours to name', 'Take your leave'];
const has = (j: Journey, rel: string) => City.has(j, rel, 'party');
const tin = (j: Journey, s: string) => City.state(j, 'pt_tin', s);
const dies = (j: Journey) => j.measure(Q('pt_dies_at'), Q('pt_pip'));
const coals = (j: Journey) => j.measure('quantity', 'party', 'coal');

describe("Pip's Tin", () => {

  it('names it for Pip, or for Gran, or declines: exactly one of three is written', async () => {
    for (const [steps, which] of [[namePip, 'coalNamedPip'], [nameGran, 'coalNamedGran'], [nameNone, 'coalNamedNone']] as const) {
      const j = await City.start();
      await j.play(...stair, ...learn, ...steps);
      for (const w of ['coalNamedPip', 'coalNamedGran', 'coalNamedNone']) { expect(j.holds(Q(w), 'party')).toBe(w === which); }
      expect(j.offers('Say that it is called')).toBe(false);             // a name is given once
    }
  }, 180000);

  it('says the old words over it (if it can), which buys a day and no more', async () => {
    const j = await City.start('quittance');
    await j.play(...stair, ...learn, 'Say over the tin');
    expect(has(j, 'pt_rite_done')).toBe(true);
    expect(dies(j)).toBe(384 + 144);
    await j.play('=day 4 09:00');
    expect(has(j, 'pt_lost')).toBe(false);                               // past the end of the third day, and still red
    expect(tin(j, 'low') || tin(j, 'lit')).toBe(true);
    await j.play('=day 5 01:00');
    expect(tin(j, 'out')).toBe(true);                                    // a day was all the words bought
    expect(has(j, 'pt_lost')).toBe(true);
  }, 120000);

});

describe("Pip's Tin: carrying it", () => {
  // ── Carrying it ────────────────────────────────────────────────────────────────────────────────────────
  const talked = (seed: string) => async () => {
    const j = await City.start(seed);
    await j.play(...stair, ...learn, 'Sit down on the boards');
    return j;
  };

  it('carries it to the Gasworks furnace, which feeds it for ever and writes it in the Company\'s book', async () => {
    const j = await talked('a')();
    const gasco = City.regard(j, 'gasco');
    await j.play(...namePip, 'Take up the tin', '>' + Q('retort_house'), 'Feed Pip.s coal into a retort-house furnace');
    expect(has(j, 'pt_kept_gas')).toBe(true);
    expect(j.holds(Q('coalSource'), Q('retort_house'))).toBe(true);
    expect(City.regard(j, 'gasco')).toBe(gasco + 1);
    expect(City.regard(j, 'wardsfolk')).toBe(0);                         // the Wards do not forgive a coal sold to the Company
    expect(j.holds(Q('pm_slighted_wards'), 'party')).toBe(true);
  }, 120000);

});

describe("Pip's Tin: the Night", () => {
  // ── The Night: her coal, or her word, and not both ─────────────────────────────────────────────────────
  const trusted = async () => {
    const j = await City.start();
    await j.play(...stair, ...learn, 'Talk to Pip', 'what she does when', 'Take your leave', ...namePip, '=19:00', 'Sit up with the coal');
    return j;
  };
  it('on the sixth day she offers her coal for the Night, and the company may take it', async () => {
    const j = await trusted();
    expect(has(j, 'pt_trusted')).toBe(true);
    await j.play('=day 5 12:00');
    expect(j.offers('Ask Pip whether she would give her coal')).toBe(false);   // not before the sixth day
    await j.play('=day 7 09:00', 'Talk to Pip', 'Ask Pip whether she would give her coal');
    expect(j.offers('Accept Pip')).toBe(true);
    const regard = City.regard(j, 'wardsfolk');
    await j.play('Accept Pip');
    expect(coals(j)).toBe(1);
    expect(has(j, 'pt_gifted')).toBe(true);
    expect(tin(j, 'out')).toBe(true);                                    // her hearth is bare until the Return
    expect(City.regard(j, 'wardsfolk')).toBe(regard + 1);
    expect(j.offers('Ask Pip whether she would say')).toBe(false);       // she has nothing left to give the Five
  }, 180000);

});
