import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { ModuleCompiler, ModuleParser, ObservationSense } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { ScreenModel } from '../../src/ui/screen-model';
import { KyrLint } from '../../src/cli/kyr-lint';
import { SenseLint } from '../../src/cli/sense-lint';

// The sense a narrative element reaches the company by, in the grammar (OR-3130; the senses direction, on
// axe-1129): `by <sense>` before the words it is of, and an element's words in several senses, `by sight "…" or by
// touch "…"`, the first the company has now told. `by sound "…"` alone makes the observation `as sound` had made, and
// `by touch "…"` the one `as felt` had, so the corpus was converted with nothing in play changed; the old aspects are
// refused by the lint.
const observations = (body: string) => ModuleParser.parse(`Module m "m" {\n  Place vault "the vault" is room.\n${body}\n  Goal false.\n}`)
  .observations!.map(({ when: _when, ...o }) => o);
describe('the senses of what is told', () => {
  it('says the sense before the words, one way, and makes of `by sound` and `by touch` what the old aspects made', () => {
    expect(observations('  Observe a at vault when true by sound "Water drips.".'))
      .toEqual(observations('  Observe a at vault as sound when true "Water drips.".'));
    expect(observations('  Observe a at vault when true by touch "Cold.".'))
      .toEqual(observations('  Observe a at vault as felt when true "Cold.".'));
    // A sense its aspect says is not kept beside it; one it does not say is.
    expect(observations('  Observe a at vault as fixture when true by sight "Brick.".')[0]).not.toHaveProperty('sense');
    expect(observations('  Observe a at vault when true by smell "Smoke.".')[0]).toMatchObject({ sense: 'smell' });
    expect(observations('  Observe a at vault as ambience when true by sound "A drip.".')[0])
      .toMatchObject({ aspect: 'ambience', sense: 'sound' });
  });
  it('reads an element\'s words in several senses, in its author\'s order', () => {
    const [o] = observations(`  Observe a at vault as fixture when true
    by sight "A vault of brick."
    or by touch "Brick under your hand."
    or by smell "It smells of wet earth.".`);
    expect(o).toMatchObject({ aspect: 'fixture', text: 'A vault of brick.',
      variants: [{ sense: 'touch', text: 'Brick under your hand.' }, { sense: 'smell', text: 'It smells of wet earth.' }] });
    expect(ObservationSense.telling(o!, false)).toBe('A vault of brick.');
    expect(ObservationSense.telling(o!, true)).toBe('Brick under your hand.');
    expect(ObservationSense.telling(observations('  Observe a at vault when true "Brick.".')[0]!, true)).toBeUndefined();
  });
  it('refuses a word that is no sense, and one sense said twice', () => {
    const check = (body: string) => () => {
      new ModuleCompiler().validate(ModuleParser.parse(`Module m "m" {\n  Kind place.\n  Place vault "the vault" is room.\n${body}\n  Goal false.\n}`));
    };
    expect(check('  Observe a at vault when true by hearing "A drip.".')).toThrow(/told by hearing; a sense is one of sight/);
    expect(check('  Observe a at vault when true by touch "Cold." or by touch "Damp.".')).toThrow(/told by touch twice/);
    expect(check('  Observe a at vault when true by sight "Brick." or by touch "Cold.".')).not.toThrow();
  });
  it('tells in the dark the words of a sense that reaches there, and the sight once there is a light', async () => {
    const vault = (lit: boolean) => `
  Place vault "the vault" is room at 0, 0 underground.
  Company party "You" of 1 at vault.
  ${lit ? '' : 'Initially Assert unlit(vault).'}
  Observe brick at vault as fixture when true by sight "Courses of red brick, sweating." or by touch "Brick under your hand, wet.".
  Observe drip at vault when true by sound "Somewhere water drips into water.".`;
    const told = async (lit: boolean) => {
      const t = await Tiny.start(vault(lit), { horizon: ['belongings'] });
      return ScreenModel.build(t.campaign).observed.map(o => o.text).join(' ');
    };
    const dark = await told(false), lit = await told(true);
    expect(dark).toMatch(/Brick under your hand, wet\./);
    expect(dark).not.toMatch(/red brick/);
    expect(dark).toMatch(/water drips/);
    expect(lit).toMatch(/Courses of red brick/);
    expect(lit).not.toMatch(/under your hand/);
  });
  it('is said one way across the corpus and the templates, the old aspects refused by the lint', () => {
    expect(SenseLint.old.test('  Observe a at vault as sound when true "A drip.".')).toBe(true);
    expect(SenseLint.old.test('  State whole "It looks as sound as the rest.".')).toBe(false);
    expect(SenseLint.run(KyrLint.files(), KyrLint.root)).toEqual([]);
    expect(readFileSync('data/generation/deep/sounds.kyrt', 'utf8')).toContain('{!by}{!said}');
  });
});
