import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Handbooks } from './handbooks';
import { HandbookHtml } from './render-html';
import { HandbookMarkdown } from './render-md';
import { CapabilityAudit } from './audit';
import tongues from 'languages';
import { Encyclopedia, type Land, type Tongue } from './encyclopedia';
import { EncyclopediaHtml } from './encyclopedia-html';
import { EncyclopediaBooks } from './encyclopedia-books';
import { EncyclopediaData } from './encyclopedia-data';
import { EncyclopediaMarks } from './encyclopedia-marks';
import { EncyclopediaWords } from './encyclopedia-words';
import { EncyclopediaOrigins } from './encyclopedia-origins';

// Writes the books: HTML pages and coverage.json for the site, Markdown and coverage.json for the repository.
export class HandbookPublisher {
  static async html(handbooks: Handbooks, out: string) {
    await mkdir(out, { recursive: true });
    const html = new HandbookHtml(handbooks.index(), handbooks.books), coverage = handbooks.coverage();
    html.audit = CapabilityAudit.read(handbooks.root);
    for (const b of handbooks.books) { await writeFile(join(out, `${b.id}.html`), html.book(b)); }
    await writeFile(join(out, 'index.html'), html.landing(coverage));
    await writeFile(join(out, 'coverage.json'), `${JSON.stringify(coverage)}\n`);
  }
  // The Encyclopedia of Imbar beside them: the same entries, as a reader's book (see Encyclopedia).
  static book(handbooks: Handbooks): Encyclopedia {
    const countries = Handbooks.read(handbooks.root, 'data/adventures/countries.json') as { countries: Land[] };
    return new Encyclopedia(handbooks, countries.countries.filter(c => c.heard),
      Encyclopedia.canon(handbooks.root, handbooks.vocabulary), HandbookPublisher.tongues());
  }
  // The names a wikilink in a scene script is resolved against (SceneModules.namesPath): each entry's name,
  // lower-cased, to the id a page opens it at (its anchor: Books.entry), the first of each name kept.
  static names(book: Encyclopedia): string {
    const names: Record<string, string> = {};
    for (const [id, w] of book.where()) { names[w.title.toLowerCase()] ??= HandbookHtml.anchor(id); }
    const sorted = Object.fromEntries(Object.entries(names).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));
    return `${JSON.stringify({ about: 'The encyclopedia\'s entries by name (lower-cased), each to the id a page '
      + 'opens it at: what a wikilink ([[label|Entry]]) in a scene script is resolved against as it is lowered. '
      + 'Written by bun scripts/encyclopedia-names.ts; test/small/wikilinks holds it to the book.', names: sorted },
    null, 1)}\n`;
  }
  static async encyclopedia(handbooks: Handbooks, out: string, trials = false) {
    await mkdir(out, { recursive: true });
    const html = new EncyclopediaHtml(HandbookPublisher.book(handbooks), trials);
    for (const c of html.book.chapters) { await writeFile(join(out, `${c.id}.html`), html.chapter(c)); }
    for (const b of EncyclopediaBooks.books) { await writeFile(join(out, `${b.id}.html`), html.bookPage(b)); }
    // Each entry on a page of its own (OR-12419), and the styles and script those pages share.
    const files = [...Object.entries(EncyclopediaHtml.entryFiles()),
      ...html.reading.ids.map(id => [EncyclopediaWords.leaf(id), html.entryPage(id)] as const)];
    await Promise.all(files.map(([name, text]) => writeFile(join(out, name), text)));
    await EncyclopediaMarks.write(handbooks.root, out);
    // The same content for the book in the frame, every entry a page of its own (OR-8504): a script setting it, so that
    // a page opened from its file (the contact sheets', a reader's own copy) reads it as a page served does.
    await writeFile(join(out, 'book.js'), `self.kyrieBook=${JSON.stringify(new EncyclopediaData(html.book,
      new EncyclopediaOrigins(handbooks.root)).data(trials))
      .replace(/</g, '\\u003c')};\n`);
    await writeFile(join(out, 'index.html'), html.landing());
  }
  // Who speaks each tongue (src/world/place-names.ts names the land's tongue by its people; Aenean is the makers' old
  // kingdom's, in which ruins, barrows and towers keep their names), and some plain words in it.
  static readonly speakers: Record<string, string> = { westron: 'the common tongue of men', quenya: 'the elves',
    khuzdul: 'the dwarves', aenean: 'the old kingdom, in its ruins and barrows' };
  static tongues(): Tongue[] {
    const plain = ['hill', 'river', 'wood', 'stone', 'ford', 'king', 'old', 'dark'];
    return Object.entries(tongues.languages).map(([id, l]) => {
      const words = l.vocabulary as Record<string, string | undefined>;
      return { id, name: l.name, family: l.family, description: l.description,
        speakers: this.speakers[id] ?? 'its own folk',
        words: plain.flatMap(w => words[w] ? [[w, words[w]] as [string, string]] : []) };
    });
  }
  static async markdown(handbooks: Handbooks, out: string) {
    await mkdir(out, { recursive: true });
    for (const b of handbooks.books) { await writeFile(join(out, `${b.id}.md`), `${HandbookMarkdown.book(b)}\n`); }
    const coverage = handbooks.coverage();
    await writeFile(join(out, 'README.md'), HandbookMarkdown.coverage(coverage));
    await writeFile(join(out, 'coverage.json'), `${JSON.stringify(coverage, null, 1)}\n`);
    await writeFile(join(handbooks.root, 'doc/architecture/capability-audit.md'),
      CapabilityAudit.markdown(CapabilityAudit.read(handbooks.root), coverage));
  }
}
