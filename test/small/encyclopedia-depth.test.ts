import { describe, expect, it } from 'bun:test';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { CatalogContext } from '../../src/item-catalog';
import { Handbooks } from '../../src/handbook/handbooks';
import { HandbookPublisher } from '../../src/handbook/publish';
import type { Entry, Section } from '../../src/handbook/model';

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
});
