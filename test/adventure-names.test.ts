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
    // The whole lint's own check (`bin/kyrie lint`; a campaign named is linted alone: OR-8096).
    expect(KyrLint.names()).toEqual([]);
  }, 300000);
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
    // Every adventure's scene scripts lowered (about 9 s): paid here, where the lint run before had paid it (OR-8096).
  }, 60000);
  // `kyrie names` says before a page is written whether a surname is free (Quittance's friction 1).
  it('says whether a name is free, or which adventure has it', () => {
    const said: string[] = [], log = console.log;
    console.log = (line: string) => { said.push(line); };
    try { expect([AdventureNames.main(['Coyle']), AdventureNames.main(['Zzyzwick'])]).toEqual([1, 0]); } finally { console.log = log; }
    expect(said).toEqual(['Coyle: taken by Bram Coyle (let-one-remember)', 'Zzyzwick: free']);
  });
  it('never says free, and no more, of a word the shared rules have (OR-13551)', () => {
    const said: string[] = [], log = console.log;
    console.log = (line: string) => { said.push(line); };
    try { expect(AdventureNames.main(['settled'])).toBe(1); } finally { console.log = log; }
    expect(said.join('\n')).toMatch(/^settled: free as a person's or a place's\nsettled: the shared rules' Relation/);
  });
  // Most people are given on a scene script's page or in a file of their own (OR-11753).
  it('says so of one given on a page, or in a person\'s own file', () => {
    const said: string[] = [], log = console.log;
    console.log = (line: string) => { said.push(line); };
    try { expect(AdventureNames.main(['Pickersgill', 'Mirelow'])).toBe(1); } finally { console.log = log; }
    expect(said.join('\n')).toMatch(/^Pickersgill: taken by .*\(.*\)\nMirelow: taken by Gert Mirelow \(latethunder\)$/);
  });
  // The Bumping at Fendley's friction: its own village read as taken, and an Undler beside an Undley went unsaid.
  it('says which are the adventure\'s own, and which of its surnames are a letter apart', () => {
    const said: string[] = [], log = console.log;
    console.log = (line: string) => { said.push(line); };
    try {
      expect([AdventureNames.main(['Coyle', '--in', 'let-one-remember']), AdventureNames.main(['Coyle'])]).toEqual([0, 1]);
      // Asked of an adventure and no name, its own are read; it had printed nothing, as if all were free (OR-12295).
      expect([AdventureNames.main(['--in', 'crowle']), AdventureNames.main([])]).toEqual([0, 1]);
    } finally { console.log = log; }
    expect(said[0]).toMatch(/^Coyle: yours/);
    expect(said.slice(-2)).toEqual([expect.stringMatching(/names of crowle's own, none of them another's too$/),
      expect.stringMatching(/^usage: kyrie names/)]);
    const root = mkdtempSync(join(tmpdir(), 'kyrie-alike-'));
    try {
      mkdirSync(join(root, 'fendley'));
      writeFileSync(join(root, 'fendley', 'people.kyr'), `Module fendley "F" {\n${['Bram Undley', 'Mabyn Undler',
        'Tib Undley', 'Joan Marsh'].map((who, i) => `  Person p${i} "${who}" at here { Role "a carter". }\n`).join('')}}\n`);
      expect(AdventureNames.alike('fendley', root)).toEqual(['Bram Undley, Mabyn Undler', 'Mabyn Undler, Tib Undley']);
    } finally { rmSync(root, { recursive: true, force: true }); }
  });
});
