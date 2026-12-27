import { describe, expect, it } from 'bun:test';
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';
import { CanonVocabulary } from '../../../src/canon/canon-vocabulary';
import { NodeBundleSource } from '../../../src/campaign/node-bundle-source';
import { Overlays } from '../../../src/overlays';
import { Held } from '../../../src/world/held';
import { RegionWriter } from '../../../src/world/region-writer';
import { WorldDrawings } from '../../../src/world/world-drawings';

// Whoever is described with a tool or a weapon has it (OR-12802). A woodcutter told of with a coil of rope on her
// shoulder and an axe over her knees had neither: she fought with her fists, and a gap that asked for a rope offered
// nothing of hers. Nobody in the generation carried anything: shepherds had no crooks, footpads no cudgels and
// deserters leaning on pikes had drawn longswords. Read of what is written, not of a world compiled: each country's own
// Kyr, and every person of the scenarios.
interface Person { id: string; roles: string; seen: string[]; gear: string[] }
class Described {
  static people(source: string): Person[] {
    const seen = new Map<string, string[]>();
    for (const [, who, text] of source.matchAll(/^[ \t]*Observe \S+ near (\S+)[^"\n]*"([^"\n]*)"/gm)) {
      seen.set(who!, [...seen.get(who!) ?? [], text!]);
    }
    return [...source.matchAll(/^[ \t]*Person (\S+) .*? at \S+ \{(?=\s)/gm)].flatMap(m => {
      const body = this.body(source, m.index + m[0].length);
      const all = (re: RegExp) => [...body.matchAll(re)].map(x => x[1]!);
      if (/\bSpecies\b/.test(body)) { return []; }
      const trades = all(/\b(?:Background|Profession) (\w+)/g).filter(b => Overlays.has(b));
      return [{ id: m[1]!, roles: all(/\bRole "([^"]*)"/g).join(' | '),
        seen: [...seen.get(m[1]!) ?? [], ...all(/\b(?:State \w+|Joins|Warns|Remarks at \S+) "([^"]*)"/g)],
        gear: [...all(/\bCarries (\w+)/g), ...trades.flatMap(b => Overlays.get(b).gear ?? [])] }];
    });
  }
  private static body(source: string, from: number): string {
    let i = from, depth = 1, quoted = false;
    for (; i < source.length && depth; i++) {
      if (source[i] === '"') { quoted = !quoted; }
      if (!quoted) { depth += source[i] === '{' ? 1 : source[i] === '}' ? -1 : 0; }
    }
    return source.slice(from, i);
  }
  // Of a line about them, only what they are said to bear: a rope over a cart, or one they talk of, is not theirs.
  private static readonly borne = new RegExp('\\b(?:his|her|their|with an?|lean(?:s|ing)? on(?: (?:an?|his|her|their))?'
    + '|carr(?:ies|ying) an?) ((?:[\\w\'-]+ ){0,3}?[\\w-]+)', 'g');
  static wanting(source: string): string[] {
    return this.people(source).flatMap(p => [p.roles, ...p.seen.flatMap(s => {
      const told = s.replace(/'[^'"]*?[.,!?]'(?!\w)/g, '');
      return [...told.matchAll(this.borne)].map(b => b[1]!);
    })].flatMap(t => Held.wanting(t, p.gear).map(k => `${p.id}: ${k} (${t})`)));
  }
}

describe('a person described with a thing', () => {
  it.each(['fowigono', 's1', 's4', 'w7'])('has it, in the first country of %s', async seed => {
    const { region } = await WorldDrawings.of(seed, NodeBundleSource.shared);
    const text = RegionWriter.source(region, { size: 1, contacts: [] }, {}, CanonVocabulary.context());
    expect(Described.people(text).filter(p => Held.of(p.roles).length).length).toBeGreaterThan(3);
    expect(Described.wanting(text)).toEqual([]);
  });
  it('has it, in every scenario, kit, adventure and life begun, and in the generation\'s own templates', () => {
    const files = [...new Glob('data/**/*.{kyr,kyrt}').scanSync('.')].filter(f => !f.includes('/specs/'));
    expect(files.length).toBeGreaterThan(300);
    expect(files.flatMap(f => Described.wanting(readFileSync(f, 'utf8')).map(w => `${f} ${w}`))).toEqual([]);
  });
  it('and a likeness, a name or a thing sent for is nothing carried', () => {
    expect(Held.of('with a neck like a rope, of the Lantern Company, sent for the lantern')).toEqual([]);
    expect(Held.carried('leans on a spear', 'has a coil of rope and a spear')).toBe(' Carries spear. Carries rope.');
  });
});
