import { describe, expect, it } from 'bun:test';
import { ModuleParser, ModuleCompiler } from 'kyr-lang';

// A rule writes only what its condition binds (the architecture review's A9, from its probe lang-compiler-gaps):
// `Rule r1 when at(ann, hall) { Assert marked(?t). }` was accepted, and kept the fact marked(?t) for ever; so was a
// variable bound only under `not`, or in one side of an `or`.
class Writes {
  static check(rule: string): void {
    const m = ModuleParser.parse(`Module w "W" { Kind thing. Kind place. Relation at(entity, place). Relation lit(thing).
      Relation marked(thing). Entity ann: thing "Ann". Entity cup: thing "a cup". Entity hall: place "the hall".
      ${rule} }`);
    new ModuleCompiler().validate(m);
  }
}
describe('a rule', () => {
  it('writes only what its condition binds', () => {
    expect(() => Writes.check('Rule r1 when at(ann, hall) { Assert marked(?t). }')).toThrow('?t');
    expect(() => Writes.check('Rule r2 when at(ann, hall) and not lit(?t) { Assert marked(?t). }')).toThrow('?t');
    expect(() => Writes.check('Rule r3 when at(?t, hall) or lit(cup) { Assert marked(?t). }')).toThrow('?t');
    expect(() => Writes.check('Rule r4 when at(?t, hall) and not marked(?t) { Assert marked(?t). }')).not.toThrow();
    expect(() => Writes.check('Rule r5 when at(?t, hall) or lit(?t) { Assert marked(?t). }')).not.toThrow();
  });
  // Taken from a place nothing asks for, it is told how to find it (OR-12780: Stallow's author was not).
  it('is told to ask what it takes back', () => {
    expect(() => Writes.check('Rule r6 when lit(cup) { Retract at(ann, ?p). }'))
      .toThrow(/writes \?p, which its condition does not bind \(ask what it takes back first, at\(ann, \?p\)/);
    expect(() => Writes.check('Rule r7 when lit(cup) and at(ann, ?p) { Retract at(ann, ?p). }')).not.toThrow();
  });
});
