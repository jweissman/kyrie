import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Glob } from 'bun';
import { MercyPhrases, type PhraseMatch } from 'kyr-lang';

// The scene scripts' phrases read one way each (an external review of 3 December: phrase readings are patterns, the
// first of the library's order taken, "workable for a small library; it risks ambiguity and poor diagnostics as the
// script idioms grow"). Every act `( … )` and guard `[if … ]`, `[unless … ]` of every script is matched against
// data/rules/scene.mercy; where two phrases other than the catch-alls (`{flag}`, whose reading is any words and whose
// hole's type decides it as it is filled) read the same words, the script's meaning hangs on the library's order.
// Held, by the pair of phrases, only ever to fall: a new phrase that reads words another reads already fails here,
// naming the line, before a script changes meaning unseen. The first readings (3 December): 30 sites, placed / here 16
// (both "at"), stateOf / placed 8, gold / given 5, moves / state 1. Typed phrases (the language's next step) end them.
// A person's own file (.persona, OR-7445) is a script, its acts read alike. Read as the lowering reads (below, 9
// December), placed / here, stateOf / placed and moves / state were readings no hole could take; gold / given is
// left.
const held: Record<string, number> = { 'gold / given': 5 };
const library = MercyPhrases.library(readFileSync('data/rules/scene.mercy', 'utf8'), 'data/rules/scene.mercy');
const catchAll = new Set(['flag', 'flagged']);
const collisions = new Map<string, string[]>();
// Counted as the lowering reads (SceneActs.values; OR-7834, 9 December), not as bare patterns: a reading whose holes
// the words cannot fill is never taken, so it collides with nothing. A hole of one id (a state, a flag, a kind) takes
// one word; a number, digits; a name (a person, place or thing) never holds a copula ("you are" is no mover). Before
// it, raising an adventure word for word (scripts/scene-raise) counted "rg_factor is at waterfront" as stateOf too
// (its state "at waterfront", two words) and a speaker's manner, `DYCE (not unkindly, …)`, as an act.
const named = new Set(['person', 'group', 'place', 'thing', 'string', 'thread', 'clue']);
const fills = (m: PhraseMatch): boolean => m.phrase.holes.every(h => {
  const w = m.words[h.name];
  if (w === undefined) { return MercyPhrases.given.includes(h.name) || h.type === 'clue'; }
  if (h.type === 'integer') { return /^\d+$/.test(w); }
  if (named.has(h.type)) { return h.type === 'string' || !/\b(is|are)\b/.test(w); }
  return /^[A-Za-z]\w*$/.test(w.trim());
});
for (const file of [...new Glob('data/adventures/**/*.{scene,persona}').scanSync('.')].sort()) {
  for (const [i, line] of readFileSync(file, 'utf8').split('\n').entries()) {
    // A speaker's parenthetical (`DYCE (wryly).`) is how the line is said, not an act.
    const acted = line.replace(/^[A-Z][A-Z' .-]*\s\([^()]*\)/, '');
    for (const m of acted.matchAll(/\(([^()]+)\)|\[(if|unless) ([^\]]+)\]/g)) {
      const text = m[1] ?? m[3]!, guard = m[3] !== undefined;
      const read = library.matches(text)
        .filter(x => guard ? !x.phrase.body.trim() && !!x.phrase.needs : !!x.phrase.body.trim()).filter(fills);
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
