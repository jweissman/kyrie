import { HallLessons, type Choice } from '../../../src/survival/hall-lessons';
import type { Offered } from '../../../src/survival/hall-types';
import type { HallReels } from './hall-reels';
import type { Film } from './hall-told';

// The page of a level (DR-725, DR-726): what there is to choose, each with a moving picture of itself and a few words.
// Of a charm, it stands in the middle, and about it the slots that it can go to, with what each would become.
export class HallLevel {
  private cards: HTMLElement[] = [];
  private offers?: Offered;
  private films?: readonly Film[];
  // Whether it has been said that a charm stays where it is put.
  private warned = false;
  constructor(private readonly reels: HallReels, private readonly takes: (which: number) => void) {}
  private static made(tag: string, className: string, textContent = ''): HTMLElement {
    return Object.assign(document.createElement(tag), { className, textContent });
  }
  // The page of them, the words at once and the pictures when they have come.
  lays(offers: Offered): HTMLElement[] {
    const { charm } = offers, all = HallLessons.told(offers);
    this.offers = offers;
    this.cards = all.map(this.card.bind(this));
    this.pictures();
    return charm ? [this.middle(HallLessons.charms[charm]!.name), ...this.cards] : this.cards;
  }
  shows(films: readonly Film[]): void {
    this.films = films;
    this.pictures();
  }
  // What was offered has been taken, and its films with it.
  away(): void {
    [this.offers, this.films, this.cards] = [undefined, undefined, []];
    this.reels.away();
  }
  private pictures(): void {
    const { films, cards, reels, offers } = this;
    if (!films || !offers) { return; }
    const canvases = this.reels.shows(films, matchMedia('(prefers-reduced-motion: reduce)').matches);
    for (const [n, card] of cards.entries()) { card.querySelector('.hall-reel')!.replaceChildren(canvases[n] ?? ''); }
  }
  private middle(name: string): HTMLElement {
    const box = HallLevel.made('div', 'hall-charm');
    box.append(HallLevel.made('b', '', name), HallLevel.made('span', '', this.warned ? 'Where?' : 'Where? It stays there for good.'));
    this.warned = true;
    return box;
  }
  private card({ slot, name, says }: Choice, n: number): HTMLElement {
    const card = HallLevel.made('button', 'hall-card'), title = HallLevel.made('b', '', name);
    title.prepend(HallLevel.made('kbd', '', String(n + 1)));
    if (slot) { title.append(HallLevel.made('i', '', slot)); }
    card.append(HallLevel.made('div', 'hall-reel'), title, HallLevel.made('span', '', says));
    card.addEventListener('click', this.takes.bind(this, n));
    return card;
  }
}
