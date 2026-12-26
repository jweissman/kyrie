import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import * as ohm from 'ohm-js';
import { Grammars } from 'kyr-lang';

// Ohm's matching made to try less (QuickMatch): the same recipe matched as ohm alone matches it reads each text into
// the same nodes over the same spans, stops where it stopped on a text broken off, and says the same of it.
class Nodes {
  static readonly plain = (ohm as unknown as { makeRecipe(r: unknown): ohm.Grammar })
    .makeRecipe(JSON.parse(readFileSync('packages/kyr-lang/src/KyrQuick.recipe.json', 'utf8')));
  static of(grammar: ohm.Grammar): (m: ohm.MatchResult) => string {
    const all = (c: ohm.Node[]) => c.map(x => (x as unknown as { said(): string }).said()).join(',');
    const s = grammar.createSemantics().addOperation<string>('said', {
      _nonterminal(this: ohm.Node, ...c: ohm.Node[]) { return `${Nodes.at(this)}(${all(c)})`; },
      _terminal(this: ohm.Node) { return Nodes.at(this); },
      _iter(this: ohm.Node, ...c: ohm.Node[]) { return `${Nodes.at(this)}[${all(c)}]`; },
    });
    return m => (s(m) as unknown as { said(): string }).said();
  }
  // Why a text was refused, and where (none where it was read).
  static why(m: ohm.MatchResult): string | undefined {
    return m.failed() ? `${m.getRightmostFailurePosition()} ${m.message}` : undefined;
  }
  static at(n: ohm.Node): string { return `${n.ctorName}@${n.source.startIdx}-${n.source.endIdx}`; }
}

describe('QuickMatch', () => {
  const plain = Nodes.of(Nodes.plain), quick = Nodes.of(Grammars.quick);
  const both = (text: string, rule?: string) =>
    [Nodes.plain.match(text, rule), Grammars.quick.match(text, rule)] as const;
  const read = (f: string) => readFileSync(`data/rules/${f}.kyr`, 'utf8');
  it('reads the shared rules into the nodes ohm alone does', () => {
    for (const f of ['core', 'elements', 'care', 'bonds'].map(read)) {
      const [a, b] = both(f);
      expect([a.succeeded(), quick(b) === plain(a)]).toEqual([true, true]);
    }
  });
  it('reads a text with comments, blank lines and a character beyond the first plane so too', () => {
    const text = '// a note\n\nModule m "M" { // what it holds\n\n  // a yard\tand its dragon\n\tPlace yard "a 🐉 yard" is\n'
      + '    room outdoors. // the end\n  Goal not dead(a) or (sum(b) >= 2 and true).}\n// after';
    const [a, b] = both(text);
    expect([a.succeeded(), quick(b)]).toEqual([true, plain(a)]);
  });
  it('stops where ohm alone does on a text broken off, and says the same of it', () => {
    const text = read('elements');
    for (const at of [9, 200, 1111, 1500, 2222, text.length - 3]) {
      const [a, b] = both(text.slice(0, at)).map(m => Nodes.why(m));
      expect([a !== undefined, b]).toEqual([true, a]);
    }
    const [a, b] = both('at(party, yard) and / not dead(a)', 'Predicate').map(m => Nodes.why(m));
    expect([a !== undefined, b]).toEqual([true, a]);
  });
});
