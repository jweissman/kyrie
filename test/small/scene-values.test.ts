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
const script = ['---', 'id: cell', 'cast: moll (Moll)', 'things: lamp (the lamp)', 'carries: 3 matches', 'flags: freed',
  'claims: the key (Moll has the key; held by Moll, firmly)', 'facts: the ring (A ring of keys hangs on her belt; '
    + 'bears out the key)', '---', '## Glossary', 'the cell is dark: unlit(cell)', 'Moll is free: freed(you)',
  // A condition defined of whoever it asks of (OR-8434), read by a phrase by its name.
  'held(you): at(you, cell) and not freed(you)', 'you are held: held(you)',
  'you have a match left: matches(you) >= 1', '---', '## Places', 'THE CELL: The cell', 'THE HALL: The hall', '---',
  '## Things', 'THE LAMP: the lamp (in the cell)', '    lit: It burns.', '    out: It is cold.', '---',
  '## Cast', 'MOLL: Moll, a prisoner (in the cell)', '    a human warrior; she', '---',
  'SCENE THE CELL at cell', '*Straw, and a door.*',
  '* Strike a match [woodcraft against the draught 25; a match spent either way]', '    *It flares.* -> the hall',
  '* Force the door [brawn against the door 15, or 10 when Moll is free; 1 minute]', '    *It gives.* (Moll is free) -> back',
  '---', 'SCENE THE HALL at hall after the cell', '*A long hall.*', '* Wait [1 minute]', '    *Nothing.* -> back',
  // Waited until night, by a phrase that says what breaks it off.
  '* Sit until night', '    *It gets dark.* (wait until nine at night) (Moll is free)',
  // And the pages' own (OR-8390): a talk's beat, a predicament played once.
  '---', 'SCENE moll-talk at cell with moll', 'MOLL. Who are you?', 'PROTAGONIST. A friend.', 'MOLL. Prove it. (learn the_ring)',
  '---', 'SITUATION the-bars at cell once', 'The bars are loose.', '> Pull them: they give. -> the hall',
  // And a page's beats (OR-8392): an Event told by who speaks, its act and its link values; a Rule of the world's.
  '---', 'SCENE THE DOOR at hall', '*An iron door.*', '* when Moll is free:', '    MOLL. Out. (+2 gold) -> back',
  '* when you have a match left:', '    (Moll is free)', '* Knock [1 minute]', '    *A hollow sound.*',
  // And a choice with every part the dialect gives one (OR-8394): its speaker, its cost, its press, once, its time.
  '* Shout for the guard [once; speaker moll; press hold; 10 minutes; cost: The guard may not be kind.]',
  '    MOLL. Guard! (+1 gold) -> back',
  // And a predicament's choices (OR-8395): one with someone, a check its phrase puts, and what a failure tells.
  '---', 'SITUATION the-lock at cell with moll', 'A lock, rusted.', '> Ask Moll to pick it: She tries. (check lockwork lock)',
  'OTHERWISE:', '*It holds.*', '> Leave it -> the hall', '> Wait it out', 'LATER.', '*Footsteps go by.*',
  // And the rules a page tells by (OR-8396): a talk's opening, an EVENT page heard where it holds, once.
  '---', 'SCENE ask-moll at cell with moll', 'MOLL. You again.', 'PROTAGONIST. Me again.', 'MOLL. Sit.',
  '---', 'EVENT the-bell at cell once when the cell is dark', '*A bell, far off.* (Moll is free) (+1 gold)',
  // And a question of theirs with the answers to it, one of which closes it (OR-11080).
  '---', 'SCENE moll-asks with moll', '> [id moll_who] [asks] Who you are', 'MOLL. And you are?',
  '> [id moll_none] [answers moll_who] Say nothing', 'MOLL. Suit yourself.'].join('\n');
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
    expect(head.map(l => DeclaredLines.kyr(DeclaredLines.read(l.trimStart())).split(/[ (:]/)[0]).sort()).toEqual([
      'Action', 'Action', 'Action', 'Action', 'Action', 'Action', 'Action', 'Action', 'Action', 'Action', 'Action', 'Action',
      'Entity', 'Entity', 'Entity', 'Entity', 'Event', 'Initially', 'Initially', 'Initially', 'Initially',
      'Initially', 'Initially', 'Measure', 'Measure', 'Measure', 'Observe', 'Observe', 'Observe', 'Observe',
      'Observe', 'Person', 'Place', 'Place', 'Query', 'Relation', 'Relation', 'Relation', 'Relation', 'Rule', 'Rule',
      'Rule',
      'Rule', 'Rule', 'Thing', 'Topic', 'Topic', 'Topic', 'Topic']);
    expect(text.includes(DeclaredLines.mark)).toBe(false);
    expect(values.split('\n').length).toBe(text.split('\n').length);
    const [a, b] = [parsed(values), parsed(text)];
    // Every key, and where each was declared among them: a value is placed by its script's line and column, as its
    // line parsed is (OR-8394); its calls' and types' spans are its twin's, read again only where a fault is placed
    // (SceneMap.placing), so they are the one part of its sites a value has not.
    const placed = (m: Record<string, unknown>): Record<string, unknown> => {
      const sites = { ...m.sites as Record<string, unknown> };
      delete sites.references; delete sites.signatureTypes;
      return { ...m, sites };
    };
    const [x, y] = [placed(a), placed(b)];
    for (const key of new Set([...Object.keys(x), ...Object.keys(y)])) {
      expect([key, unplaced(x[key])]).toEqual([key, unplaced(y[key])]);
    }
    // Read for inspection, each value is its Kyr again (`kyrie scene lower`).
    expect(DeclaredLines.text(values)).toBe(text);
  });
  // An author's own Kyr in place (OR-8397), read where it stands by the statement grammar: each of Assert, Retract,
  // Increase, Set, Decrease and If, in an Action, a Topic and a Rule, the module fact for fact as its Kyr's; and a
  // choice's bare watches (`Time 2.`).
  it('reads an author\'s Kyr in place as the statement grammar does, in a choice, a talk and an event', () => {
    // (The guard first: a guard is read as the act begins, before its changes.)
    const acts = ['(If lit(cell), Assert seen(actor).)', '(Assert lit(cell).)', '(Retract lit(cell).)',
      '(Increase quantity(actor, gold) by 2.)', '(Set mood(moll) to 3.)', '(Decrease mood(moll) by 1.)'];
    const inplace = ['---', 'id: cellk', 'cast: moll (Moll)', '---', 'SCENE cellk at cell', '```kyr',
      'Place cell "the cell" is room indoors. Company party "You" of 1 at cell.',
      'Relation lit(place). Relation seen(group). Measure mood(group).', '```', '*A cell.*',
      '* Stamp [1 minute]', `    *Dust.* ${acts.join(' ')}`,
      // And watches said bare, as a phrase or an author says them (OR-8399).
      '* Wait', '    *Still.* (Time 2.)', '---', 'SCENE talk at cell with moll', '> Ask Moll',
      `MOLL. Hm. ${acts.join(' ')}`, '---', 'EVENT bell at cell once when true',
      `*A bell.* ${acts.join(' ').replace(/actor/g, 'party')}`].join('\n');
    const both = (asText: boolean) => {
      ModuleSource.asText = asText;
      try { return SceneLowering.lower([{ file: 'cellk.scene', text: inplace }], phrases).modules[0]!.kyr; }
      finally { ModuleSource.asText = false; }
    };
    const [values, text] = [both(false), both(true)];
    const kinds = values.split('\n').filter(l => DeclaredLines.is(l.trimStart()))
      .map(l => DeclaredLines.kyr(DeclaredLines.read(l.trimStart())).split(/[ (:]/)[0] ?? '')
      .filter(k => /^(Action|Topic|Rule)$/.test(k));
    expect(kinds.sort()).toEqual(['Action', 'Action', 'Rule', 'Topic']);
    const strip = (m: Record<string, unknown>): Record<string, unknown> => {
      const sites = { ...m.sites as Record<string, unknown> };
      delete sites.references; delete sites.signatureTypes;
      return { ...m, sites };
    };
    const [x, y] = [strip(parsed(values)), strip(parsed(text))];
    for (const key of new Set([...Object.keys(x), ...Object.keys(y)])) {
      expect([key, unplaced(x[key])]).toEqual([key, unplaced(y[key])]);
    }
  });
  // A THING page's states and its own lines, and a set's thing that changes (OR-8410): the parser's own Thing, each
  // line read as the grammar reads a ThingPart where it stands, the module fact for fact as its Kyr's.
  it('hands a thing over as the parser\'s own, its states and its own lines read where they stand', () => {
    const things = ['---', 'id: deckk', 'things: rope (the rope)', '---', 'SCENE deckk at deck', '```kyr',
      'Place deck "the deck" is room indoors. Place hold "the hold" is room indoors.',
      'Passage ladder "the ladder" is stair between deck and hold. Company party "You" of 1 at deck.',
      'Relation dry(place). Relation seen_rope(group).', '```', '*A deck.*', '---',
      '## Things', 'THE ROPE: the rope (on the deck)', '    taut: It sings.', '    cut: It hangs.',
      '* Cut the rope [taut to cut; when dry(deck); refused: Too wet.]', '---',
      'THING stove: the deck stove, at deck', 'COLD. An iron stove, "cold".', 'LIT (dangerous). It roars.',
      'Change bank "Bank the stove" from cold to lit when dry(deck) "Too damp".', 'Tries brawn, woodcraft.',
      'Marvel.', '---', 'THING line: the line, on ladder from deck is item hidden until seen_rope',
      'TAUT (blocking). It holds.', 'SLACK. It sags.', 'Hurts with brawn when taut then slack.', 'Guards ladder.'].join('\n');
    const both = (asText: boolean) => {
      ModuleSource.asText = asText;
      try { return SceneLowering.lower([{ file: 'deckk.scene', text: things }], phrases).modules[0]!.kyr; }
      finally { ModuleSource.asText = false; }
    };
    const [values, text] = [both(false), both(true)];
    expect(values.split('\n').filter(l => DeclaredLines.is(l.trimStart()))
      .map(l => DeclaredLines.kyr(DeclaredLines.read(l.trimStart())).split(/[ (:]/)[0] ?? '').filter(k => k === 'Thing'))
      .toEqual(['Thing', 'Thing', 'Thing']);
    const strip = (m: Record<string, unknown>): Record<string, unknown> => {
      const sites = { ...m.sites as Record<string, unknown> };
      delete sites.references; delete sites.signatureTypes;
      return { ...m, sites };
    };
    const [x, y] = [strip(parsed(values)), strip(parsed(text))];
    expect((x.entities as { id: string }[]).map(e => e.id)).toEqual(expect.arrayContaining(['rope', 'stove', 'line']));
    for (const key of new Set([...Object.keys(x), ...Object.keys(y)])) {
      expect([key, unplaced(x[key])]).toEqual([key, unplaced(y[key])]);
    }
  });
  // The cast's Persons, a PERSON page's and a persona's (OR-8413): the parser's own Person, made of its parts as the
  // parser makes them (PersonFields), an author's lines read where they stand, several to a line; the module fact for
  // fact as its Kyr's, what the vocabulary holds of them (pronouns, manners) read where each is declared; and what is
  // so of them from the start in words (OR-8433: `holds the yard`, `has spoken to you`).
  it('hands the cast, a PERSON page and a persona over as the parser\'s own Persons', () => {
    const script = ['---', 'id: yard', 'cast: rats (the rats), hob (Hob)', '---', 'SCENE yard at yard', '```kyr',
      'Place yard "the yard" is room indoors. Company party "You" of 1 at yard. Relation lit(place).', '```',
      '*A yard.*', '---', '## Cast', 'RATS: the rats, a mischief (in the yard)', '    two midden rats of the second level',
      '    they; territorial, grim; keeps the yard; yields; worth 20 experience', '    holds the yard; has spoken to you',
      '    warns: They squeal.',
      '    arrives in the yard when lit(yard)', 'HOB: Hob, a hob (nowhere)', '    a hob mage; he; peaceable; beside rats',
      // How he is seen near him (OR-8436): an observation of him, while its condition holds.
      '    seen when lit(yard): Hob squats by the lamp.', '    seen sulking: Hob sulks.',
      '    greets when lit(yard): Hob blinks.', '    greets again: Hob nods.',
      '    farewell when lit(yard): Hob yawns.',
      '---', 'PERSON wenna: Wenna Pellow, at yard', 'Pronouns she. Manner proud. Peaceable.',
      'Role "the miller" when lit(yard). Level 2.', 'WENNA. Well met.', 'AGAIN:', 'WENNA. You again.', 'FAREWELL:',
      'WENNA. Go well.'].join('\n');
    const persona = ['---', 'person: nim', 'name: Nim Sark', 'at: yard', 'role: a child of the Sarks',
      'people: human', 'pronouns: she', 'manner: cheerful', 'peaceable: yes', 'persona: valor 4, wit 3', '---',
      'NIM. Hello.'].join('\n');
    const both = (asText: boolean) => {
      ModuleSource.asText = asText;
      try {
        return SceneLowering.lower([{ file: 'yard.scene', text: script }, { file: 'nim.persona', text: persona }],
          phrases).modules.map(m => m.kyr);
      } finally { ModuleSource.asText = false; }
    };
    const [values, text] = [both(false), both(true)];
    expect(values.flatMap(v => v.split('\n')).filter(l => DeclaredLines.is(l.trimStart()))
      .map(l => DeclaredLines.kyr(DeclaredLines.read(l.trimStart())).split(/[ (:]/)[0] ?? '').filter(k => k === 'Person'))
      .toEqual(['Person', 'Person', 'Person', 'Person']);
    const strip = (m: Record<string, unknown>): Record<string, unknown> => {
      const sites = { ...m.sites as Record<string, unknown> };
      delete sites.references; delete sites.signatureTypes;
      return { ...m, sites };
    };
    for (const [i, v] of values.entries()) {
      const [x, y] = [strip(parsed(v)), strip(parsed(text[i]!))];
      for (const key of new Set([...Object.keys(x), ...Object.keys(y)])) {
        expect([key, unplaced(x[key])]).toEqual([key, unplaced(y[key])]);
      }
    }
  });
});
