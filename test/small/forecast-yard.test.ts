import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { ItemCatalog } from '../../src/item-catalog';
import { DangerSense } from '../../src/presentation/danger-sense';
import { ForecastCalibration, type Position } from '../../src/autoplay/forecast-calibration';

// Morrow's yard bout held to the fights it forecasts (OR-10211; the careful readers, three in four of whom lost it
// under "you would likely beat Captain Morrow": careful-reader-v3-6, P50-P76). The yard as the careful reader's ranger
// meets it (ToldWalk.gytha: through the oubliette, the rats fought, Wenna and Aled freed, up into the yard), Morrow
// falling on the company where its words to him fail (test/fixtures/forecast/talirawe-ranger-yard.json). Every one of
// the company fights in it (Wenna, unhurt at its end, among them); the bout is won some 79 fights in 100 by the game's
// own tactics and 74 by plain blows, across the line "likely" turns on. It is said now by the worse side of its doubt
// (ReckonSample.doubt), and its words are true of both ways to play it (ForecastCalibration's plain blows).
type Kept = Omit<Position, 'catalog' | 'reckoning'>;
describe('Morrow\'s yard bout, held to the fights it forecasts', () => {
  const kept = (JSON.parse(readFileSync('test/fixtures/forecast/talirawe-ranger-yard.json', 'utf8')) as Kept[])[0]!;
  const side = (ours: boolean) => kept.encounter.participants.filter(x => (x.team === 'fighters') === ours)
    .map(x => kept.creatures.find(c => c.id === x.creatureId)!);
  const yard: Position = { ...kept, catalog: ItemCatalog.canon,
    reckoning: DangerSense.between(side(true), side(false), kept.encounter.options, ItemCatalog.canon) };
  it('counts the whole company, and says the bout could go against it', () => {
    expect(side(true).length).toBe(3);
    expect(yard.reckoning.text).toMatch(/could beat Captain Morrow, but it could go against you/);
  });
  it('is true of whole fights and of plain blows alike', () => {
    for (const play of ['whole', 'plain'] as const) { expect(ForecastCalibration.read(yard, 100, play).untrue).toEqual([]); }
  });
});
