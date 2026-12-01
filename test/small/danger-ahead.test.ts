import { afterEach, describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Runner } from '../../src/cli/runner';
import { DangerSense } from '../../src/presentation/danger-sense';

// A foe a step on reckoned while the player reads (OR-4540): the fifteen fights that weigh a band first met had cost
// the turn that met it 60 to 120 ms. Played ahead (Runner.idle, the page's DangerAhead), the same fights in the same
// order, each kept by its seed and by where it is fought (the light, the ground and the laws of the band's room, as
// if the company stood there), the turn into the room plays none, and its mark is the one it is when nothing was
// played ahead; in the dark, where the fight is another, too.
const world = (lit: boolean) => `
  Place hall "the hall" is room at 0, 0 underground.
  Place lair "the side chamber" is room at 1, 0 underground.
  Passage arch "the arch" is passage between hall and lair.
  ${lit ? '' : 'Initially Assert unlit(lair). Initially Assert unlit(hall).'}
  Person rats "the rats" at lair { Role "rats". Species rat. Numbers 3. Level 1. Temperament territorial. Lair lair. }
  Company party "You" of 1 at hall.
  Goal false.`;
type Fought = Record<'fought', (...a: unknown[]) => unknown>;
const sense = DangerSense as unknown as Fought, fought = sense.fought;
afterEach(() => { sense.fought = fought; });
// Nothing reckoned before kept: another spec's band of the same ids would otherwise be read as this one.
const forget = () => {
  for (const k of ['tried', 'reckoned', 'foreseen', 'verdicts', 'under', 'wholes']) {
    ((DangerSense as unknown as Record<string, { clear(): void }>)[k]!).clear();
  }
};
// The rats' mark once the company has gone through the arch, and how many fights that turn played.
const into = async (lit: boolean, ahead: boolean) => {
  const t = await Tiny.start(world(lit), { horizon: ['inhabitants', 'canon'],
    party: [{ name: 'Wynn', raceId: 'human', classId: 'warrior' }] });
  forget();
  const r = new Runner(t.session), said = r.said(), counted = { n: 0 };
  if (ahead) { r.idle(); }
  sense.fought = (...a: unknown[]) => { counted.n++; return fought.apply(DangerSense, a); };
  const go = [...said.offer.primary, ...said.offer.rest].find(o => o.id.includes('lair'))!;
  await r.ask(JSON.stringify({ act: go.id }));
  const rats = (r as unknown as { standing: { screen: { people: { id: string; reckoning?: unknown }[] } } })
    .standing.screen.people.find(p => p.id.includes('rats'));
  return { reckoning: rats?.reckoning, fought: counted.n };
};
describe('a band a step on, reckoned while the player reads', () => {
  // A literal table, so that the feature file's names are read without running the spec (haystack).
  it.each([["lit", true], ["in the dark", false]] as const)(
    'is marked as it would be, the turn into its room playing no fight (%s)', async (_, lit) => {
      const ahead = await into(lit, true);
      const asked = await into(lit, false);
      expect(asked.reckoning).toBeDefined();
      expect(ahead.reckoning).toEqual(asked.reckoning);
      expect(asked.fought).toBeGreaterThan(0);
      expect(ahead.fought).toBe(0);
    });
});
