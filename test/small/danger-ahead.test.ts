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
  Place hall "the hall" is room underground.
  Place lair "the side chamber" is room underground.
  Passage arch "the arch" is passage between hall and lair.
  ${lit ? '' : 'Initially Assert unlit(lair). Initially Assert unlit(hall).'}
  Person rats "the rats" at lair { Role "rats". Species rat. Numbers 3. Level 1. Temperament territorial. Lair lair. }
  Company party "You" of 1 at hall.
  Goal false.`;
type Fought = Record<'fought', (...a: unknown[]) => unknown>;
const sense = DangerSense as unknown as Fought, fought = sense.fought;
afterEach(() => { sense.fought = fought; });
// The rats' mark once the company has gone through the arch, and how many fights that turn played.
const into = async (lit: boolean, ahead: boolean) => {
  const t = await Tiny.start(world(lit), { horizon: ['inhabitants', 'canon'],
    party: [{ name: 'Wynn', raceId: 'human', classId: 'warrior' }] });
  // Nothing reckoned before kept: the same tiny world begun again is the same game (OR-7320), and would read it.
  DangerSense.forget();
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

// A foe two ways on is told of a step nearer (what waits past the next room), and the page's host reckons that far
// while the player reads (OR-10391). The runner had stopped at one way, so that an agent's turn, and the experience
// gate's walk, waited for fights that no one at a page waits for (OR-11924: 192 of them on one step of its walk).
describe('a band two ways on, reckoned while the agent reads', () => {
  it('is played out before the step that brings it one way on', async () => {
    const t = await Tiny.start(world(true).replace('Passage arch', `Place porch "the porch" is room underground.
      Passage door "the door" is passage between porch and hall.
      Passage arch`).replace('of 1 at hall', 'of 1 at porch'), { horizon: ['inhabitants', 'canon'],
      party: [{ name: 'Wynn', raceId: 'human', classId: 'warrior' }] });
    DangerSense.forget();
    const c = t.session.campaign, r = new Runner(t.session);
    r.said();
    expect([DangerSense.near(c, 1), DangerSense.near(c, 2)]).toEqual([[], ['t__rats']]);
    r.idle();
    const from = DangerSense.played;
    expect([DangerSense.step(c, 't__rats', 1), DangerSense.played - from]).toEqual([true, 0]);
  });
});

// Two games open in one process (a spec that walks several lives, an instrument that reads a dozen), each reckoning
// ahead a few fights at a time by turns: the forecasts kept had been one game's alone, each step of one letting go
// what the other had just played, and neither was ever done (OR-11338: three lives walked to the first deep and left
// there held a core at full load until the process ended). Each now plays its fights once, and is done.
describe('two games reckoning ahead by turns', () => {
  it('each play their fights once, and are done', async () => {
    DangerSense.forget();
    const begun = async (name: string) => (await Tiny.start(world(true).replace('Numbers 3', `Numbers ${name.length}`), {
      horizon: ['inhabitants', 'canon'], party: [{ name, raceId: 'human', classId: 'warrior' }] })).session.campaign;
    const games = [await begun('Wyn'), await begun('Hild')], alone: number[] = [];
    DangerSense.forget();
    const rats = (c: typeof games[number]) => DangerSense.near(c, 2)[0]!;
    for (const c of games) {
      const from = DangerSense.played;
      while (!DangerSense.step(c, rats(c), 3)) { /* on to its end, alone */ }
      alone.push(DangerSense.played - from);
    }
    DangerSense.forget();
    const from = DangerSense.played, most = Math.ceil(Math.max(...alone) / 3) + 1;
    let left = games;
    for (let turn = 0; left.length && turn < most; turn++) {
      left = left.filter(c => !DangerSense.step(c, rats(c), 3));
    }
    expect([left.length, DangerSense.played - from]).toEqual([0, alone[0]! + alone[1]!]);
  });
});
