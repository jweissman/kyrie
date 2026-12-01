import { describe, expect, it } from 'bun:test';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MercyPhrases, SceneLowering } from 'kyr-lang';
import { SceneLint } from '../../src/cli/scene-lint';
import { LintSource } from '../../src/cli/lint-source';
import { SpeechCorpus } from '../../src/cli/speech-corpus';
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
    expect(await fails(script.replace('(+5 gold)', '(Assert nonesuch(party).)')))
      .toMatch(/^street-debts\.scene:22:9: Unknown function or arity: nonesuch\(party\)/);
    expect(await fails(script)).toBe('loaded');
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
  it('is read by the speech ratchets line by line, at the script\'s own lines', () => {
    const lines = SpeechCorpus.read('data/adventures/leaven/folk.scene');
    const rows = readFileSync(join(root, 'data/adventures/leaven/folk.scene'), 'utf8').split('\n');
    const pan = lines.find(l => l.text.startsWith("'It rings. Where it rings high"))!;
    expect(rows[pan.line - 1]).toStartWith('YSMAY. It rings.');
    // A line with a beat is read as the two sayings it is told as.
    expect(lines.find(l => l.text.startsWith("'Passengers,'"))?.text).toBe("'Passengers,' says, 'pay.'");
  });
  it('names a lint finding\'s declaration at the script line that wrote it', () => {
    expect(LintSource.at('data/campaigns/leaven.campaign.json', 'leaven__ysmay_pan_1', 'Topic'))
      .toBe('data/adventures/leaven/folk.scene:16:1: ');
  });
});
