import type { BuildAsked, BuildTold } from '../../../src/presentation/build-told';
import { BuildPage } from '../pack/build-page';
import type { HallReels } from './hall-reels';
import type { Film, FilmAsked } from './hall-told';

// What the page of a level asks: that one of all that is offered is taken, and into which place; a film of one in
// another place than its own; and whether their things lie over it, and have the keys.
interface Asks { takes(which: number, into?: number): void; films(asked: FilmAsked): void; deaf(): boolean }

// The page of a level (DR-725, DR-773): what there is to choose at the head, each with a moving picture of itself, and
// under it how one fights, in the same lines as on the page of one's things. One that is taken goes along those lines,
// and its picture and its words are of where it would go.
export class HallLevel {
  private readonly root = document.createElement('div');
  private page?: BuildPage | undefined;
  // What there is to be told before the page was laid; and each film that has come, by its card and its place.
  private early?: BuildTold | undefined;
  private readonly films = new Map<string, Film>();
  constructor(private readonly reels: HallReels, private readonly asks: Asks) { this.root.className = 'pack-page build-level'; }
  // The page of them, the words at once and the pictures when they have come.
  lays(): HTMLElement {
    const { asks: { deaf } } = this;
    this.root.replaceChildren();
    this.page = new BuildPage(this.root, this.asked.bind(this), this.root, { aims: this.aims.bind(this), deaf });
    this.told();
    return this.root;
  }
  hears(told: BuildTold): void {
    this.early = told;
    this.films.clear();
    this.reels.away();
    this.told();
  }
  // Whichever is the later of the two, the page and what there is to be told on it.
  private told(): void {
    const { early: told, page } = this;
    if (!told || !page) { return; }
    page.hears({ told });
    for (const [n, id] of told.offers!.entries()) {
      const card = this.card(n)!;
      for (const near of ['pointerenter', 'focus']) { card.addEventListener(near, this.reels.first.bind(this.reels, n)); }
      this.aims(id, told.things[id]!.first, true);
    }
  }
  // Whether one of them is in the hand, which Escape lets go of first.
  get holds(): boolean { return this.root.matches('.hall-told:not([hidden]) > [data-holds]'); }
  private card(n: number): HTMLElement | undefined {
    return this.root.querySelectorAll<HTMLElement>('.build-offers > *')[n];
  }
  // By its number.
  press(n: number): void { if (!this.asks.deaf()) { this.page?.number(n); } }
  private asked(asked: BuildAsked): void {
    if (!('puts' in asked)) { return; }
    const { offers, things } = this.early!, line = things[asked.puts]?.at[asked.at], n = offers!.indexOf(asked.puts);
    this.asks.takes(line?.offered?.n ?? n, asked.at ? Number(asked.at.split('-')[1]) : undefined);
  }
  private static of(card: number, at = ''): string { return `${card} ${at}`; }
  // Where each card's would go now.
  private readonly at = new Map<number, string | undefined>();
  // One of them would go to a place now, and is seen there; first: the films of these are on their way already.
  private aims(id: string, at?: string, first = false): void {
    const card = this.early!.offers!.indexOf(id), film = this.films.get(HallLevel.of(card, at));
    this.at.set(card, at);
    if (film) { this.draws(film, card); } else if (!first) {
      this.asks.films({ card, n: this.early!.things[id]!.at[at!]!.offered!.n, at: at! });
    }
  }
  private draws(film: Film, n: number): void {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.card(n)?.querySelector('.hall-reel')!.replaceChildren(this.reels.shows(film, n, still));
  }
  // The picture of one of them has come.
  shows({ film, card, at }: { film: Film; card: number; at?: string }): void {
    this.films.set(HallLevel.of(card, at), film);
    if (this.page && this.at.get(card) === at) { this.draws(film, card); }
  }
  // What was offered has been taken, and its films with it.
  away(): void {
    this.page?.ends();
    [this.page, this.early] = [undefined, undefined];
    this.films.clear();
    this.reels.away();
  }
}
