import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MercyOntologies, type MercyOntology } from 'kyr-lang';
import { Emphasis } from '../../src/presentation/emphasis';
import { Signs } from '../../src/presentation/signs';

// Mercy as an ontology (OR-2461; doc/design/direction-2026-11-29-mercy.md), its first proving case: a setting's words
// declared as forms and their instances, not as TypeScript. The Atlas's aspects (data/rules/atlas.mercy, given by the
// setting: src/canon/setting-install.ts) are what Emphasis draws by: the tones, words, precedence and colours it had
// kept as TypeScript tables until 29 November, held here as they were, so that the move changed nothing (and every
// reading of them the same: the lane's probe over every set of aspects, and the frames of the golden walk); and a
// form's instances are checked against it at their lines.
const atlas = MercyOntologies.read(readFileSync(join(import.meta.dir, '../../data/rules/atlas.mercy'), 'utf8'));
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
  // Emphasis's tables as TypeScript had them (src/presentation/emphasis.ts, before OR-2461's first case was wired).
  static readonly kept = {
    tones: { undertaking: 'gold', payoff: 'green', knowledge: 'blue', danger: 'red', wonder: 'violet' },
    words: { undertaking: 'your aim', exploration: 'worth a look', payoff: 'to gain', knowledge: 'to learn',
      danger: 'danger', wonder: 'uncanny', companionship: 'a companion' },
    precedence: ['undertaking', 'danger', 'payoff', 'knowledge', 'wonder'],
    rgb: { gold: [242, 189, 76], green: [95, 211, 182], blue: [121, 174, 247], red: [255, 107, 69],
      violet: [180, 156, 255] },
  };
}
const form = `Ontology o "O" { Form Tone(red: integer). Form Aspect(tone: Tone?) named ordered. }\n`;
const refused = (text: string) => {
  try { MercyOntologies.read(form + text); return ''; } catch (e) { return (e as Error).message; }
};
describe('an ontology in Mercy', () => {
  it('declares the Atlas Emphasis draws by, as its tables had been', () => {
    const rgb = Object.fromEntries(Object.entries(Emphasis.rgb).map(([k, v]) => [k, [...v]]));
    expect(Tables.of(atlas)).toEqual(Tables.kept);
    expect({ tones: Emphasis.tones, words: Emphasis.words, precedence: [...Emphasis.precedence], rgb })
      .toEqual(Tables.kept);
    // The aspects with no tone are drawn as icons, a companion first (TP-03); every aspect in one order.
    expect([[...Emphasis.iconed], [...Emphasis.order]]).toEqual([['companionship', 'exploration'],
      ['undertaking', 'danger', 'payoff', 'knowledge', 'wonder', 'companionship', 'exploration']]);
    expect([atlas.id, atlas.name, Object.keys(atlas.forms)]).toEqual(['atlas', 'the Atlas', ['Tone', 'Aspect', 'Reach']]);
  });
  // An aspect's id is the engine's name for a meaning (Aspects: the aim it gilds is its undertaking); its words, its
  // tone and the tone's colour are the Atlas's alone.
  it('is the only place the Atlas is said: Emphasis keeps no word, tone or colour of its own', () => {
    const code = readFileSync(join(import.meta.dir, '../../src/presentation/emphasis.ts'), 'utf8').split('\n')
      .filter(l => !l.trim().startsWith('//')).join('\n');
    const named = [...Object.values(Tables.kept.words), ...Object.keys(Tables.kept.rgb)]
      .filter(w => new RegExp(`'${w}'|\\b${w}:`).test(code));
    expect([named, /\btype (Aspect|Tone)\b/.test(code), /\b\d{2,3}, \d{2,3}, \d{2,3}\b/.test(code)])
      .toEqual([[], false, false]);
    expect(() => Emphasis.word('wanderlust')).toThrow("No aspect wanderlust in the setting's Atlas");
  });
  // The aspects' signs (Signs.aspects) and a perception's reach (Perception.reach) were TypeScript tables keyed by
  // aspect until 29 November (lang-33-1129); each is now the Atlas's, a field of its Aspect and a form of its own.
  it("declares the aspects' signs and how far off each is perceived, as their tables had been", () => {
    const signs = Object.fromEntries(Object.entries(Signs.aspects).map(([a, s]) => [a, [s.sign, s.plain]]));
    expect(signs).toEqual({ undertaking: ['✦', '*'], danger: ['⚠', '!'], exploration: ['◇', '+'],
      payoff: ['¤', '$'], knowledge: ['ℹ', 'i'], wonder: ['✧', '~'],
      // A companion's sign is the emblem the setting draws beside such an act (data/paintings/emblems.json).
      companionship: [Signs.emblem('companion')!, '&'] });
    expect(atlas.instances.Reach!.map(r => [r.fields.aspect, r.fields.places, r.fields.by ?? null]))
      .toEqual([['companionship', 1, null], ['companionship', 3, 'gregarious'],
        // And a reach the tables never had: a danger a place off, by woodcraft (lang-41-1129, Perception.found).
        ['danger', 1, 'woodcraft']]);
    const code = ['signs.ts', 'perception.ts'].map(f => readFileSync(join(import.meta.dir, '../../src/presentation', f),
      'utf8').split('\n').filter(l => !l.trim().startsWith('//')).join('\n')).join('\n');
    expect([/[✦⚠◇¤ℹ✧]/.test(code), /gregarious|companionship: \{/.test(code)]).toEqual([false, false]);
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
