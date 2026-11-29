import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MercyOntologies, type MercyOntology } from '../../src/lang';
import { Emphasis } from '../../src/presentation/emphasis';

// Mercy as an ontology (OR-2461; doc/design/direction-2026-11-29-mercy.md), its first proving case: a setting's words
// declared as forms and their instances, not as TypeScript. The Atlas's aspects (test/fixtures/mercy/atlas.mercy) make
// exactly the tables Emphasis keeps (its tones, words, precedence and colours), so moving Emphasis onto them changes
// nothing; and a form's instances are checked against it at their lines. A prototype: nothing in play reads it.
const atlas = MercyOntologies.read(readFileSync(join(import.meta.dir, '../fixtures/mercy/atlas.mercy'), 'utf8'));
class Tables {
  static of(o: MercyOntology) {
    const aspects = o.instances.Aspect!, tones = o.instances.Tone!;
    return {
      tones: Object.fromEntries(aspects.filter(a => a.fields.tone).map(a => [a.id, a.fields.tone])),
      words: Object.fromEntries(aspects.map(a => [a.id, a.name])),
      precedence: aspects.filter(a => a.fields.tone).map(a => a.id),
      rgb: Object.fromEntries(tones.map(t => [t.id, [t.fields.red, t.fields.green, t.fields.blue]])),
    };
  }
}
const form = `Ontology o "O" { Form Tone(red: integer). Form Aspect(tone: Tone?) named ordered. }\n`;
const refused = (text: string) => {
  try { MercyOntologies.read(form + text); return ''; } catch (e) { return (e as Error).message; }
};
describe('an ontology in Mercy', () => {
  it('declares the Atlas as Emphasis has it', () => {
    const rgb = Object.fromEntries(Object.entries(Emphasis.rgb).map(([k, v]) => [k, [...v]]));
    expect(Tables.of(atlas)).toEqual({ tones: Emphasis.tones, words: Emphasis.words,
      precedence: [...Emphasis.precedence], rgb });
    expect([atlas.id, atlas.name, Object.keys(atlas.forms)]).toEqual(['atlas', 'the Atlas', ['Tone', 'Aspect']]);
  });
  it('checks each instance against its form, at its line', () => {
    expect([
      refused('Tone gold red "high".'),
      refused('Tone gold.'),
      refused('Tone gold red 1 blue 2.'),
      refused('Aspect aim tone gold.'),
      refused('Aspect aim "your aim" tone gold.'),
      refused('Hue gold.'),
      refused('Tone gold red 1.\nTone gold red 2.'),
      refused('Tone gold red 1.\nAspect aim "your aim" tone gold.'),
    ]).toEqual([
      "line 2: Tone's red is a figure",
      'line 2: Tone gold: wants red',
      'line 2: Tone has no field blue',
      'line 2: Aspect aim: each Aspect has its name, in words',
      "line 2: Aspect aim's tone names no Tone (gold)",
      'line 2: Hue gold: no form Hue in the ontology o',
      'line 3: Tone gold: written twice',
      '',
    ]);
  });
});
