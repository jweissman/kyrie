import { expect, it } from 'bun:test';
import { ExpressionWalk, ModuleCompiler, ModuleParser, type Predicate } from '../src/index';

// A query defined in terms of itself is refused, by its whole way round, however many others read it; and one that many
// read is gone through once (QueryCycles). And one that compares what nothing in it binds is refused as a rule is.
class Cycles {
  static instantiate(queries: string) {
    return new ModuleCompiler().instantiate(ModuleParser.parse(
      `Module cycles "Cycles" { Kind lamp. Relation lit(lamp). Measure oil(lamp). Entity wick: lamp "a wick". ${queries} }`), 'cycles');
  }
  static rule(when: string) { return this.instantiate(`Rule r when ${when} { Assert lit(wick). }`); }
  static asks(when: string) { return ExpressionWalk.asks(ModuleParser.predicate(when)); }
  static query(when: string) { return this.instantiate(`Query q() means ${when}.`); }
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

// A Query that asked itself inside a count had compiled, and overflowed the stack when it was asked (OR-11553).
it('refuses one that reads itself in a count or a sum, by the names it goes round by', () => {
  for (const [body, round] of [['count(loop()) >= 1', 'loop -> loop'], ['1 + count(lit(?l) and not loop()) > 2',
    'loop -> loop'], ['count(by(wick)) == 0', 'loop -> by -> loop']] as const) {
    expect(() => Cycles.instantiate(`Query loop() means ${body}. Query by(l: lamp) means lit(l) and loop().`), body)
      .toThrow(`Recursive query ${round}`);
  }
});

// The same condition, a rule's and a Query's: one that compares an unknown nothing binds never holds, and had been
// refused in a rule and let through under a name (OR-11554).
it('refuses an unknown nothing binds in a Query as in a rule, in the same words', () => {
  const loose = 'which nothing in its condition binds';
  for (const when of ['oil(?x) >= 1', 'not oil(?x) >= 1', 'oil(?x) + 1 >= 2', 'not lit(?x) and oil(?x) >= 1',
    'count(lit(?x)) >= 1 and oil(?x) >= 1', 'count(lit(?y) and oil(?x) > 1) >= 1']) {
    expect(() => Cycles.rule(when), when).toThrow(`Rule r compares ?x, ${loose}`);
    expect(() => Cycles.query(when), when).toThrow(`Query q compares ?x, ${loose}`);
  }
  // Bound beside it, or around it; and what a not or a count finds serves inside it.
  for (const when of ['lit(?x) and oil(?x) >= 1', 'lit(?x) and count(lit(?y) and oil(?x) > oil(?y)) >= 1',
    'not (lit(?x) and oil(?x) >= 1)', 'count(lit(?x) and oil(?x) >= 1) >= 1']) {
    expect(() => [Cycles.rule(when), Cycles.query(when)], when).not.toThrow();
  }
});

it('says so where it meets a kind of expression it does not know', () => {
  expect(() => ExpressionWalk.asks({ kind: 'xor' } as unknown as Predicate)).toThrow('does not know the kind "xor"');
});

// A reader that asks what must hold with a fact, or what turns on how many there are (OR-13906).
it('says on which side of an or a thing is asked, whether it is counted, and each way the whole may hold', () => {
  const either = Cycles.asks('lit(?a) and (lit(?b) or (lit(?c) and (lit(?d) or not lit(?e))))');
  expect(either.map(a => a.either.map(s => s.right))).toEqual([[], [false], [true], [true, false], [true, true]]);
  expect(ExpressionWalk.ways(either).map(w => w.map(a => a.call.args[0]).join(' ')).sort()).toEqual(['?a ?b', '?a ?c ?d', '?a ?c ?e']);
  expect(ExpressionWalk.ways(either, 2).map(w => w.map(a => a.call.args[0]))).toEqual([['?a']]);
  expect(ExpressionWalk.ways([])).toEqual([[]]);
  const [one, some, number] = Cycles.asks('not lit(?a) and count(lit(?l)) > 2 and oil(?a) > 1');
  expect([one, some, number].map(a => [a!.as, a!.within.length, a!.counted])).toEqual([['fact', 1, undefined],
    ['fact', 1, true], ['number', 0, undefined]]);
});
