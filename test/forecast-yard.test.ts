import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { ItemCatalog } from '../src/item-catalog';
import { DangerSense } from '../src/presentation/danger-sense';
import { PlainBlows } from '../src/presentation/plain-blows';
import { ForecastCalibration, type Position } from '../src/autoplay/forecast-calibration';

// Morrow's yard bout held to the fights it forecasts (OR-10211; the careful readers, four in five of whom lost it
// under "you would likely beat Captain Morrow": careful-reader-v3-6, P50-P76, and careful-reader-v3-7, P57-P88). Two
// companies meet it: Gytha's (ToldWalk.gytha: a longsword, Aled whole) and Sibyl's, the seventh run's (a shortbow,
// Aled at twelve of fifteen after the rats), each fallen on by Morrow where its words to him fail
// (test/fixtures/forecast/talirawe-{ranger,sibyl}-yard.json, Morrow as he is made now). The game's own tactics win it
// about nine fights in ten, and plain blows, as a player who presses Attack plays it, between eight and nine; eight and
// seven until his toughness was three hit points and no armour (OR-11016), and "it could go against you" with them. The
// calibration's plain play had asked for an "attack" no fight offers and played the game's tactics instead, so both
// read alike, and the reckoning played only the tactics: Sibyl's yard was "likely". Its fights are played both ways by
// turns now (PlainBlows), and its words are true of either way to play it, and of both together. Two hundred fights
// each: of sixty the plain play's draw had swung from 45 to 63 in a hundred, where three hundred say 55 to 57.
type Kept = Omit<Position, 'catalog' | 'reckoning'>;
class Yard {
  static of(file: string): Position {
    const kept = (JSON.parse(readFileSync(`test/fixtures/forecast/${file}`, 'utf8')) as Kept[])[0]!;
    const side = (ours: boolean) => kept.encounter.participants.filter(x => (x.team === 'fighters') === ours)
      .map(x => kept.creatures.find(c => c.id === x.creatureId)!);
    return { ...kept, catalog: ItemCatalog.canon,
      reckoning: DangerSense.between(side(true), side(false), kept.encounter.options, ItemCatalog.canon) };
  }
}
describe('Morrow\'s yard bout, held to the fights it forecasts', () => {
  const yards = [Yard.of('talirawe-ranger-yard.json'), Yard.of('talirawe-sibyl-yard.json')];
  // Engaged in active time, as the page's first row begins it (OR-13041), each company beats him nine times in ten and
  // nobody is down at its end: it had been "would likely beat … but someone could fall", of the yard fought by rounds.
  // Either way of saying what nine fights in ten come to: Gytha's stands at the line between the two (DR-608);
  // or whom of them the bout itself warns of, his blows being what they are (OR-14025).
  it('counts the whole company, and says it should win, though not for nothing', () => {
    for (const yard of yards) {
      expect(yard.encounter.participants.filter(x => x.team === 'fighters').length).toBe(3);
      expect(yard.reckoning.text)
        .toMatch(/should beat Captain Morrow, though (it could go against you|not unhurt|you could go down)\./);
    }
  });
  // Each company and each way to play it by itself, two hundred fights to each: all six in one had come within a few
  // seconds of a spec's limit wherever the machine was shared.
  const plays = { whole: 'whole fights', plain: 'plain blows', mixed: 'both by turns' } as const;
  for (const yard of yards) {
    for (const play of Object.keys(plays) as (keyof typeof plays)[]) {
      it(`is true of ${plays[play]} (${yard.label})`, () => {
        expect(ForecastCalibration.read(yard, 200, play).untrue).toEqual([]);
      });
    }
  }
  it('finds a plain blow in what a fight offers', () => {
    expect(PlainBlows.of([{ ability: 'ensnare' }, { ability: 'ranged' }] as never)?.ability).toBe('ranged');
    expect(PlainBlows.of([{ ability: 'defend' }] as never)).toBeUndefined();
  });
});
