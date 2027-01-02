import { HallLessons, type Choice } from '../../../src/survival/hall-lessons';
import type { Offered } from '../../../src/survival/hall-types';
import type { Word } from '../../../src/survival/hall-sentence';
import { LaneDrawn } from '../pack/lane-drawn';
import type { HallReels } from './hall-reels';
import type { Film } from './hall-told';

// The page of a level (DR-725, DR-726): what there is to choose, each with a moving picture of itself and a few words.
// Of a charm, it stands in the middle, and about it the slots that it can go to, with what each would become.
export class HallLevel {
  private cards: HTMLElement[] = [];
  // Those that came before the page was laid.
  private readonly early = new Map<number, Film>();
  // Whether it has been said that a charm stays where it is put.
  private warned = false;
  constructor(private readonly reels: HallReels,
    private readonly takes: (which: number) => void) {}
  private static made(tag: string, className: string, textContent = ''): HTMLElement {
    return Object.assign(document.createElement(tag), { className, textContent });
  }
  // The page of them, the words at once and the pictures when they have come.
  lays(offers: Offered): HTMLElement[] {
    const { charm } = offers, all = HallLessons.told(offers);
    this.cards = all.map((choice, n) => this.card(choice, n, offers.words?.[n]));
    for (const [n, film] of this.early) { this.shows(film, n); }
    this.early.clear();
    return charm ? [this.middle(HallLessons.charms[charm]!.name), ...this.cards] : this.cards;
  }
  // The picture of one of them has come.
  shows(film: Film, n: number): void {
    if (!this.cards.length) { this.early.set(n, film); return; }
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches, card = this.cards[n];
    if (card) { card.querySelector('.hall-reel')!.replaceChildren(this.reels.shows(film, n, still)); }
  }
  // What was offered has been taken, and its films with it.
  away(): void {
    this.cards = [];
    this.early.clear();
    this.reels.away();
  }
  private middle(name: string): HTMLElement {
    const box = HallLevel.made('div', 'hall-charm');
    box.append(HallLevel.made('b', '', name), HallLevel.made('span', '',
      this.warned ? 'Where?' : 'Where? It stays there for good.'));
    this.warned = true;
    return box;
  }
  // With the sentence of what would stand in the slot then, and what the charm changes of it lit.
  private card({ slot, name, says, works }: Choice, n: number, words?: readonly Word[]): HTMLElement {
    const card = HallLevel.made('button', 'hall-card'), title = HallLevel.made('b', '', name);
    title.prepend(HallLevel.made('kbd', '', String(n + 1)));
    if (slot) { title.append(HallLevel.made('i', '', slot)); }
    card.append(HallLevel.made('div', 'hall-reel'), title, HallLevel.made('span', '', says));
    if (words) { card.append(LaneDrawn.small(words)); }
    if (works) { card.append(HallLevel.made('em', '', works)); }
    card.addEventListener('click', this.takes.bind(this, n));
    return card;
  }
}
