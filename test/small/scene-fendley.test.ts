import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MercyPhrases, ModuleWriter, SceneLowering } from 'kyr-lang';
import { Narrator } from '../../src/presentation/narrator';
import { AimSaid } from '../../src/presentation/aim-said';
import { Tiny } from '../support/tiny';

// What the author of The Bumping at Fendley met, and wrote around (OR-12290 to OR-12294): an event that could not
// teach, brackets told to the player as words, a quotation's marks run together, and a place called nowhere.
const phrases = MercyPhrases.library(readFileSync(join(import.meta.dir, '../../data/rules/scene.mercy'), 'utf8'),
  'scene.mercy');
const lowered = (...page: string[]) => SceneLowering.texts([{ file: 'yard.scene', text: ['---', 'id: fendley.yard',
  'title: The yard', 'cast: mara (the reeve)', 'where: yard', '---', '```kyr', 'Place yard "the yard" is room.',
  'Company party "You" of 1 at yard.', 'Discovery stone_gone "The stone is gone from the yard.".', '```', '---',
  'PERSON mara: Mara, at yard', 'Role "the reeve". Ancestry human. Pronouns she. Peaceable.', '---', ...page, '']
  .join('\n') }], phrases)[0]!.kyr;
const refused = (...page: string[]): string => {
  try { lowered(...page); } catch (e) { return (e as Error).message; }
  return 'lowered';
};
const event = 'EVENT seen once when at(party, yard)';

describe('a script\'s friction at Fendley', () => {
  it('teaches by what an EVENT tells: (learn …) is what its rule teaches', async () => {
    const kyr = lowered(event, '*The stone is gone.* (learn stone_gone)');
    expect(kyr).toContain('teaches stone_gone {');
    expect(kyr).not.toContain('Assert knows(party');
    const t = await Tiny.start(kyr, { horizon: ['inhabitants', 'probing'], unread: true });
    await t.play('Wait a while');
    expect(t.world.test(ModuleWriter.call('knows', 'party', 'fendley__stone_gone'))).toBe(true);
    expect(refused(event, '*Gone.* (learn stone_gone) (learn mara_gone)')).toContain('an EVENT teaches one fact');
  });
  it('refuses a bracket the player would be told, and says where it goes', () => {
    expect(refused(event, 'MARA. Go home (to Aled) both of you.'))
      .toMatch(/^yard\.scene:17:15: \(to Aled\) would be read out among MARA's words[\s\S]*MARA \(to Aled\)\. …/);
    expect(refused(event, '*The stone is gone.* [teaches stone_gone]'))
      .toMatch(/^yard\.scene:17:\d+: \[teaches stone_gone\] would be read out after its line[\s\S]*\(learn the_fact\)/);
    expect(lowered(event, 'MARA. Go (beat) home.')).toContain("'Go' says Mara, 'home.'");
  });
  it('gives what a speaker quotes the other marks, and leaves an apostrophe be', () => {
    expect(lowered(event, "MARA. 'Bump him,' he told me. I don't know why.").replaceAll('\\"', '"'))
      .toContain(`'"Bump him," he told me,' says Mara. 'I don't know why.'`);
    expect(lowered(event, "MARA. 'Tis late. So go.")).toContain("''Tis late,' says Mara. 'So go.'");
  });
  it('says how someone declared nowhere is put there, of a place called nowhere', async () => {
    await expect(Tiny.start(`Place yard "the yard" is room. Company party "You" of 1 at yard.
      Person mara "Mara" at yard { Ancestry human. Peaceable. }
      Action go "Send her off" at yard { On success { Assert at(mara, nowhere). } }`, { horizon: ['inhabitants', 'probing'] }))
      .rejects.toThrow(/no place is called nowhere; who is to be nowhere is taken from where they are/);
  });
  it('gives a role that is an age no article', () => {
    expect(Narrator.who({ name: 'Rowan, nine years old, to be bumped' })).toBe('Rowan, nine years old, to be bumped');
    expect(Narrator.who({ name: 'Rowan, bell-ringer' })).toBe('Rowan, a bell-ringer');
  });
  it('keeps the why of an aim that asks it out of the row, never the half of the question', () => {
    expect(AimSaid.short('Ask the Rector of Fendley why she has sent out for a stranger'))
      .toBe('Ask the Rector of Fendley');
  });
});

// Four older points of the same kind, each proved on a fragment before it was mended.
describe('what an author is told', () => {
  const yard = 'Place yard "the yard" is room outdoors. Company party "You" of 1 at yard.';
  const start = (kyr: string) => Tiny.start(`${yard}\n${kyr}`, { horizon: ['inhabitants', 'probing'] });
  it('has the file and line, once the module is installed, of a call no one declares (OR-1843)', async () => {
    await expect(start('Action go "Go" at yard { Requires nosuch(actor). On success { Assert at(actor, yard). } }'))
      .rejects.toThrow(/site\.kyr:\d+: Unknown function or arity: nosuch\(actor\)/);
  });
  it('names the capabilities there are, for a skill of the catalog that is none (OR-4147)', async () => {
    await expect(start('Observe seen at yard noticed by astronomy when true "The bear points north.".'))
      .rejects.toThrow(/site\.kyr:\d+: seen is noticed by astronomy, not a capability.*\bwoodcraft\b.*\blore\b/);
  });
  it('tags somebody called by what they are so, never as if it were a name (OR-10366)', () => {
    const carter = (name: string, line: string) => SceneLowering.texts([{ file: 'ruts.scene', text: ['---', 'id: a.ruts',
      'title: The ruts', 'cast: carter (the carter)', 'where: yard', '---', '```kyr', yard, '```', '---',
      `PERSON carter: ${name}, at yard`, 'Role "a carter". Ancestry human. Pronouns he. Peaceable.', '---', event, line,
      ''].join('\n') }], phrases)[0]!.kyr;
    expect(carter('the carter', 'CARTER. Mind the ruts.')).toContain("'Mind the ruts,' says the carter.");
    expect(carter('Wat Tolley', 'WAT. Mind the ruts.')).toContain("'Mind the ruts,' says Wat.");
  });
});
