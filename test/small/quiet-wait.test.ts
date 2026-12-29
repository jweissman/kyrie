import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// Each probe on the kernel and the packages it reads (OR-407).
const start: typeof Tiny.start = (kyr, options = {}) => Tiny.start(kyr, { pages: true, horizon: ['care'], ...options });

// A wait told only as it ends (==, see Journey; LC-04): the same world as a wait told hour by hour, step for step, and
// the same told, with only the hours between left unnarrated. The specs that wait days in a drawn country and read
// the world after it, not the page of each hour, spend half as long on the wait. A shearing yard where the bell is
// rung in the fourth hour, the old shearer dies in the fifth, and the cart comes in at the end.
const yard = `
  Place yard "the shearing yard" is room outdoors.
  Company party "You" of 1 at yard.
  Person gaffer "the Gaffer" at yard { Role "the old shearer". Ancestry human. Peaceable. Pronouns he. }
  Event bell near gaffer when watch(clock) >= 20 "The bell is rung for the shearers.".
  Rule gaffer_dies when watch(clock) >= 26 and not dead(gaffer) { Slay gaffer. }
  Person drover "the drover" at yard { Role "a drover". Ancestry human. Peaceable. Pronouns she. }
  Event cart near drover when watch(clock) >= 56 "The wool cart comes in at the gate.".
  Observe y at yard when true "A shearing yard.".
  Goal false.`;
const wait = async (step: string) => {
  const t = await start(yard), told = await t.journey.play(step);
  return { t, told, digests: t.session.transcript.steps.map(s => s.digest) };
};
// Each wait played once, and read by whichever spec asks after it.
const waits: Record<string, ReturnType<typeof wait>> = {};
const waited = (step: string) => waits[step] ??= wait(step);

describe('a wait told only as it ends', () => {
  it('leaves the world as the wait told hour by hour does, every hour, and tells the same', async () => {
    const full = await waited('=!60'), quiet = await waited('==60');
    expect(quiet.t.journey.watch()).toBe(60);
    expect(quiet.digests).toEqual(full.digests);
    expect(quiet.told).toBe(full.told);
    expect(quiet.t.journey.holds('dead', 't__gaffer')).toBe(true);
  });
  it('narrates its last hour, and only the hours between are left untold', async () => {
    const full = await waited('=!60'), quiet = await waited('==60');
    expect(full.t.journey.page).toMatch(/bell is rung/);
    // Its hours between keep what they told as their page, their screens not built.
    expect(quiet.t.journey.taken.some(x => x.untold && x.page === x.told.trim())).toBe(true);
    expect(quiet.told).toMatch(/bell is rung/);
    expect(quiet.t.journey.taken.at(-1)!.page).toBe(full.t.journey.taken.at(-1)!.page);
    expect(quiet.t.journey.latest).toMatch(/wool cart comes in/);
    expect(full.t.journey.taken.some(x => x.untold)).toBe(false);
    expect(quiet.t.journey.taken.filter(x => !x.untold).length).toBeLessThan(full.t.journey.taken.length);
  });
  it('pages the hour the book closes in, as a wait told hour by hour pages it', async () => {
    const ended = yard.replace('Goal false.', 'Ending mourned "The Gaffer Mourned" when dead(gaffer) "They carry the Gaffer in.".\n  Goal false.');
    const run = async (step: string) => { const t = await start(ended); await t.journey.play(step); return t.journey; };
    const full = await run('=!60'), quiet = await run('==60');
    expect(quiet.watch()).toBeLessThan(40);
    expect(quiet.taken.at(-1)!.untold).toBeUndefined();
    expect(quiet.taken.at(-1)!.page).toBe(full.taken.at(-1)!.page);
  });
});
