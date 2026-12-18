import { describe, expect, it } from 'bun:test';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { CatalogContext } from '../../src/item-catalog';
import { Handbooks } from '../../src/handbook/handbooks';
import { HandbookPublisher } from '../../src/handbook/publish';
import { EncyclopediaHtml } from '../../src/handbook/encyclopedia-html';
import type { Section } from '../../src/handbook/model';
import { EncyclopediaHeads } from '../../src/handbook/encyclopedia-heads';

// Every section says at its head what it describes and holds (the owner, 24 December: "it would be great to have more
// content describing what a given section describes or includes"; OR-9998), and the Lives and Skills page set right
// (OR-9991: "profession names are not aligned with glyphs … something busted about text beneath 'SKILLS' header, it
// describes a specific rule relating to Mathematics perk but this should be the global skill table?").
const book = HandbookPublisher.book(new Handbooks(process.cwd(), CanonVocabulary.context(), CatalogContext.canon));
const sections = (ss: readonly Section[]): Section[] => ss.flatMap(s => [s, ...sections(s.sections ?? [])]);
const all = book.chapters.flatMap(c => sections(c.sections));
const lives = book.chapters.find(c => c.id === 'lives')!, skills = sections(lives.sections).find(s => s.id === 'skills')!;
describe('the books\' heads', () => {
  it('says at every section\'s head what it holds, its entries by name and its groups', () => {
    expect(all.length).toBeGreaterThan(100);
    expect(all.filter(s => !s.intro?.length).map(s => s.id)).toEqual([]);
    const dragons = all.find(s => s.id === 'species-dragon')!;
    expect(dragons.intro!.at(-1)).toMatch(/^Six entries: \[\[Dragon\|species:dragon\]\], /);
    const creatures = all.find(s => s.id === 'species')!;
    expect(creatures.intro!.at(-1))
      .toMatch(/^\d+ entries in (eleven|twelve) groups: Aberrations, Beasts, Celestials and \w+ more\.$/);
  });
  it('says what a section describes where nothing it is built with says so for the reader, tersely', () => {
    const said = (id: string) => all.find(s => s.id === id)!.intro!;
    expect(said('weapons')[0]).toBe('Every weapon a hand can hold: its harm, its kind and its weight.');
    expect(said('progression-mage')[0]).toBe('What a mage gains, level by level.');
    expect(Object.values(EncyclopediaHeads.said).filter(p => p.split(/\s+/).length > 25)).toEqual([]);
  });
  it('leaves no group the peoples emptied (the humanoids)', () => {
    expect(all.filter(s => !s.entries?.length && !s.table && !s.sections?.length).map(s => s.id)).toEqual([]);
  });
  it('sets the skills as one table under SKILLS, never one perk\'s rule (OR-9991)', () => {
    expect(skills.table!.head).toEqual(['Skill', 'What it is for', 'Brought by', 'Tools of the trade']);
    expect(skills.table!.ids!.length).toBeGreaterThan(12);
    expect(skills.intro![0]).toMatch(/^What a companion knows how to do/);
    expect(skills.intro!.join(' ')).not.toMatch(/Mathematical checks|Mathematician/);
    const maths = skills.table!.rows[skills.table!.ids!.indexOf('skill:mathematics')]!;
    expect(maths[1]).toMatch(/Trained attempts face at least DC 30/);
  });
  it('centres a name\'s glyph on its name, the link holding both (OR-9991)', () => {
    expect(EncyclopediaHtml.css).toContain('.entry h3 > a.entry-name { display: inline-flex; align-items: center;');
    const page = new EncyclopediaHtml(book).chapter(lives);
    expect(page).toMatch(/<h3><a class="entry-name" href="\?entry=background-kind-wild"><svg class="emblem"/);
  });
});
