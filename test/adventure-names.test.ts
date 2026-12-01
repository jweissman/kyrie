import { describe, expect, it } from 'bun:test';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { AdventureNames } from '../src/cli/adventure-names';
import { KyrLint } from '../src/cli/kyr-lint';
import { SceneTexts } from '../src/cli/scene-texts';

describe('the names of the adventures one world holds', () => {
  // One world holds every authored adventure, so no two of them may give one name to different people or places
  // (see AdventureNames): a surname, or a proper place-name, is one adventure's own.
  it('are each one adventure\'s own: no surname or proper place-name given in two', () => {
    expect(AdventureNames.clashes()).toEqual([]);
  });
  // A clash was found only by this test, late (the Liberty of the Ice's 26); the lint says it as an author drafts.
  it('are checked by the lint, which says whose they are', async () => {
    const root = mkdtempSync(join(tmpdir(), 'kyrie-names-'));
    try {
      for (const [a, who] of [['corrow', 'Agnes Coyle'], ['ghessil', 'Dennet Coyle']] as const) {
        mkdirSync(join(root, a));
        writeFileSync(join(root, a, 'people.kyr'), `Module ${a} "A" {\n  Person p "${who}" at here { Role "a carter". }\n}\n`);
      }
      expect(AdventureNames.clashes(root)).toEqual(['Person: Coyle: Agnes Coyle (corrow), Dennet Coyle (ghessil)']);
    } finally { rmSync(root, { recursive: true, force: true }); }
    // (The lint reads every module's files for its vocabulary: two minutes and more on CI once the Book of Faces came.)
    expect((await KyrLint.run(['test/fixtures/probes/pains/probe.campaign.json'])).names).toEqual([]);
  }, 300000);
  // An adventure written as scene scripts (OR-5637) gives its names as the Kyr it lowers to: the Mild Intention's were
  // missed while the names were read from .kyr alone.
  it('are read from an adventure\'s scene scripts as the Kyr they lower to', () => {
    const root = mkdtempSync(join(tmpdir(), 'kyrie-names-'));
    try {
      mkdirSync(join(root, 'corrow')); mkdirSync(join(root, 'ghessil'));
      writeFileSync(join(root, 'corrow', 'people.kyr'), 'Module corrow "A" {\n  Person p "Agnes Coyle" at here { Peaceable. }\n}\n');
      writeFileSync(join(root, 'ghessil', 'people.scene'), ['---', 'id: ghessil', '---', 'SET yard: the Coyle yard, room',
        '---', 'PERSON dennet: Dennet Coyle, at yard', 'Peaceable.', 'DENNET. Well met.', ''].join('\n'));
      expect(AdventureNames.clashes(root)).toEqual(['Person: Coyle: Agnes Coyle (corrow), Dennet Coyle (ghessil)']);
      expect(AdventureNames.modules(root).get('ghessil')).toEqual(new Set(['ghessil']));
    } finally { rmSync(root, { recursive: true, force: true }); }
  });
  // A kind of thing an adventure declares (Kind letter_kind "a letter" is gear) is one catalog's for the whole game:
  // What Tessary Owes and A Parliament of Books each declared a letter_kind, and a career that went from Tessary to
  // Calamy could not install Calamy (the library tour, seed kite).
  it('declare each kind of thing as one adventure\'s own', () => {
    const by = new Map<string, Set<string>>();
    for (const adventure of readdirSync('data/adventures', { withFileTypes: true }).filter(d => d.isDirectory())) {
      // Its scene scripts read as the Kyr they lower to (OR-5632), its .kyr as written.
      for (const text of SceneTexts.read(`data/adventures/${adventure.name}`, '.')) {
        for (const m of text.matchAll(/^\s*Kind (\w+) "/gm)) {
          by.set(m[1]!, new Set([...by.get(m[1]!) ?? [], adventure.name]));
        }
      }
    }
    expect([...by].filter(([, where]) => where.size > 1).map(([k, where]) => `${k}: ${[...where].join(', ')}`)).toEqual([]);
  });
  // `kyrie names` says before a page is written whether a surname is free (Quittance's friction 1).
  it('says whether a name is free, or which adventure has it', () => {
    const said: string[] = [], log = console.log;
    console.log = (line: string) => { said.push(line); };
    try { expect([AdventureNames.main(['Coyle']), AdventureNames.main(['Zzyzwick'])]).toEqual([1, 0]); } finally { console.log = log; }
    expect(said).toEqual(['Coyle: taken by Bram Coyle (let-one-remember)', 'Zzyzwick: free']);
  });
});
