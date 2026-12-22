import { describe, expect, it } from 'bun:test';
import { ModuleParser, World } from 'kyr-lang';

// The pure headless interpreter starts in microseconds (OR-7494; the owner, 4 December: "the pure headless interpreter
// should start in microseconds, and the headless campaign in millis"). A world begun from a module already parsed, its
// initial facts written: measured at about 4 µs on the owner's machine (4 December), held under fifty, the slack a
// loaded CI runner's and never widened to pass. And a small module parsed afresh, its grammar loaded: about 0.4 ms,
// held under five.
class Start {
  static source(n: number): string {
    return `Module a "A" {
  Kind group. Kind place. Relation at(group, place) exclusive. Relation route(place, place). Relation been(group, place).
  Entity home: place "Home". Entity yard: place "Yard". Entity party: group "Party".
  Initially Assert at(party, home). Initially Assert route(home, yard).
  Query near(x: place, y: place) means route(x, y) or route(y, x).
  Rule seen_${n} when at(?c, ?p) and not been(?c, ?p) { Assert been(?c, ?p). }
  Goal true.
}`;
  }
  // The best of a few rounds, each the mean of many: another process on the machine only ever adds to a round (the
  // median read 6.2 ms and 6.4 under a landing's load, where it is 0.4 alone, and stopped four landings).
  static best(rounds: number, each: number, f: () => unknown): number {
    const means: number[] = [];
    for (let r = 0; r < rounds; r++) {
      const began = performance.now();
      for (let i = 0; i < each; i++) { f(); }
      means.push((performance.now() - began) / each);
    }
    return means.reduce((least, m) => Math.min(least, m));
  }
}
describe('the interpreter, headless', () => {
  it('begins a world in microseconds', () => {
    const m = ModuleParser.parse(Start.source(0));
    expect(new World(m).apply(m.initial).test({ kind: 'call', name: 'at', args: ['party', 'home'] })).toBe(true);
    const us = Start.best(5, 2000, () => new World(m).apply(m.initial)) * 1000;
    console.log(`  a world begun: ${us.toFixed(1)} µs`);
    expect(us).toBeLessThan(50);
  });
  it('parses a small module in under five milliseconds', () => {
    ModuleParser.parse(Start.source(0));
    let n = 1;
    const ms = Start.best(9, 20, () => ModuleParser.parse(Start.source(n++)));
    console.log(`  a module parsed: ${ms.toFixed(2)} ms`);
    expect(ms).toBeLessThan(5);
  });
});
