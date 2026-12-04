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
// A word's term: its tier's least and most (the first 1, the second 2 or 3, the third 4 or 5, the fourth 6).
const span = [[1, 1], [2, 3], [4, 5], [6, 6]] as const;
type Person = Record<'physical' | 'social' | 'mental' | 'spiritual', Record<string, string>> & {
  srd: Record<string, number>; temperament: string; role: string };
const term = (p: Person, a: string) => {
  const word = p.physical[a] ?? p.social[a] ?? p.mental[a] ?? p.spiritual[a];
  return span[words[a]!.indexOf(word!)]!;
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
  it('derives each of the six from its three terms, within 3 to 18', () => {
    const sum = (p: Person, ...as: string[]) => as.map(a => term(p, a));
    for (const p of people) {
      const within = (score: number, terms: (readonly [number, number])[]) => {
        expect(score).toBeGreaterThanOrEqual(terms.reduce((t, x) => t + x[0], 0));
        expect(score).toBeLessThanOrEqual(terms.reduce((t, x) => t + x[1], 0));
      };
      const higher = (a: string, b: string) => [Math.max(term(p, a)[0], term(p, b)[0]),
        Math.max(term(p, a)[1], term(p, b)[1])] as const;
      const lower = (a: string, b: string) => [Math.min(term(p, a)[0], term(p, b)[0]),
        Math.min(term(p, a)[1], term(p, b)[1])] as const;
      within(p.srd.strength!, sum(p, 'brawn', 'valor', 'integrity'));
      within(p.srd.dexterity!, sum(p, 'agility', 'sophistication', 'guile'));
      within(p.srd.constitution!, sum(p, 'vigor', 'verve', 'resolve'));
      within(p.srd.intelligence!, [...sum(p, 'acuity', 'education'), higher('gravity', 'cunning')]);
      within(p.srd.wisdom!, sum(p, 'worldliness', 'philosophy', 'empathy'));
      const mean = [Math.floor((term(p, 'verve')[0] + term(p, 'cunning')[0]) / 2),
        Math.floor((term(p, 'verve')[1] + term(p, 'cunning')[1]) / 2)] as const;
      within(p.srd.charisma!, [mean, lower('presence', 'warmth'), higher('beauty', 'sway')]);
    }
  }, 30000);
  it('is the same people from the same seed', () => {
    expect(deem('g', 'persona', '--seed', 'persona-pin')).toBe(deem('g', 'persona', '--seed', 'persona-pin'));
  });
});
