import { CallingPage } from '../../src/handbook/calling-page';
import { describe, expect, it } from 'bun:test';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { CatalogContext } from '../../src/item-catalog';
import { Handbooks } from '../../src/handbook/handbooks';
import { HandbookPublisher } from '../../src/handbook/publish';
import type { Entry, Section } from '../../src/handbook/model';
import { EncyclopediaHtml } from '../../src/handbook/encyclopedia-html';
import { EncyclopediaContents } from '../../src/handbook/encyclopedia-contents';
import { EncyclopediaWords } from '../../src/handbook/encyclopedia-words';

// OR-124, OR-7789 and OR-7812: breadth is not a pile of names. Every chapter has something worth reading,
// and the major kinds expose the particular lore or consequence that lets a reader tell one entry from another.
describe('the encyclopedia gives every part of Imbar a useful account', () => {
  const book = HandbookPublisher.book(new Handbooks(process.cwd(), CanonVocabulary.context(), CatalogContext.canon));
  const sections = (roots: Section[]): Section[] => roots
    .flatMap(section => [section, ...sections(section.sections ?? [])]);
  const entries = (chapter: string): Entry[] => sections(book.chapters.find(c => c.id === chapter)!.sections)
    .flatMap(section => section.entries ?? []);
  const entry = (id: string): Entry => book.chapters.flatMap(chapter => entries(chapter.id))
    .find(page => page.id === id)!;

  it('leaves no chapter as an index of empty names', () => {
    expect(book.chapters.map(chapter => chapter.id)).toEqual(['wonders', 'peoples', 'callings', 'perks', 'lives',
      'magic', 'arms', 'creatures', 'plants', 'conditions', 'history', 'gods', 'tongues', 'planes', 'lands']);
    for (const chapter of book.chapters) {
      const pages = entries(chapter.id);
      expect(pages.length).toBeGreaterThan(0);
      expect(pages.filter(page => !(page.text?.join('').trim() || page.parts?.length || page.facts?.length
        || page.rules?.join('').trim())).map(page => page.id)).toEqual([]);
    }
  });

  it('shows each kind through the information that makes it useful', () => {
    expect(entries('wonders').filter(page => page.id.startsWith('wonder:'))
      .filter(page => !page.facts?.some(([label]) => label === 'Approached')).map(page => page.id)).toEqual([]);
    expect(entries('peoples').filter(page => page.id.startsWith('ancestry:') && page.kind === 'playable ancestry')
      .filter(page => (page.text?.length ?? 0) < 4 || page.parts?.length).map(page => page.id)).toEqual([]);
    expect(entries('callings').filter(page => page.id.startsWith('class:'))
      .filter(page => (page.text?.length ?? 0) < 5 || page.parts?.length).map(page => page.id)).toEqual([]);
    expect(entries('lives').filter(page => page.id.startsWith('background-kind:')).length).toBeGreaterThanOrEqual(14);
    expect(entries('creatures').filter(page => page.id.startsWith('species:') && !page.text?.join('').trim())
      .map(page => page.id)).toEqual([]);
    expect(entries('plants').filter(page => page.id.startsWith('plant:') && !page.text?.join('').trim())
      .map(page => page.id)).toEqual([]);
    expect(entries('plants').filter(page => page.id.startsWith('plant:') && (page.text?.length ?? 0) > 1).length)
      .toBeGreaterThan(70);
  });

  it('keeps concrete lore that the old metadata filter erased', () => {
    expect(entry('species:turret').text?.join(' ')).toMatch(/engine/i);
    expect(entry('item:zoological_manual').text?.join(' ')).toMatch(/manual/i);
    expect(entry('trait:rhythm_rhyme').text?.join(' ')).toMatch(/status/i);
    expect(entry('tradition:mathematicians').parts?.map(([heading]) => heading))
      .toEqual(['Their practice', 'What remains']);
    expect(entries('gods').filter(page => !page.text?.join('').trim()).map(page => page.id)).toEqual([]);
    expect(entry('plane:imbar').text?.join(' ')).toMatch(/world under the sky/i);
  });
  it('links each article in Wonders to its own reading view', () => {
    const chapter = book.chapters.find(c => c.id === 'wonders')!;
    const markup = new EncyclopediaHtml(book).chapter(chapter);
    const links = [...markup.matchAll(/class="entry-link"><a href="\?entry=([^"]+)"/g)].map(match => match[1]);
    expect(links).toEqual(entries('wonders').map(e => e.id.replace(/[^a-zA-Z0-9]+/g, '-')));
  });
  it('gives every indexed entry a linked destination, including the rows in tables', () => {
    const html = new EncyclopediaHtml(book);
    const routes = new Map(book.chapters.map(c => [c.id,
      new Set([...html.chapter(c).matchAll(/href="(\?entry=[^"]+)"/g)].map(m => m[1]))]));
    const indexed = [...book.where()];
    expect(indexed.filter(([id, where]) => !routes.get(where.chapter)?.has(EncyclopediaWords.leaf(id)))).toEqual([]);
    const arms = html.chapter(book.chapters.find(c => c.id === 'arms')!);
    expect(arms).toMatch(/<tr class="item" id="item-battleaxe"><td>.*href="\?entry=item-battleaxe"/);
    expect(html.landing()).toContain('"arms.html?entry=item-battleaxe"');
  });
  // "What does 'In Play' mean? Everything is 'In Play'" (the owner, 15 December, OR-8608): no heading, lede or line of
  // the books says it; each section is named for what it holds.
  it('never says "in play"', () => {
    const said = book.chapters.flatMap(chapter => [...(chapter.lede ?? []), ...entries(chapter.id).flatMap(page =>
      [...page.text ?? [], ...(page.parts ?? []).flat(), ...page.rules ?? []].map(line => `${page.id}: ${line}`))]);
    expect(said.filter(line => /\bin play\b/i.test(line))).toEqual([]);
    expect(['ability:x', 'item:x', 'trait:x'].map(id => EncyclopediaHtml.rulesNamed(id, false))).toEqual(['Effect', 'Use',
      'Effect']);
  });
  // A section whose only children are its entries is one fold, its name the fold's head (OR-8606: "`Level 1 > 19
  // entries v` could logically be one folder"); one with groups under it keeps them apart.
  it('folds a section of entries alone under its own name', () => {
    const entry = (id: string): Entry => ({ id, title: id } as Entry);
    const level = EncyclopediaContents.li({ id: 'level-1', title: 'Level 1', entries: [entry('a'), entry('b')] } as Section);
    expect(level.match(/<details/g)).toHaveLength(1);
    expect(level).toMatch(/<summary><a href="#[^"]*">Level 1<\/a><span class="n">2<\/span><\/summary>/);
    expect(level).not.toContain('entries</summary>');
    const deep = EncyclopediaContents.li({ id: 'spells', title: 'Spells', entries: [entry('c')],
      sections: [{ id: 'level-1', title: 'Level 1', entries: [entry('a')] } as Section] } as Section);
    expect(deep).toContain('1 entry</summary>');
  });
  // A calling's page (OR-8607: "The first sentence can be an italicized epigram floating above … 'Its ways' is _not_ a
  // helpful heading … maybe better just to say 'Aspects'"): its first sentence the epigram, the rest one run of plain
  // prose, its ways told among its aspects, never under "Its ways".
  it('sets a calling as an epigram, one run of prose and its aspects', () => {
    expect(CallingPage.told(['A warrior stands.', 'They hold the line.', 'They are paid in bread.']))
      .toEqual({ epigram: 'A warrior stands.', prose: 'They hold the line. They are paid in bread.' });
    const page = CallingPage.html({ id: 'class:warrior', title: 'Warrior', text: ['A warrior stands. They hold.'],
      ways: [{ name: 'Steady', does: 'holds' }] } as unknown as Entry, x => x, { see: '', anchor: 'warrior' });
    expect(page).toContain('<p class="epigram">A warrior stands.</p>');
    expect(page).toContain('<p class="prose">They hold.</p>');
    expect(page).not.toContain('Its ways');
    expect(page).toContain('Aspects');
  });
});

