import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Glob } from 'bun';
import { MercyPhrases } from 'kyr-lang';

// The scene scripts' phrases read one way each (an external review of 3 December: phrase readings are patterns, the
// first of the library's order taken, "workable for a small library; it risks ambiguity and poor diagnostics as the
// script idioms grow"). Every act `( … )` and guard `[if … ]`, `[unless … ]` of every script is matched against
// data/rules/scene.mercy; where two phrases other than the catch-alls (`{flag}`, whose reading is any words and whose
// hole's type decides it as it is filled) read the same words, the script's meaning hangs on the library's order.
// Held, by the pair of phrases, only ever to fall: a new phrase that reads words another reads already fails here,
// naming the line, before a script changes meaning unseen. The first readings (3 December): 30 sites, placed / here 16
// (both "at"), stateOf / placed 8, gold / given 5, moves / state 1. Typed phrases (the language's next step) end them.
// A person's own file (.persona, OR-7445) is a script, its acts read alike.
const held: Record<string, number> = { 'placed / here': 16, 'stateOf / placed': 8, 'gold / given': 5, 'moves / state': 1 };
const library = MercyPhrases.library(readFileSync('data/rules/scene.mercy', 'utf8'), 'data/rules/scene.mercy');
const catchAll = new Set(['flag', 'flagged']);
const collisions = new Map<string, string[]>();
for (const file of [...new Glob('data/adventures/**/*.{scene,persona}').scanSync('.')].sort()) {
  for (const [i, line] of readFileSync(file, 'utf8').split('\n').entries()) {
    for (const m of line.matchAll(/\(([^()]+)\)|\[(if|unless) ([^\]]+)\]/g)) {
      const text = m[1] ?? m[3]!, guard = m[3] !== undefined;
      const read = library.matches(text)
        .filter(x => guard ? !x.phrase.body.trim() && !!x.phrase.needs : !!x.phrase.body.trim());
      const names = [...new Set(read.map(x => x.phrase.name))].filter(n => !catchAll.has(n));
      if (names.length > 1) {
        const pair = names.join(' / ');
        collisions.set(pair, [...collisions.get(pair) ?? [], `${file}:${i + 1} ${text}`]);
      }
    }
  }
}
describe('the scene scripts\' phrases', () => {
  it('read no words two ways but where they did, and fewer as they are told apart', () => {
    const over = [...collisions].filter(([pair, at]) => at.length > (held[pair] ?? 0))
      .map(([pair, at]) => `${pair}: ${at.length} (held ${held[pair] ?? 0}), e.g. ${at.at(-1)}`);
    expect(over).toEqual([]);
  });
});
