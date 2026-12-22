import { describe, expect, it } from 'bun:test';
import { BookLinks } from '../../scripts/book-links';
import { Ratchets } from '../../scripts/ratchet-ledger';
import { BookRepetition } from '../../scripts/book-repetition';

// Everything that can be a wikilink is one (the owner, 24 December: "Almost anything that _can_ be a wikilink should
// be. 'Quenya' reference under Elves? Link to Tongues page for Quenya."; OR-9992): the books link each entry the first
// time a place names it, as they are built (EncyclopediaLinks), and the places left naming an entry unlinked may only
// fall, chapter by chapter, a fall written back (`bun scripts/book-links.ts --write`) so that the count holds the gain.
describe('the books\' links', () => {
  const kept = Ratchets.group(BookLinks.prefix), { counts } = BookLinks.read(), data = BookRepetition.data();
  const entry = (id: string) => data.chapters.flatMap(c => c.sections).flatMap(function all(s): typeof s.entries & {} {
    return [...s.entries ?? [], ...(s.sections ?? []).flatMap(all)];
  }).find(e => e.id === id);
  it('leaves no more names unlinked than it did, chapter by chapter', () => {
    expect(Object.entries(counts).filter(([id, n]) => n > (kept[id] ?? 0)).map(([id, n]) => `${id} ${n} (kept ${kept[id]})`))
      .toEqual([]);
  });
  it('keeps no count above what is left, where it fell', () => {
    expect(Object.entries(counts).filter(([id, n]) => n < (kept[id] ?? 0)).map(([id, n]) => `${id} kept ${kept[id]}, now ${n}`))
      .toEqual([]);
  });
  it('links a people\'s tongue to its entry, its gifts to theirs and its callings to theirs', () => {
    const elf = entry('ancestry-elf')!;
    expect(elf.refs).toEqual(expect.arrayContaining(['tongue-quenya', 'class-mage', 'trait-lineage-nimble']));
    // A gift that shares its name with a trade (the gnome's Tinker) is never linked to the trade.
    expect(entry('ancestry-gnome')!.refs ?? []).not.toContain('background-tinker');
  });
  it('reads a capital at a sentence\'s head, or inside a longer name, as no name', () => {
    expect(entry('item-scroll-of-protection-from-evil')!.refs).toContain('ability-protection-from-evil');
    expect(entry('item-staff-of-cinders')!.facts).toContainEqual(['Spell DC bonus', '3']);
    expect(entry('condition-warded-from-chaos')!.facts?.find(([key]) => key === 'Modifiers')?.[1])
      .toContain('+2 to every save');
    expect(entry('ability-protection-from-chaos')!.facts?.find(([key]) => key === 'Effect')?.[1])
      .toContain('One ally');
    expect(entry('ability-sleep')!.refs ?? []).not.toContain('item-dice');
    expect((entry('ancestry-human')!.refs ?? []).filter(r => r.startsWith('background-'))).toEqual([]);
  });
});
