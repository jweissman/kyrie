import { describe, expect, it } from 'bun:test';
import { Glob } from 'bun';
import { join } from 'node:path';

// An act that may fail has words of its own for it, other than those of its success (OR-14106). Whether they say
// plainly that it failed is for whoever reads them: a search over a bone-house wall was told by the hares it found.
const root = join(import.meta.dir, '..');
interface Tried { where: string; won?: string; lost?: string }
class TriedActs {
  static async all(): Promise<Tried[]> {
    const files = await Array.fromAsync(new Glob('data/{adventures,situations}/**/*.{kyr,scene}')
      .scan({ cwd: root }));
    return (await Promise.all(files.toSorted().map(async f => {
      const text = await Bun.file(join(root, f)).text();
      return f.endsWith('.kyr') ? this.kyr(f, text) : this.scene(f, text);
    }))).flat();
  }
  // From one act's head to the next; only a check fails (endow, acquire and the like resolve without one).
  static kyr(f: string, text: string): Tried[] {
    return text.split(/\n(?=[ \t]*(?:Action|Topic) )/).filter(b => b.includes('Resolve check('))
      .map(b => ({ where: `${f} ${/(?:Action|Topic) (\w+)/.exec(b)?.[1]}`,
        won: /\b(?:Result|Says) "([^"]*)"/.exec(b)?.[1], lost: /\bOtherwise "([^"]*)"/.exec(b)?.[1] }));
  }
  static scene(f: string, text: string): Tried[] {
    return text.split(/\n(?=[*>] |SCENE |EVENT |---)/).filter(b => /^[*>] [^\n]*\bagainst\b[^\n]*\d/.test(b))
      .map(b => ({ where: `${f} ${b.slice(2, 60)}`, won: /\n\s*success: \*([^*]*)/.exec(b)?.[1],
        lost: /\n\s*failure: \*([^*]*)/.exec(b)?.[1] }));
  }
}
describe('an act that fails', () => {
  it('is told in words of its own, and never in those of its success', async () => {
    const acts = await TriedActs.all();
    expect(acts.length).toBeGreaterThan(700);
    expect(acts.filter(a => !a.lost || a.lost === a.won).map(a => a.where)).toEqual([]);
  });
});
