import { describe, expect, it } from 'bun:test';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { CatalogContext } from '../../src/item-catalog';
import { Handbooks } from '../../src/handbook/handbooks';
import { HandbookPublisher } from '../../src/handbook/publish';
import { EncyclopediaData } from '../../src/handbook/encyclopedia-data';
import { DrawnEmblems } from '../../src/presentation/drawn-emblems';
import { Emblems } from '../../src/presentation/emblems';
import { Books, type BookEntry, type BookSection } from '../../src/presentation/books';

// The emblem census (OR-8505; the owner, 13 December: "lots of things don't have emblems"): every entry of the book
// its emblem from the one language (EncyclopediaEmblems: the owner's drawn emblem of its category, else its line glyph,
// else the emblem of what it is a kind of), never a blank; and how many stand on nothing nearer than the emblem of the
// part of the book they are in (a land the world's, a rope the things'), a count that only falls as the language grows
// (the owner's sheets to come: OR-8511). Where a part's emblem is the thing's own (a plant, a perk, a people, a
// calling) it is no stand-in.
const data = new EncyclopediaData(HandbookPublisher.book(new Handbooks(process.cwd(), CanonVocabulary.context(),
  CatalogContext.canon))).data();
const own = new Set(['plants', 'perks', 'peoples', 'callings']);
const all = (ss: readonly BookSection[]): BookEntry[] => ss.flatMap(s => [...s.entries ?? [],
  ...all(s.sections ?? [])]);
const entries = data.chapters.flatMap(c => all(c.sections).map(e => ({ e, chapter: c.id })));
// Stood on their part's emblem alone, at most (10 December: 1,384 had none at all, then 0; 584 on the part's;
// 578 with the bodies' own blows by theirs, 28 December; 554 with a creature's traits by what they say of its body,
// six new ones among them, 25 December; 547 with a potion by the bottle it is in, the loadouts' rope, bag, dust and
// javelins among them, 25 December; 546 with a wooded country by what grows there, one country more among them).
const kept = 546;
describe('the emblem census', () => {
  it('gives every entry of the book its emblem from the one language, never a blank', () => {
    expect(entries.length).toBeGreaterThan(2000);
    expect(entries.filter(({ e }) => !e.category).map(({ e }) => e.id)).toEqual([]);
    expect(entries.filter(({ e }) => !DrawnEmblems.of(e.category) && !Emblems.has(e.category!)).map(({ e }) => e.id))
      .toEqual([]);
  });
  it('stands no more entries on their part\'s emblem alone than it did (it only falls)', () => {
    const parted = entries.filter(({ e, chapter }) => !own.has(chapter) && e.category === Books.part(chapter)?.emblem);
    expect(parted.length).toBeLessThanOrEqual(kept);
  });
});
