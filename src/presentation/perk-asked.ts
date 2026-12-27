import type { Act, Screen } from './screen-types';
import type { Candidate } from './promotion';
import type { Offered } from './offer';
import { TraitPerks } from '../rules/trait-perks';
import { Traits } from '../ports/traits';

// A perk to take, asked as the four (OR-8123; the owner, 9 December: "We don't seem to select perks"): a member who
// has gained a level at a sheltered rest has a perk to choose (Advancement.train), and the place's first page leads
// with the perks open to them, one row each (at most three, Advancement.perksAtOnce), until one is taken; the rest of
// the scene stays a page away. The first member with one to take is asked first, and the next after. A perk had been
// offered only on the character's page, under Advance, and no player found it there.
export class PerkAsked {
  // The candidates that take the first member's perks, of those the scene offers (none, where no one has one).
  static of(screen: Screen | undefined, live: readonly Candidate[]): Candidate[] {
    for (const m of screen?.party ?? []) {
      const takes = this.takes(m.acts), traits = new Set(takes.filter(a => this.trait(a)).map(a => a.command));
      const asked = live.filter(c => !!c.command && takes.some(a => a.command === c.command));
      // The one that comes of a trait of theirs first (OR-11094), as it is told above the rows.
      if (asked.length) { return asked.sort((a, b) => Number(traits.has(b.command)) - Number(traits.has(a.command))); }
    }
    return [];
  }
  // What is told as the perks are asked: whose they are, and that they are one choice (two rows had stood in a shrine
  // with no word that they came of the level or that only one could be had, and taking the second took the first away
  // unsaid: the impatient presser of 26 December, P101-P104; OR-11884); then of the one that comes of a trait of
  // theirs, the word it comes from and what it lets them do (PerkWord).
  static told(screen: Screen, primary: readonly { command?: string }[]): string | undefined {
    const led = new Set(primary.map(o => o.command));
    const [who, own = []] = screen.party.map(m => [m, this.takes(m.acts).filter(a => led.has(a.command))] as const)
      .find(([, acts]) => acts.length > 0) ?? [];
    if (!who) { return undefined; }
    const has = who === screen.party[0] ? 'You have' : `${who.name} has`;
    const lets = own.find(a => this.trait(a))?.about;
    return `${has} a perk to choose${own.length > 1 ? `, one of these` : ''}.${lets ? ` ${lets}` : ''}`;
  }
  // Whether the four ask it: the page is then the question's, and holds none of its rows for anything else.
  static asking(primary: readonly Pick<Offered, 'does'>[] = []): boolean { return primary.some(o => o.does === 'take_perk'); }
  private static trait(a: Act): boolean { return !!TraitPerks.of(Traits.declared(a.binds?.choice ?? '')); }
  private static takes(acts: readonly Act[]): Act[] {
    return this.all(acts).filter(a => a.does === 'take_perk' && a.command);
  }
  // The rows the four would lead with, the perks to take before them (and not again among them).
  static lead(screen: Screen | undefined, live: readonly Candidate[], rows: Offered[],
    offered: (c: Candidate) => Offered): Offered[] {
    const perks = this.of(screen, live).map(offered), asking = new Set(perks.map(o => o.choice));
    return [...perks, ...rows.filter(o => !asking.has(o.choice))];
  }
  private static all(acts: readonly Act[]): Act[] { return acts.flatMap(a => [a, ...this.all(a.children ?? [])]); }
}
