import { Sentences } from '../../src/presentation/sentences';

// What a band does with a telling longer than its three lines (OR-14112): it goes up over the painting's foot, the
// choices standing still on its own, and leaves the painting a third of the window at the least. What is more than that
// is told after it, a press or Space going on, and it is broken between two sentences and never inside one. Once the
// reader turns to the choices, by a key or by the hand, it settles to what its first three lines hold; a press brings
// it up.
export class ClassicalTelling {
  static readonly settled = 3;
  // The first sentence shown.
  private static from = 0;
  // The first after them.
  private static to = 0;
  static column(): HTMLElement | null { return document.querySelector('.focus .told-col'); }
  // A paragraph's sentences, each with the space after it.
  static split(text: string): string[] {
    const all = Sentences.split(text);
    let at = 0;
    return all.map((s, i) => {
      const from = at;
      at = i + 1 < all.length ? text.indexOf(all[i + 1]!, from + s.length) : text.length;
      return text.slice(from, at);
    });
  }
  // The telling's sentences, each by the pieces of it: a name marked within one is a piece of its own.
  private static read(told: HTMLElement): HTMLElement[][] {
    return [...told.querySelectorAll('p')].flatMap(p => {
      if (!p.querySelector('[data-piece]')) { ClassicalTelling.piece(p); }
      return Object.values(Object.groupBy(p.querySelectorAll<HTMLElement>('[data-piece]'), s => s.dataset.piece!)) as HTMLElement[][];
    });
  }
  private static piece(p: Element) {
    const walk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), texts: Text[] = [];
    const left = ClassicalTelling.split(p.textContent);
    while (walk.nextNode()) { texts.push(walk.currentNode as Text); }
    let of = 0;
    for (const t of texts) {
      const pieces: HTMLElement[] = [];
      for (let words = t.data; words && of < left.length;) {
        const s = Object.assign(document.createElement('span'), { textContent: words.slice(0, left[of]!.length) });
        s.dataset.piece = String(of);
        pieces.push(s);
        words = words.slice(s.textContent.length);
        left[of] = left[of]!.slice(s.textContent.length);
        if (!left[of]) { of++; }
      }
      t.replaceWith(...pieces);
    }
  }
  // As many sentences from there as have room, and one at the least. The rest are out of sight and still in the page,
  // for a reader that reads aloud.
  static lay() {
    const told = ClassicalTelling.column();
    if (!told) { return; }
    const all = ClassicalTelling.read(told), room = ClassicalTelling.room(told);
    let to = all.length;
    ClassicalTelling.show(all, to);
    while (to > ClassicalTelling.from + 1 && told.scrollHeight > room + 1) {ClassicalTelling.show(all, --to);}
    told.toggleAttribute('data-before', ClassicalTelling.from > 0);
    told.toggleAttribute('data-after', to < all.length);
    ClassicalTelling.to = to;
  }
  private static show(all: HTMLElement[][], to: number) {
    all.forEach((pieces, i) => {
      for (const s of pieces) { s.toggleAttribute('data-off', i < ClassicalTelling.from || i >= to); }
    });
  }
  private static room(told: HTMLElement): number {
    const pane = told.closest<HTMLElement>('.focus')!, own = getComputedStyle(pane);
    if (document.documentElement.dataset.settled) {
      return parseFloat(getComputedStyle(told).lineHeight) * ClassicalTelling.settled;
    }
    const most = window.innerHeight * parseFloat(own.getPropertyValue('--band-most')) / 100;
    const name = pane.querySelector<HTMLElement>('.place-name')!.offsetHeight;
    const rows = own.display === 'grid' ? 0 : pane.querySelector<HTMLElement>('.do-col')!.offsetHeight;
    return most - name - rows - parseFloat(own.paddingTop) - parseFloat(own.paddingBottom);
  }
  static settle() {
    if (document.documentElement.dataset.settled) { return; }
    document.documentElement.dataset.settled = 'true';
    ClassicalTelling.from = 0;
    ClassicalTelling.lay();
  }
  // The telling is pressed: brought up again where it had settled, else gone on with, and from its end round
  // to its head.
  static press() {
    const told = ClassicalTelling.column(), settled = document.documentElement.dataset.settled;
    delete document.documentElement.dataset.settled;
    ClassicalTelling.from = settled || !told?.hasAttribute('data-after') ? 0 : ClassicalTelling.to;
    ClassicalTelling.lay();
  }
}
