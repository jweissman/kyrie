import { describe, expect, it } from 'bun:test';
import { existsSync, readdirSync } from 'node:fs';

// An adventure is written once and listed twice: in its own campaign's module (module.json), and in the province the
// world installs (placed.json), which leaves out the company its own campaign brings. A file added to the first alone
// is played by its spec and by nobody else: Wrayford's aims, moved to a scene of their own, had been in no country,
// and a company led there walked forty acts with nothing to follow (OR-11106, 25 December).
class Listed {
  static readonly root = 'data/adventures';
  // What a province leaves out on purpose, beside its company: a chapter its own campaign alone plays.
  static readonly apart: Record<string, string[]> = { 'book-of-faces': ['revision'], 'low-water': ['endings'],
    'liberty-of-the-ice': ['fair', 'mariner', 'disputation', 'debate'], 'parliament-of-books': ['endings'],
    // Left out by oversight, and not yet put right (OR-11299).
    'the-long-man': ['trimmer'] };
  static async source(path: string): Promise<string[]> {
    const { source } = await Bun.file(path).json() as { source: string | string[] };
    return [source].flat();
  }
  static async missing(id: string): Promise<string[]> {
    const own = `${this.root}/${id}/module.json`, placed = `${this.root}/${id}/placed.json`;
    if (!existsSync(own) || !existsSync(placed)) { return []; }
    const there = new Set(await this.source(placed)), apart = ['company', ...this.apart[id] ?? []];
    return (await this.source(own)).filter(f => !there.has(f) && !apart.includes(f.replace(/\.\w+$/, '')))
      .map(f => `${id}: ${f}`);
  }
}
describe('the files of an adventure', () => {
  it('are all in the province the world installs, but its company and the chapters named as its own', async () => {
    const ids = readdirSync(Listed.root, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);
    expect((await Promise.all(ids.map(id => Listed.missing(id)))).flat()).toEqual([]);
  });
});
