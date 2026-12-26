import { expect, it } from 'bun:test';
import { ModuleCompiler, ModuleParser } from '../src/index';

// A query defined in terms of itself is refused, by its whole way round, however many others read it; and one that many
// read is gone through once (QueryCycles).
class Cycles {
  static instantiate(queries: string) {
    return new ModuleCompiler().instantiate(ModuleParser.parse(
      `Module cycles "Cycles" { Kind lamp. Relation lit(lamp). Entity wick: lamp "a wick". ${queries} }`), 'cycles');
  }
}

it('refuses a query that reads itself, through others or not', () => {
  expect(() => Cycles.instantiate('Query dark() means not dark().')).toThrow('Recursive query dark -> dark');
  expect(() => Cycles.instantiate('Query one() means two(). Query two() means lit(wick) or not three(). '
    + 'Query three() means two().')).toThrow('Recursive query one -> two -> three -> two');
});

it('takes a query read by many, each of which reads others', () => {
  const many = Array.from({ length: 24 }, (_, i) => `Query q${i + 1}() means q${i}() and q${i}().`);
  expect(Cycles.instantiate(`Query q0() means lit(wick). ${many.join(' ')}`).module.queries).toHaveLength(25);
});
