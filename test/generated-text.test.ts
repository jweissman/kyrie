import { afterEach, describe, expect, it } from 'bun:test';
import { type FileSource, ModuleParser, ModuleSource } from 'kyr-lang';
import { GeneratedText } from '../scripts/quality/generated-text';
import { AdventureHeads } from '../src/world/adventure-heads';
import { Career } from '../src/world/career';
import { FirstAims } from '../src/world/first-aims';
import { OldTies } from '../src/world/old-ties';
import { WorldAssembler } from '../src/world/world-assembler';

// What a generator declares goes to the bundle as values, never as Kyr to be read back (OR-7970). The experience gate
// counts it on one seed; here a country with the reference town and one without, and each module written whole.
class Handed {
  // The country the Rì's city lies in, and the nearest mountain one, where a1's dragon has its den.
  static readonly city = 'dun_ri';
  static files(asText: boolean): Record<string, string> {
    const files: Record<string, string> = {}, at = { root: 'r', files }, region = WorldAssembler.region('a1', [0, 0]);
    ModuleSource.asText = asText;
    const dragon = Career.dragon('a1', region.terrain)!, home = FirstAims.home(region);
    FirstAims.write(region, home, { ...at, career: true });
    OldTies.modules(region, home, { ...at, seed: 'a1', member: { backgroundId: 'soldier' } as never });
    Career.posting(region, dragon, { ...at, home: home!.id });
    Career.lair(WorldAssembler.region('a1', dragon.at), dragon, { ...at, rid: 'far' });
    const town = { ...home!, seat: this.city };
    Career.warden({ ...region, settlements: [town] }, { ...at, rid: 'far' });
    return files;
  }
  // Each module as it is parsed, but for where its declarations were written: a line of the text, or their generator.
  static parsed(files: Record<string, string>): Record<string, unknown> {
    return Object.fromEntries(Object.keys(files).filter(f => f.endsWith('.kyr')).map(f => {
      const beside = files[`${f}.ir.json`], module = ModuleParser.parse(files[f]!,
        beside ? (JSON.parse(beside) as FileSource).declared : undefined);
      return [f, JSON.parse(JSON.stringify(module, (k, v: unknown) => k === 'sites' || k === 'span' ? undefined : v))];
    }));
  }
}
describe('what a world\'s generators hand the bundle', () => {
  // The old acquaintance's had asked for whoever saw it and not said so, and no world with one could begin (OR-13600).
  it('names every role a module has among what it asks for', () => {
    const files = Handed.files(false), asked = Object.entries(files).filter(([f]) => f.endsWith('acquaintance/module.json'))
      .map(([, m]) => JSON.parse(m) as { roles: object; imports: string[] });
    expect(asked.map(m => Object.keys(m.roles).sort())).toEqual(asked.map(m => [...m.imports].sort()));
    expect(asked.map(m => m.imports.includes('saw'))).toEqual([true]);
  });
  const { drawing } = AdventureHeads;
  afterEach(() => { AdventureHeads.drawing = drawing; ModuleSource.asText = false; });
  it('is values, but a riddle or a situation, in a country with the reference town and in one without', async () => {
    AdventureHeads.drawing = false;
    for (const seed of ['s0', 'a1']) {
      const { text, values, whole } = await GeneratedText.handed(seed);
      expect([seed, text.filter(k => !GeneratedText.placed.has(k)), whole]).toEqual([seed, [], 0]);
      expect(values).toBeGreaterThan(5000);
    }
  });
  it('is the module its text makes, of each that is written whole', () => {
    const text = Handed.files(true), values = Handed.files(false), made = Handed.parsed(values);
    expect(Object.keys(made).sort()).toEqual(['r/acquaintance/acquaintance.kyr', 'r/aims/aims.kyr', 'r/career/career.kyr',
      'r/career_lair/career.kyr', 'r/career_warden/career.kyr']);
    expect(Object.keys(text).filter(f => f.endsWith('.ir.json'))).toEqual([]);
    expect(Object.keys(made).filter(f => !values[`${f}.ir.json`])).toEqual([]);
    expect(made).toEqual(Handed.parsed(text));
  });
});
