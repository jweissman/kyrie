import '../src/boot/preload';
import srd from '../data/sources/srd35/spells.json';
import concordance from '../data/sources/srd35/concordance.json';
import { Canon } from '../src/canon/canon';
import { SpellBook } from '../src/canon/spell-book';
import { familyHands, SpellFamilies, type Familiar } from '../src/looks/spell-families';
import { SpellFactsOf, type BookSpell } from '../src/looks/spell-facts';

// Every wizard's spell of the books by its family (OR-14336), from its own entry (SpellFamilies), kept in
// data/catalog/spell-families.json so that a run need read no book: under the name that the rules know it by, where they
// know it (ruled), and else by the book's (unruled); and those whose entry does not say enough, with what is missing.
// bun scripts/spell-families.ts [--check]
interface Listed { ruled: Record<string, Familiar>; unruled: Record<string, Familiar>; missing: Record<string, string> }
export class FamilyList {
  static readonly file = new URL('../data/catalog/spell-families.json', import.meta.url).pathname;
  private static readonly books = srd.spells as unknown as Readonly<Record<string, BookSpell>>;
  private static readonly named = concordance.spells as unknown as Readonly<Record<string, string>>;
  static made(): Listed {
    const ids = new Map<string, string[]>(), out: Listed = { ruled: {}, unruled: {}, missing: {} };
    for (const [id, key] of Object.entries(this.named)) {
      if (Canon.abilities[id]?.spell?.tradition === 'arcane') { ids.set(key, [...ids.get(key) ?? [], id]); }
    }
    for (const { key, name, how, why, parts } of SpellBook.book()) {
      const book = this.books[key]!;
      if (!('Sor/Wiz' in book.levels)) { continue; }
      if (!parts) { out.missing[name] = why; continue; }
      const { of, measure: { far, wide, lasts } } = parts, facts = SpellFactsOf.all(key, book);
      const told: Familiar = { family: familyHands[key] ?? SpellFamilies.of(parts, facts), of, far, wide,
        lasts: Number.isFinite(lasts) ? lasts : null, ...how === 'passably' && { guessed: why } };
      const ours = ids.get(key);
      if (ours) { for (const id of ours) { out.ruled[id] = told; } } else { out.unruled[key] = told; }
    }
    return out;
  }
  // A line to a spell, so that one put right is one line changed.
  static text(): string {
    const parts = Object.entries(this.made()).map(([part, all]) => {
      const lines = Object.entries(all).sort(([a], [b]) => a < b ? -1 : 1)
        .map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`);
      return `  ${JSON.stringify(part)}: {\n${lines.join(',\n')}\n  }`;
    });
    return `{\n${parts.join(',\n')}\n}\n`;
  }
  static async start([check]: readonly string[]): Promise<void> {
    if (check !== '--check') { await Bun.write(this.file, this.text()); return; }
    if (await Bun.file(this.file).text() !== this.text()) { throw new Error('spell-families.json is stale'); }
  }
}
if (import.meta.main) { await FamilyList.start(process.argv.slice(2)); }
