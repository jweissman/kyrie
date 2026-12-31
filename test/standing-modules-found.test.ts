import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../src/world/world-assembler';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { Journey } from '../src/session/journey';
import { ScreenModel } from '../src/ui/screen-model';
import { Placed } from './support/placed';
import { MapPlay } from './support/map-play';
import { Kept } from './support/kept';

// The three standing deep modules (the Numbered House, the Bound Howe, the Silent Lord) in a country that holds all
// three. A blind playtest (seed kahitude, ~100 steps) never found the House or the howe: they were told only in the
// town nearest each, which a company starting in the first town has no reason to visit. Each is now told in the first
// town (s1, the largest), and each is set out for from the map by the page's own card. The first day says nothing of
// any of them (the first hour is not buried), and no module is told by the same mouth as another.
// What the country's draw may change is where each is told: that the first town is one of its tellers is read of seven
// countries as drawn. What a telling comes to (the days, the innkeeper's word, the map's card) is the modules' own,
// the same wherever they are laid, and is played on two: kahitude, where the playtest was, and a1.
const drawn = ['b2', 'thorn', 'c3', 'd4', 'kite'], seeds = ['kahitude', 'a1'];
// Each seed is drawn once in the file, and its first three days played once: the map's cards are pressed by the company
// the first town has told, resumed from where the first case left it (see Kept), where each case had drawn the
// country and waited the two days again. What is read after the wait is what the company knows and what the page leads
// with, not what each hour said: the wait is told only as it ends (==).
const start = (seed: string) => Kept.drawn(seed, { origin: 'debt',
  party: [{ name: 'Mira', raceId: 'human', classId: 'warrior' }] });
const told = async (seed: string): Promise<Journey> => {
  const k = await start(seed);
  const j = await k.play('>s1_taproom', '>s1_green', '==day 3 09:00', '>s1_taproom', '>s1_green');
  Placed.at(j, j.campaign.world.one('at', 'region__s1_innkeeper')!);
  await j.play('Ask .* about the crier');
  return j;
};
const facts = { house: 'arcology__rumour', howe: 'howe__ridge_told', keep: 'keep__lord_unseen' };
const known = (j: Journey) => Object.fromEntries(Object.entries(facts).map(([k, f]) => [k, Placed.holds(j, 'knows', 'party', f)]));

// Where each is told in a country as drawn: all three in the first town, whatever else tells them.
const tellers = async (seed: string) => {
  const w = await WorldAssembler.assemble(seed, NodeBundleSource.shared, {});
  const bound = (s: string) => w.report.placements.find(x => x.scenario === s)!.bindings;
  expect([bound('silent-lord').home, bound('arcology').first, bound('bound-howe').first]).toEqual(['s1', 's1', 's1']);
  return bound;
};

describe('the three deep modules are found from the first town', () => {
  for (const seed of drawn) {
    it(`have the first town for one of their tellers in ${seed}`, async () => { await tellers(seed); }, 120000);
  }
  for (const seed of seeds) {
    it(`says nothing of them on the first day, then tells all three by the third, in ${seed}`, async () => {
      const bound = await tellers(seed);
      const k = await start(seed);
      // Day 1: only what the region itself says; the near town (when it is the first town) may tell its own.
      const first = known(await k.play('>s1_taproom', '>s1_green'));
      if (bound('arcology').town !== 's1') { expect(first.house).toBe(false); }
      if (bound('bound-howe').town !== 's1') { expect(first.howe).toBe(false); }
      expect(first.keep).toBe(false);
      const j = await k.play('==day 3 09:00', '>s1_taproom', '>s1_green');
      expect(known(j)).toEqual({ house: true, howe: true, keep: false });
      Placed.at(j, j.campaign.world.one('at', 'region__s1_innkeeper')!);
      await j.play('Ask .* about the crier');
      expect(known(j)).toEqual({ house: true, howe: true, keep: true });
      const aims = ScreenModel.build(j.campaign).objectives.join(' ');
      expect(aims).toMatch(/bends round a hill with nothing in it/);
      expect(aims).toMatch(/salvage crew is digging/);
      expect(aims).toMatch(/crier in the castellan's colours/);
    }, 400000);

    it(`is walked to from the first town by the map’s own card, each in turn, in ${seed}`, async () => {
      const w = await WorldAssembler.assemble(seed, NodeBundleSource.shared, {});
      const site = (s: string, role: string) => `region__${w.report.placements.find(x => x.scenario === s)!.bindings[role]}`;
      const j = await told(seed);
      expect(known(j)).toEqual({ house: true, howe: true, keep: true });
      for (const [scenario, role] of [['arcology', 'works'], ['bound-howe', 'howe'], ['silent-lord', 'keep']] as const) {
        const f = MapPlay.fork(j, seed, 'debt');
        const to = site(scenario, role);
        expect(await MapPlay.press(f, to)).toEqual({ to, arrived: true });
        expect(MapPlay.at(f)).toBe(to);
      }
    }, 600000);
  }
});
