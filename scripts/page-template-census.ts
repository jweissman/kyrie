#!/usr/bin/env bun
// The page template's census (OR-8298; the owner, 12 December: "maybe we could think about what would help give us
// leverage to tighten up lots of things at once … a uniform page template and engine-driven content"): every rule of
// the page's stylesheets that places something by a page's own class, at a size. A placement is a declaration of where
// or how large a part stands (position, inset and its sides, the grid's row and column, width, height, margin and
// padding); a page's own class is a surface's (the making, a fight, a conversation, the ending, the scene and the map,
// the Book, the title, Options, the encyclopedia) or a page named by data-page; at a size is inside an @media. Each is
// a page placing its own parts where the one frame (PageFrame) should place them from the engine's hints; the count
// is held by a ratchet that only falls (ratchets.json: page-template.placements), as pages move onto the one grid.
//   bun scripts/page-template-census.ts [--list] [--update]
import { readFileSync } from 'node:fs';
import { Glob } from 'bun';
import { Ratchets } from './ratchet-ledger';

export interface Placement { file: string; media: string; selector: string; properties: string[] }

export class PageTemplateCensus {
  static readonly key = 'page-template.placements';
  // A page's own class, or a page named by data-page.
  static readonly pages = ['composed', 'fight', 'talk', 'ending-[\\w-]+', 'world-page', 'scene-full', 'scale-scene',
    'scale-board', 'book-frame', 'folio-[\\w-]+', 'title-[\\w-]+', 'options-page', 'encyclopedia[\\w-]*'];
  static readonly page = new RegExp(`\\.(${PageTemplateCensus.pages.join('|')})\\b|\\[data-page=`);
  static readonly placing = new RegExp('^(position|inset|top|right|bottom|left|grid-(row|column|area|template-[\\w-]+)'
    + '|width|height|(max|min)-(width|height)|margin(-[\\w-]+)?|padding(-[\\w-]+)?)$');
  static files(root = '.'): string[] {
    return [...new Glob('web/reader/**/*.css').scanSync(root)].sort();
  }
  // Each placement of a file, by a brace-level reading of its rules (comments taken out first).
  static of(file: string, text: string): Placement[] {
    const css = text.replace(/\/\*[\s\S]*?\*\//g, ''), out: Placement[] = [];
    const stack: string[] = [];
    let head = '';
    for (let i = 0; i < css.length; i++) {
      const ch = css[i]!;
      if (ch === '{') { stack.push(head.trim()); head = ''; continue; }
      if (ch === '}') {
        const selector = stack.pop() ?? '', body = head;
        head = '';
        const media = stack.filter(s => s.startsWith('@media')).join(' ');
        if (!media || selector.startsWith('@') || !this.page.test(selector)) { continue; }
        const properties = body.split(';').map(d => d.split(':')[0]!.trim()).filter(p => this.placing.test(p));
        if (properties.length) { out.push({ file, media, selector: selector.replace(/\s+/g, ' '), properties }); }
        continue;
      }
      head += ch;
    }
    return out;
  }
  static census(root = '.'): Placement[] {
    return this.files(root).flatMap(f => this.of(f, readFileSync(`${root}/${f}`, 'utf8')));
  }
  static kept(): number | undefined { return Ratchets.read('ratchets.json')[this.key]?.value; }
  static main(argv: string[]): number {
    const found = this.census(), was = this.kept();
    if (argv.includes('--list')) {
      for (const p of found) { console.log(`${p.file} ${p.media} ${p.selector}: ${p.properties.join(', ')}`); }
    }
    const byFile = new Map<string, number>();
    for (const p of found) { byFile.set(p.file, (byFile.get(p.file) ?? 0) + 1); }
    console.log([...byFile].map(([f, n]) => `${f} ${n}`).join(', '));
    if (was === undefined || (argv.includes('--update') && found.length < was)) {
      Ratchets.update({ [this.key]: { direction: 'min', value: found.length } });
    }
    console.log(`page template: ${found.length} placements by a page's own class at a size${was === undefined ? ', kept'
      : `, ${was} kept`}`);
    return was !== undefined && found.length > was ? 1 : 0;
  }
}
if (import.meta.main) { process.exit(PageTemplateCensus.main(process.argv.slice(2))); }
