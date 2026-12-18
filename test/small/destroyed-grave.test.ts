import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Glob } from 'bun';

// An act that destroys what a thing holds says so on its row before it is done (the gold's contract, OR-8094;
// impatient-presser-v3-3, P150-P153: "Prise the strong-box open" broke the noon-jar the wall's clue names as the one
// answer to the jewel elemental, and nothing on the row said it would). Read of the rules as written: an action whose
// outcome takes a thing out of what holds it (Retract inside) and puts it nowhere (no Assert or Resolve names it
// again) destroys it, and carries a Grave, the row's mark of what cannot be undone (Marks: grave, never gold).
class Destroying {
  static acts(text: string): { act: string; lost: string; grave: boolean }[] {
    const out: { act: string; lost: string; grave: boolean }[] = [];
    for (const m of text.matchAll(/\n(\s*)Action ([^\s(]+)[^\n]*\{/g)) {
      const start = m.index + m[0].length, end = text.indexOf(`\n${m[1]}}`, start), body = text.slice(start, end);
      for (const r of body.matchAll(/Retract inside\(([^,]+),/g)) {
        const lost = r[1]!.trim(), named = new RegExp(`(Assert|Resolve)[^.]*\\b${lost.replace(/[{}]/g, '\\$&')}\\b`);
        if (!named.test(body)) { out.push({ act: m[2]!, lost, grave: /\bGrave "/.test(body) }); }
      }
    }
    return out;
  }
}
describe('an act that destroys what a thing holds', () => {
  it('is marked grave on its row, in every rule and template', () => {
    const found = [...new Glob('data/**/*.{kyr,kyrt}').scanSync('.')].flatMap(f =>
      Destroying.acts(readFileSync(f, 'utf8')).map(a => ({ f, ...a })));
    expect(found.map(a => a.act)).toContain('{id}_force');
    expect(found.filter(a => !a.grave).map(a => `${a.f}: ${a.act} destroys ${a.lost}`)).toEqual([]);
  });
});
