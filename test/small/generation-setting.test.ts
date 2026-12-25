import { describe, expect, it } from 'bun:test';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { GenerationStones } from '../../scripts/generation-stones';

// The generation setting as the Deem CLI reads it (`deem browse`, `deem lint`): the tables the engine reads, every
// template drawn alone without failing, and the persona core (the owner, 3 December; OR-7330, OR-7331): eco's graded
// words, the names that met the SRD's or the engine's renamed, and the six a projection of three terms of 1 to 6.
const root = join(import.meta.dir, '../..');
const deem = (...args: string[]) => execFileSync(join(root, 'node_modules/.bin/deem'),
  [...args, '--settingDir', root, '--scenario', 'generation'], { cwd: root, encoding: 'utf8' });
const words = (JSON.parse(readFileSync(join(root, 'data/generation/tables/persona.json'), 'utf8')) as {
  personaWords: { groups: Record<string, string[]> } }).personaWords.groups;
// A word's term: its place on its scale of six, which says its value exactly.
type Person = Record<'physical' | 'social' | 'mental' | 'spiritual', Record<string, string>> & {
  srd: Record<string, number>; temperament: string; role: string };
const term = (p: Person, a: string) => {
  const word = p.physical[a] ?? p.social[a] ?? p.mental[a] ?? p.spiritual[a];
  return words[a]!.indexOf(word!) + 1;
};
describe('the generation setting, as the Deem CLI reads it', () => {
  it('holds the gem tables the catalog makes, written again by scripts/generation-stones.ts --write', () => {
    GenerationStones.write(root);
    expect(readFileSync(join(root, GenerationStones.file), 'utf8')).toBe(GenerationStones.text(root));
  });
  it('draws every template alone without an error', () => {
    const lint = JSON.parse(deem('lint', '--json')) as { templates: { template: string; ok: boolean }[];
      catalog: { issues: { severity?: string; level?: string; message: string }[] } };
    expect(lint.templates.length).toBeGreaterThan(10);
    expect(lint.templates.filter(t => !t.ok).map(t => t.template)).toEqual([]);
    expect(lint.catalog.issues.filter(i => (i.severity ?? i.level) === 'error').map(i => i.message)).toEqual([]);
  }, 30000);
});
describe('the persona core, drawn', () => {
  const people = (JSON.parse(deem('sample', 'persona', '--seed', 'persona-pin', '--count', '300', '--json')) as {
    outputs: Person[] }).outputs;
  it('says every one of its 26 graded words from its own scale, and a role of its temperament', () => {
    for (const p of people) {
      const said = { ...p.physical, ...p.social, ...p.mental, ...p.spiritual };
      expect(Object.keys(said).sort()).toEqual(Object.keys(words).sort());
      for (const [a, w] of Object.entries(said)) { expect(words[a]).toContain(w); }
    }
    expect(new Set(people.map(p => p.role)).size).toBeGreaterThan(8);
  }, 30000);
  it('derives each of the six from its three terms, each word saying its value', () => {
    for (const p of people) {
      const of = (a: string) => term(p, a), sum = (...as: string[]) => as.reduce((n, a) => n + of(a), 0);
      expect(p.srd).toEqual({ strength: sum('brawn', 'valor', 'integrity'),
        dexterity: sum('agility', 'sophistication', 'guile'), constitution: sum('vigor', 'verve', 'resolve'),
        intelligence: sum('acuity', 'education') + Math.max(of('gravity'), of('cunning')),
        wisdom: sum('worldliness', 'philosophy', 'empathy'), charisma: Math.floor(sum('verve', 'cunning') / 2)
          + Math.min(of('presence'), of('warmth')) + Math.max(of('beauty'), of('sway')) });
    }
  }, 30000);
  // A lookup takes a draw even where it has one answer, and the role is drawn after the words: a word said without its
  // lookup had moved two people in five to another role, and so what they can do and how a life among them goes
  // (OR-11310). However a word is said, these stay.
  it('gives each the role they had, however their words are said', () => {
    expect(people.slice(0, 12).map(p => p.role)).toEqual(['performer', 'fieldmarshal', 'persuader', 'architect',
      'inventor', 'provider', 'architect', 'mastermind', 'architect', 'counselor', 'healer', 'provider']);
  }, 30000);
  it('is the same people from the same seed', () => {
    expect(deem('g', 'persona', '--seed', 'persona-pin')).toBe(deem('g', 'persona', '--seed', 'persona-pin'));
  });
});
