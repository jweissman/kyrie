import { describe, expect, it } from 'bun:test';
import { ModuleParser, ModuleSource, ModuleWriter, type Predicate } from 'kyr-lang';

// An Observe a generator declares as a value has its Kyr written from it (ModuleSource.observed, OR-2155: the
// generator writes no Kyr of its own), in brackets only where they are needed, and that Kyr parses to the value.
describe('an Observe\'s Kyr written from its value', () => {
  const not: Predicate = { kind: 'not', value: ModuleWriter.call('dark') };
  const season: Predicate = { kind: 'compare', left: ModuleWriter.call('season', 'clock'), right: ModuleWriter.number(2),
    operator: '==' };
  const or: Predicate = { kind: 'or', left: ModuleWriter.call('lit', 'yard'), right: ModuleWriter.call('day') };
  const cases: [Predicate, string][] = [
    [ModuleSource.all(ModuleWriter.call('state', 'sky', 'weather_rain'), not), 'state(sky, weather_rain) and not dark()'],
    [ModuleSource.all(not, season), 'not dark() and season(clock) == 2'],
    [ModuleSource.all(ModuleWriter.call('a'), or), 'a() and (lit(yard) or day())'],
    [{ kind: 'and', left: ModuleSource.all(ModuleWriter.call('a'), ModuleWriter.call('b')), right: ModuleWriter.call('c') }, '(a() and b()) and c()'],
    [{ kind: 'not', value: or }, 'not (lit(yard) or day())']];
  it('writes each condition as it is written', () => {
    expect(cases.map(([p]) => ModuleSource.condition(p))).toEqual(cases.map(([, kyr]) => kyr));
  });
  it('parses back to the value', () => {
    for (const [when] of cases) {
      const o = { id: 'o', place: 'yard', when, text: 'It "rains".', aspect: 'weather' as const };
      const kyr = ModuleSource.read(ModuleSource.observed(o, { generator: 'test', construct: 'Observe' })).kyr;
      const m = ModuleParser.parse(`Module t "t" {\n  Place yard "the yard" is room at 0, 0 outdoors.\n${kyr}\n}`);
      expect(m.observations?.[0]).toMatchObject(o);
    }
  });
});
