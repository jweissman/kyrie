import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Voice } from '../../src/narrative/voice';

// Each probe on the kernel and the packages it reads (OR-407).
const start: typeof Tiny.start = (kyr, options = {}) => Tiny.start(kyr, { pages: true, horizon: ['inhabitants'], ...options });

// What is said is said by whoever is there, one or many: a lone grave-robber spoken to had been told in a band's
// words, "'We want no trouble,' one of him says" (round 12, B: T24-19). How many speak is part of the moment (number),
// and a line of one of them is never said of one alone (Voice.fits).
const graves = (numbers: string) => `
  Place yard "the churchyard" is room at 0, 0 outdoors.
  Company party "You" of 1 at yard.
  Person robbers "${numbers ? 'three grave-robbers' : 'a grave-robber'}" at yard {
    Role "a man with a candle and a spade". Ancestry human. Temperament defensive. Pronouns ${numbers ? 'they' : 'he'}.
    ${numbers} }
  Observe y at yard when true "Leaning stones, and a candle among them.".
  Goal false.`;
const said = (t: Tiny) => t.journey.taken.at(-1)!.page;

describe('one, or many, spoken to', () => {
  it('is spoken of as one when alone, and as one of many in a band', async () => {
    const one = await start(graves(''));
    await one.play('^Talk to');
    expect(said(one)).toContain('want no trouble');
    expect(said(one)).not.toMatch(/one of (him|her|it)\b/);
    const band = await start(graves('Numbers 3.'));
    await band.play('^Talk to');
    expect(said(band)).toMatch(/one of them says/);
  });
  it('allows a beast a deed but no speech, regardless of the words used', () => {
    for (const text of ['Run!', '‘Run!’', '{Actor} nods. ‘Run!’']) {
      const line = { id: 'join', text };
      expect(Voice.fits({ ...line, speech: true }, false, true)).toBe(false);
      expect(Voice.fits(line, false, true)).toBe(true);
      expect(Voice.fits({ ...line, speech: true }, false)).toBe(true);
    }
    expect(Voice.table('join')!.lines.find(l => l.id === 'join.kin.1')?.speech).toBe(true);
  });
  it('has no line of one of them that would be chosen for one alone', () => {
    const ofMany = Voice.tables.flatMap(t => t.lines).filter(l => Voice.ofMany(l));
    expect(ofMany.length).toBeGreaterThan(0);
    expect(ofMany.filter(l => Voice.fits(l, false)).map(l => l.id)).toEqual([]);
  });
});
