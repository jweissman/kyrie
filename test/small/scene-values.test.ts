import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DeclaredLines, MercyPhrases, ModuleParser, ModuleSource, SceneLowering } from 'kyr-lang';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';

// The scene lowering's head declarations handed to the compiler as values (OR-8360, its first cut), and the pages'
// own that carry nothing of an author's words (OR-8390: a talk's beat, a predicament's once): a difficulty
// and its easing, a counter, a claim and a fact and who holds it, a flag the glossary declares, the open and done
// flags of the pages' links. Lowered as values and lowered as their Kyr (ModuleSource.asText, the differential
// harness), the module is the same fact for fact, and every line where it was: only where each declaration's
// characters begin differs, its line being empty in the text the parser reads, and where a value's place is said (its
// generator, as a world's values say theirs, where a line said its line and column: none of them has a script line).
const root = join(import.meta.dir, '../..');
const phrases = MercyPhrases.library(readFileSync(join(root, 'data/rules/scene.mercy'), 'utf8'), 'scene.mercy');
const script = ['---', 'id: cell', 'cast: moll (Moll)', 'carries: 3 matches', 'flags: freed',
  'claims: the key (Moll has the key; held by Moll, firmly)', 'facts: the ring (A ring of keys hangs on her belt; '
    + 'bears out the key)', '---', '## Glossary', 'the cell is dark: unlit(cell)', 'Moll is free: freed(you)',
  'you have a match left: matches(you) >= 1', '---', '## Places', 'THE CELL: The cell', 'THE HALL: The hall', '---',
  '## Cast', 'MOLL: Moll, a prisoner (in the cell)', '    a human warrior; she', '---',
  'SCENE THE CELL at cell', '*Straw, and a door.*',
  '* Strike a match [woodcraft against the draught 25; a match spent either way]', '    *It flares.* -> the hall',
  '* Force the door [brawn against the door 15, or 10 when Moll is free; 1 minute]', '    *It gives.* (Moll is free) -> back',
  '---', 'SCENE THE HALL at hall after the cell', '*A long hall.*', '* Wait [1 minute]', '    *Nothing.* -> back',
  // And the pages' own (OR-8390): a talk's beat, a predicament played once.
  '---', 'SCENE moll-talk at cell with moll', 'MOLL. Who are you?', 'PROTAGONIST. A friend.', 'MOLL. Prove it. (learn the_ring)',
  '---', 'SITUATION the-bars at cell once', 'The bars are loose.', '> Pull them: they give. -> the hall',
  // And a page's beats (OR-8392): an Event told by who speaks, its act and its link values; a Rule of the world's.
  '---', 'SCENE THE DOOR at hall', '*An iron door.*', '* when Moll is free:', '    MOLL. Out. (+2 gold) -> back',
  '* when you have a match left:', '    (Moll is free)', '* Knock [1 minute]', '    *A hollow sound.*'].join('\n');
const lowered = (asText: boolean): string => {
  ModuleSource.asText = asText;
  try { return SceneLowering.lower([{ file: 'cell.scene', text: script }], phrases).modules[0]!.kyr; }
  finally { ModuleSource.asText = false; }
};
const parsed = (kyr: string) => ModuleParser.parseWithin(CanonVocabulary.context(), kyr) as unknown as
  Record<string, unknown>;
// Where a declaration's characters begin (`at`), apart from its line and column.
const unplaced = (x: unknown) => JSON.stringify(x, (k, v: unknown) => k === 'at' || k === 'end' ? undefined : v);
describe('the scene lowering\'s head, as values', () => {
  it('writes no Kyr for its head, and the module is the same fact for fact as its Kyr would make it', () => {
    const values = lowered(false), text = lowered(true);
    const head = values.split('\n').filter(l => DeclaredLines.is(l.trimStart()));
    expect(head.map(l => DeclaredLines.read(l.trimStart()).kyr.split(/[ (:]/)[0]).sort()).toEqual([
      'Entity', 'Entity', 'Entity', 'Entity', 'Event', 'Initially', 'Initially', 'Initially', 'Initially',
      'Initially', 'Initially', 'Measure', 'Measure', 'Observe', 'Observe', 'Observe', 'Observe', 'Relation',
      'Relation', 'Relation', 'Relation', 'Rule', 'Rule', 'Topic']);
    expect(text.includes(DeclaredLines.mark)).toBe(false);
    expect(values.split('\n').length).toBe(text.split('\n').length);
    const [a, b] = [parsed(values), parsed(text)];
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)].filter(k => k !== 'sites'))) {
      expect([key, unplaced(a[key])]).toEqual([key, unplaced(b[key])]);
    }
    const sites = (m: Record<string, unknown>) => m.sites as { facts: unknown; spans: { generator?: string }[] };
    expect(sites(a).facts).toEqual(sites(b).facts);
    expect(sites(a).spans.filter(s => s.generator?.startsWith('scene/')).length).toBe(head.length);
    // Read for inspection, each value is its Kyr again (`kyrie scene lower`).
    expect(DeclaredLines.text(values)).toBe(text);
  });
});
