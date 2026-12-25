import { describe, expect, it } from 'bun:test';
import { BookRepetition } from '../../scripts/book-repetition';
import worked from '../../data/catalog/items/implements.generated.json';
import wonders from '../../data/catalog/items/wonders.json';
import arcana from '../../data/catalog/items/arcana.json';
import { BookPeek } from '../../src/presentation/book-peek';
import type { BookEntry, BookSection } from '../../src/presentation/books';
import type { ItemKind } from '../../src/rules/catalog-schema';

// The owner, 28 December (asks/2026-12-22-sheet-encyclopedia-loops.md): "lead with the narrative description and _then_
// the literal engine effects ... we always need to show the effect", and "I couldn't find _staff of power_ under magic
// items". What a thing does as a fight is fought (its hooks) had been said nowhere: of eighteen, the Staff of Power's
// 3d6 of force and all the Sword of Ages does.
const at: { path: string[]; entry: BookEntry }[] = [];
const walk = (sections: readonly BookSection[], path: string[]) => {
  for (const s of sections) {
    for (const entry of s.entries ?? []) { at.push({ path: [...path, s.title], entry }); }
    walk(s.sections ?? [], [...path, s.title]);
  }
};
for (const c of BookRepetition.data().chapters) { walk(c.sections, [c.title]); }
const items = { ...wonders.items, ...worked.items, ...arcana.items } as unknown as Record<string, ItemKind>;
const anchor = (id: string) => `item-${id.replace(/_/g, '-')}`;

describe('what the encyclopedia says a thing does', () => {
  it('says what every thing of power does as a fight is fought, and what bearing it gives', () => {
    // Three are not in the book at all, since half of what they do is not played yet (their catalog's `unsupported`).
    const told = Object.entries(items).filter(([, i]) => !i.unsupported && (i.hooks || i.modifiers || i.grants));
    const mute = told.map(([id]) => anchor(id))
      .filter(id => !at.some(x => x.entry.id === id && x.entry.rules?.length));
    expect(mute).toEqual([]);
    const staff = at.find(x => x.entry.id === 'item-staff-of-power')!.entry.rules!.join(' ');
    expect(staff).toContain('Intelligence +6.');
    expect(staff).toMatch(/On landing a blow, 3d6 \(3–18\) force damage to the one struck/);
    // What acts as a fight begins falls on its bearer, whoever its effect was written for (Battle's setting out).
    expect(at.find(x => x.entry.id === 'item-wardstone')!.entry.rules).toEqual(
      ['As a fight begins, its bearer is warded for 3 turns.']);
  });
  it('has every staff of power on the one shelf, the relics among them', () => {
    const shelf = at.filter(x => x.path.at(-1) === 'Staves').map(x => x.entry.title);
    const staves = Object.values(items).filter(i => i.weapon?.kind === 'staff').map(i => i.name);
    expect(staves.filter(s => !shelf.includes(s))).toEqual([]);
    expect(shelf).toContain('Staff of Power');
  });
  it('peeks at what a thing is told of first, then what it does, from the fullest of its entries', () => {
    const fullest = (id: string) => at.filter(x => x.entry.id === id).map(x => x.entry)
      .reduce((a: BookEntry | undefined, b) => BookPeek.fuller(a, b), undefined)!;
    const robe = BookPeek.said(BookPeek.of(fullest('item-robe-of-the-archmagi')))!;
    expect(robe).toMatch(/^armor: A legendary robe .*\. Armour class 3\. Intelligence \+4\./);
    // Nothing with an effect peeks without it.
    expect(at.filter(x => x.entry.rules?.length && !BookPeek.of(x.entry).does).map(x => x.entry.id)).toEqual([]);
  });
});
