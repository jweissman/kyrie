import { describe, expect, it } from 'bun:test';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MercyPhrases, SceneLowering } from 'kyr-lang';
import { SceneLint } from '../../src/cli/scene-lint';
import { Tiny } from '../support/tiny';

// A scene script's diagnostics said at the script's own line and column (OR-5635), never at the Kyr it lowers to: a
// line it cannot lower, Kyr in a fence that does not read, a name the compiler does not know in a guard or an act,
// and the prose rules (a turn past three things, a sentence of chained clauses or two senses) on the line written.
// The prose ratchets read a script's lines as they read a .kyr's strings, each at its own line.
const root = join(import.meta.dir, '../..');
const phrases = MercyPhrases.library(readFileSync(join(root, 'data/rules/scene.mercy'), 'utf8'), 'scene.mercy');
const script = readFileSync(join(root, 'test/fixtures/scene/street-debts.scene'), 'utf8');
const lowered = (text: string) => SceneLowering.texts([{ file: 'street-debts.scene', text }], phrases)[0]!.kyr;
const fails = async (text: string): Promise<string> => {
  try { await Tiny.start(lowered(text), { rules: ['world', 'bonds'] }); } catch (e) { return (e as Error).message; }
  return 'loaded';
};
describe('a scene script\'s diagnostics', () => {
  it('says what does not lower or read at the script\'s line and column, with the line beneath', async () => {
    expect(await fails(script.replace('Initially Give', 'Initialy Give')))
      .toMatch(/street-debts\.scene:15:1: Expected[\s\S]*\n {2}15 \| Initialy Give flower to party\.\n {5}\| \^/);
    expect(await fails(script.replace('[when knows(party, ledger)]', '[when knows(party, ledger]')))
      .toMatch(/^street-debts\.scene:40:28: \[knows\(party, ledger\] is not a Kyr condition/);
    expect(await fails(script.replace('-> after-the-flower', '-> after-flower')))
      .toMatch(/^street-debts\.scene:39:76: -> after-flower: no page of this module has that id/);
  });
  it('says a name the compiler does not know at the script line that wrote it, in a guard or an act', async () => {
    expect(await fails(script.replace('[when knows(party, ledger)]', '[when knowz(party, ledger)]')))
      .toMatch(/^street-debts\.scene:40:9: Unknown function or arity: knowz\(party, ledger\)/);
    // An author's Kyr in place, read where it stands into a value (OR-8397), its fault still at its own column.
    expect(lowered(script.replace('(+5 gold)', '(Assert nonesuch(party).)'))).toContain('"name":"nonesuch"');
    expect(await fails(script.replace('(+5 gold)', '(Assert nonesuch(party).)')))
      .toMatch(/^street-debts\.scene:22:9: Unknown function or arity: nonesuch\(party\)/);
    // And in an observation's condition, the observation handed to the compiler as a value (OR-8391): placed by its
    // Kyr read again, at the script's line and the column of the words.
    expect(await fails(script.replace('You are facing a grave dilemma.',
      '[when seenz(party, ledger)] You are facing a grave dilemma.')))
      .toMatch(/^street-debts\.scene:37:7: Unknown function or arity: seenz\(party, ledger\)/);
    expect(await fails(script)).toBe('loaded');
  });
  // A thing's state of two words, headed as a condition says it (The Egg at Crowle): refused with the words to write,
  // where every line a thing may have was listed (OR-11865).
  it('says how a state of two words is headed, and reads it so', () => {
    const jar = (name: string) => `---\nid: tv\ntitle: T\n---\nTHING jar: a jar, at yard\n${name}. It is half full.\n`;
    expect(() => lowered(jar('HALF_FULL')))
      .toThrow(/street-debts\.scene:6:1: a state's name is written in words, HALF FULL, and is half_full/);
    expect(lowered(jar('HALF FULL'))).toContain('half_full');
  });
  // A fault in what a beat does, the beat handed to the compiler as an Event of values (OR-8392): a glossary's phrase
  // made so whose relation nothing declares, said at the beat's line, as its Kyr's was.
  it('says a fault in a beat\'s act at the beat\'s line, the beat a value', async () => {
    const cellar = ['---', 'id: cellar', 'cast: moll (Moll)', '---', '## Glossary', 'the cellar is cold: cold(cellar)',
      'Moll is here: at(moll, cellar)', '---', '## Places', 'THE CELLAR: The cellar', '---', '## Cast',
      'MOLL: Moll, a prisoner (in the cellar)', '    a human warrior; she', '---', 'SCENE THE CELLAR at cellar',
      '*A cellar.*', '* when Moll is here:', '    MOLL. Brr. (the cellar is cold)', '* Wait [1 minute]', '    *Nothing.*',
      ''].join('\n');
    const kyr = SceneLowering.texts([{ file: 'cellar.scene', text: cellar }], phrases)[0]!.kyr;
    expect(kyr).toContain('"field":"event"');
    let said = 'loaded';
    try {
      await Tiny.start(kyr.replace(/^Module cellar "cellar" \{/, 'Module cellar "cellar" {\n  Company party "You" of 1 at cellar.'),
        { rules: ['world'] });
    } catch (e) { said = (e as Error).message; }
    expect(said).toMatch(/^cellar\.scene:18:1: Unknown function or arity: cold\(cellar\)/);
  });
  // And in what a talk's row does, the row handed over as a Topic of values (OR-8393): said at the row's line.
  it('says a fault in a talk row\'s act at the row\'s line, the row a value', async () => {
    const cellar = ['---', 'id: cellar', 'cast: moll (Moll)', '---', '## Glossary', 'the cellar is cold: cold(cellar)', '---',
      '## Places', 'THE CELLAR: The cellar', '---', '## Cast', 'MOLL: Moll, a prisoner (in the cellar)',
      '    a human warrior; she', '---', 'SCENE ask at cellar with moll', '> Ask Moll about the cold',
      'MOLL. It bites. (the cellar is cold)', ''].join('\n');
    const kyr = SceneLowering.texts([{ file: 'cellar.scene', text: cellar }], phrases)[0]!.kyr;
    expect(kyr).toContain('"topic":true');
    let said = 'loaded';
    try {
      await Tiny.start(kyr.replace(/^Module cellar "cellar" \{/,
        'Module cellar "cellar" {\n  Company party "You" of 1 at cellar.'), { rules: ['world'] });
    } catch (e) { said = (e as Error).message; }
    expect(said).toMatch(/^cellar\.scene:16:1: Unknown function or arity: cold\(cellar\)/);
  });
  // And in a choice's condition, the choice handed over as an Action of values (OR-8394): said at the choice's line.
  it('says a fault in a choice\'s condition at the choice\'s line, the choice a value', async () => {
    const cellar = ['---', 'id: cellar', 'cast: moll (Moll)', '---', '## Glossary', 'the cellar is cold: cold(cellar)', '---',
      '## Places', 'THE CELLAR: The cellar', '---', '## Cast', 'MOLL: Moll, a prisoner (in the cellar)',
      '    a human warrior; she', '---', 'SCENE THE CELLAR at cellar', '*A cellar.*',
      '* Stamp your feet [when the cellar is cold; 1 minute]', '    *It helps.*', ''].join('\n');
    const kyr = SceneLowering.texts([{ file: 'cellar.scene', text: cellar }], phrases)[0]!.kyr;
    expect(kyr).toContain('"name":"Stamp your feet"');
    let said = 'loaded';
    try {
      await Tiny.start(kyr.replace(/^Module cellar "cellar" \{/,
        'Module cellar "cellar" {\n  Company party "You" of 1 at cellar.'), { rules: ['world'] });
    } catch (e) { said = (e as Error).message; }
    expect(said).toMatch(/^cellar\.scene:17:1: Unknown function or arity: cold\(cellar\)/);
  });
  // And in a THING page's own line, the thing handed over as the parser's own (OR-8410): said at the author's line.
  it('says a fault in a thing\'s own line at that line, the thing a value', async () => {
    const cellar = ['---', 'id: cellar', '---', '## Places', 'THE CELLAR: The cellar', '---',
      'THING stove: the stove, at cellar', 'COLD. It is cold.', 'LIT. It roars.',
      'Change light "Light the stove" from cold to lit when cold(cellar) "Too damp".', ''].join('\n');
    const kyr = SceneLowering.texts([{ file: 'cellar.scene', text: cellar }], phrases)[0]!.kyr;
    expect(kyr).toContain('"name":"the stove"');
    let said = 'loaded';
    try {
      await Tiny.start(kyr.replace(/^Module cellar "cellar" \{/,
        'Module cellar "cellar" {\n  Company party "You" of 1 at cellar.'), { rules: ['world'] });
    } catch (e) { said = (e as Error).message; }
    expect(said).toMatch(/^cellar\.scene:10:\d+: Unknown function or arity: cold\(cellar\)/);
  });
  // And in a PERSON page's own line, the Person handed over as the parser's own (OR-8413): said at the author's line.
  it('says a fault in a person\'s own line at that line, the person a value', async () => {
    const cellar = ['---', 'id: cellar', '---', '## Places', 'THE CELLAR: The cellar', '---',
      'PERSON moll: Moll, at cellar', 'Pronouns she. Peaceable.', 'Arrives at cellar when cold(cellar).',
      'MOLL. Hello.', ''].join('\n');
    const kyr = SceneLowering.texts([{ file: 'cellar.scene', text: cellar }], phrases)[0]!.kyr;
    expect(kyr).toContain('"field":"person"');
    let said = 'loaded';
    try {
      await Tiny.start(kyr.replace(/^Module cellar "cellar" \{/,
        'Module cellar "cellar" {\n  Company party "You" of 1 at cellar.'), { rules: ['world'] });
    } catch (e) { said = (e as Error).message; }
    expect(said).toMatch(/^cellar\.scene:9:\d+: Unknown function or arity: cold\(cellar\)/);
  });
  // A name wrong within a guard's call, on a page that only tells what is seen (OR-11863): it had been said of the
  // first line of another file that has the word, and called a shared rule's parameter.
  it('says a wrong name of a guard at the guard, on a page of things seen', async () => {
    const cellar = ['---', 'id: cellar', '---', '## Places', 'THE CELLAR: The cellar', '---',
      'SITUATION looks at cellar', '*A cellar.*', '[when at(party, site)] *You are in it.*', ''].join('\n');
    const kyr = SceneLowering.texts([{ file: 'cellar.scene', text: cellar }], phrases)[0]!.kyr;
    let said = 'loaded';
    try {
      await Tiny.start(kyr.replace(/^Module cellar "cellar" \{/,
        'Module cellar "cellar" {\n  Company party "You" of 1 at cellar.'), { rules: ['world'] });
    } catch (e) { said = (e as Error).message; }
    expect(said).toMatch(/^cellar\.scene:9:\d+: Invalid argument site in at\(party, site\)/);
    expect(said).not.toContain('parameter of a shared rule');
  });
  // An act a talk or an event has no line for (`Time 3.`), refused at its line, never dropped (OR-8402).
  it('refuses time spent in a talk or an event, which it had dropped unsaid', () => {
    const cell = (page: string[]) => SceneLowering.texts([{ file: 'cellk.scene', text: ['---', 'id: cellk',
      'cast: moll (Moll)', '---', 'SCENE cellk at cell', '```kyr', 'Place cell "the cell" is room indoors.',
      '```', '*A cell.*', '* Wait', '    *Still.* (Time 2.)', ...page.length ? ['---', ...page] : []].join('\n') }], phrases);
    expect(() => cell(['SCENE talk at cell with moll', '> Ask Moll', 'MOLL. Hm. (Time 3.)']))
      .toThrow(/^cellk\.scene:15:\d+: \(Time 3\) is no act of a talk, which takes no time; what takes time is/);
    expect(() => cell(['EVENT bell at cell once when true', '*A bell.* (Time 4.)']))
      .toThrow(/^cellk\.scene:14:\d+: \(Time 4\) is no act of an EVENT page, which takes no time and puts no check\n/);
    expect(() => cell([])).not.toThrow();
  });
  it('advises the prose rules on the line written', () => {
    const dir = mkdtempSync(join(tmpdir(), 'scene-lint-')), file = join(dir, 'street-debts.scene');
    writeFileSync(file, script.replace('SONYA. I could do better. With you.', 'SONYA. I could do better. With you. '
      + 'Bring rope. Bring oil. Bring a lamp.').replace('*You chew. It is bitter.*',
      '*You see the stall and hear the bell.*'));
    const found = SceneLint.findings([file]).map(f => `${f.where.slice(dir.length + 1)} ${f.level} ${f.check}`);
    expect(found).toContain('street-debts.scene:26:8 advice script turn');
    expect(found).toContain('street-debts.scene:39:48 advice script senses');
    expect(found.filter(f => f.includes('error'))).toEqual([]);
  });
  // A module file beside the scripts that does not read: said at its own line, once, and the names it would have
  // declared are not then called unknown to every script that writes them (OR-8053).
  it('says a module file beside the scripts that does not read, at its line, and judges no name by it', () => {
    const dir = mkdtempSync(join(tmpdir(), 'scene-lint-')), file = join(dir, 'yard.scene');
    writeFileSync(file, ['---', 'id: yard', 'company: You', '---', '## Places', 'THE YARD: The yard', '---',
      'SITUATION looks at yard', '*A yard.*', '[when opened(party)] *The door stands open.*', ''].join('\n'));
    const said = (kyr: string) => {
      writeFileSync(join(dir, 'beside.kyr'), kyr);
      return SceneLint.findings([file]).filter(f => f.level === 'error').map(f => `${f.where.slice(dir.length + 1)} ${f.check}`);
    };
    expect(said('Module yard "Yard" {\n  Relation opened(group).\n}\n')).toEqual([]);
    expect(said('Module yard "Yard" {\n  Relation opened(group)\n  Relation shut(group).\n}\n'))
      .toEqual(['beside.kyr:3:3 script beside']);
  });
  // A link writes nothing of itself (OR-11258): the choice says the page's condition is so, or the lint asks.
  it('warns at a choice\'s line of a page it may leave shut, and says which fact is missing', () => {
    const dir = mkdtempSync(join(tmpdir(), 'scene-lint-')), file = join(dir, 'cellar.scene');
    const cellar = ['---', 'id: cellar', 'company: You', '---', '## Glossary', 'the cellar is dark: unlit(cellar)',
      'the cellar is lit: not unlit(cellar)', '---', '## Places', 'THE CELLAR: The cellar', '---',
      'SCENE THE CELLAR, DARK at cellar when the cellar is dark', '* Light the lamp [1 minute]',
      '    *The wick takes.* -> the cellar, lit', '---', 'SCENE THE CELLAR, LIT at cellar when the cellar is lit',
      '* Wait [1 minute]', '    *Nothing.* -> back', ''].join('\n');
    const said = (text: string) => {
      writeFileSync(file, text);
      return SceneLint.findings([file]).filter(f => f.level !== 'advice')
        .map(f => `${f.where.slice(dir.length + 1)} ${f.level}: ${f.message}`);
    };
    expect(said(cellar)).toEqual(['cellar.scene:14:1 warning: -> the cellar, lit may leave its page shut: it stands when '
      + 'the cellar is lit, and nothing here says so of not unlit(cellar). Say the change at the choice, in brackets']);
    expect(said(cellar.replace('takes.* ->', 'takes.* (the cellar is lit) ->'))).toEqual([]);
  });
});
