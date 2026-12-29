import { useLayoutEffect, type RefObject } from 'react';
import { Scrolled } from './scrolled';
import { HeadWatch } from './head-watch';

// The place's head gives way, never the rows nor the newest telling (OR-8718, the lead's call of 19 December). Where
// the panel stands under the head (a phone, an upright tablet), the panel is never less tall than what it must hold
// (--need: the newest paragraph whole, OR-243, and the rows under it with their reserved line); where the head as it
// is would stand in that room, it is set smaller and lifted into the band over the safe zone (lifted: it is read, never
// touched), its name, where, when and how deep, the purse and the aim; then without the aim (least), each as wide as
// what stands beside it leaves (the rail, the game's mark); and last, should even that not do, cut at its foot rather
// than drawn under the telling. And once lifted on a screen it stays so there: it had been given back its full size on
// every page with little told, and stood at three heights and in two hands over a new life's first fifteen pages at
// 390, whoever is here moved with it at each (29 December, OR-12476). At 390 by 844 Wenna's eight lines and the four
// rows had needed 608 px beside a head of 233, and Strike a match stood past the window's foot, reached by the keys
// alone. The painting stays whole behind; what the head leaves out is the Book's and the telling's. Beside the panel
// (a wide screen) the head has its own room and is never set smaller.
// All that is told has the room too, as far as three tenths of the screen (--told-high, rest.css; OR-10892, the
// phone run of 28 December: Morrow's surrender, eleven lines, in a box of a line and a half under a head of 140 px),
// and gives it back before the head is cut, and wherever it would come up under the rail over it.
// Each measure is written on the part that stands by it, never on the page while it is tried: written there, every one
// had the whole page styled again before the next could be read, twelve times a fit and a fit twice an act, a quarter
// of an act's settling at 390 (OR-12923). Those parts keep them to themselves (rest.css, @property).
export class HeadYield {
  static readonly steps = ['lifted', 'least'] as const;
  // The screen it was last lifted on, by its size.
  private static lifted = '';
  // Between the head's foot and the telling's top, and between the head and what stands beside it.
  static readonly clear = 8;
  // What may stand beside the head: the rail's marks, its lenses taken up, and the game's mark in its corner.
  static readonly beside = '.scene-rail, .scene-rail.unfolded > .lenses-fold, .game-mark';
  static use(page: RefObject<HTMLElement | null>, key: unknown) {
    useLayoutEffect(() => {
      const el = page.current;
      if (!el) { return undefined; }
      const watch = new HeadWatch(el, HeadYield.kept.bind(HeadYield, el), () => HeadYield.stands(el));
      return watch.stop.bind(watch);
    }, [page, key]);
  }
  // The telling where it was scrolled to, whatever is tried of its height on the way: tried taller for a moment, it had
  // been let back to where the taller column ends, and its height at last being what it was, nothing brought it down
  // again (OR-11203: what came of an act that led to a new place, under the foot of the column).
  private static kept(el: HTMLElement): string {
    const bar = HeadYield.bar(el);
    const told = el.querySelector<HTMLElement>('.world-body > .focus > .glance > .told-col'), at = told?.scrollTop ?? 0;
    HeadYield.fit(el);
    if (told && told.scrollTop !== at) { told.scrollTop = at; }
    return HeadYield.stands(el, bar);
  }
  private static bar(el: HTMLElement): string {
    return HeadYield.by(el)[0]?.style.getPropertyValue('--bar-now') ?? '';
  }
  // What a fit reads of the page, as it stands: the bar's height a fit begins from, and each part's box. A fit that
  // would begin where the last one ended, over the same boxes, would only end there again.
  private static stands(el: HTMLElement, bar = HeadYield.bar(el)): string {
    const parts = el.querySelectorAll('.world-bar, .title-block, .focus, .focus > .glance > :is(.told-col, .do-col), '
      + `.focus > .glance > .told-col > *, .surface .portraits, ${HeadYield.beside}`);
    return [bar, ...Array.from([el, ...parts], e => {
      const r = e.getBoundingClientRect();
      return `${r.x} ${r.y} ${r.width} ${r.height}`;
    })].join();
  }
  static fit(el: HTMLElement) {
    HeadYield.tried(el);
    HeadYield.settled(el);
  }
  private static tried(el: HTMLElement) {
    const card = el.querySelector<HTMLElement>('.world-bar > .title-block');
    const focus = el.querySelector<HTMLElement>('.world-body > .focus');
    const told = focus?.querySelector<HTMLElement>(':scope > .glance > .told-col');
    const rows = focus?.querySelector<HTMLElement>(':scope > .glance > .do-col');
    HeadYield.set(el, card, undefined);
    if (!card || !focus || !told || !rows) { focus?.style.removeProperty('--need'); delete el.dataset.over; return; }
    Scrolled.newest(told);
    Scrolled.write(told, '--told-high', Scrolled.all(told));
    HeadYield.need({ focus, told, rows });
    HeadYield.underRail(el, { focus, told, rows });
    // Beside the panel, not over it (a wide screen): the head keeps its room, and the panel its own measure.
    if (focus.getBoundingClientRect().left >= card.getBoundingClientRect().right) { delete el.dataset.over; return; }
    el.dataset.over = '';
    // Who is here stands under the rail's foot once the head is set smaller (rest.css, --faces-top), and under its
    // lenses taken up where they stand under it (OR-9600: at 390 the strip had covered the wolves' likeness).
    const rail = el.querySelector<HTMLElement>('.scene-rail')?.getBoundingClientRect();
    const strip = el.querySelector<HTMLElement>('.scene-rail.unfolded > .lenses-fold')?.getBoundingClientRect();
    const foot = Math.max(rail?.bottom ?? 0, strip?.height ? strip.bottom : 0);
    if (rail?.height) { Scrolled.write(el, '--rail-foot', Math.ceil(foot - el.getBoundingClientRect().top)); }
    else { el.style.removeProperty('--rail-foot'); }
    // With the lenses taken up under the rail, the head under them is set smaller at once, so that the lens's telling
    // and rows keep the room the strip takes (OR-9600).
    const { innerWidth, innerHeight } = window, screen = `${innerWidth} ${innerHeight}`;
    if (HeadYield.lifted !== screen && !(strip?.height && rail && strip.top >= rail.bottom)
      && HeadYield.fits(el, card, focus)) { return; }
    HeadYield.lifted = screen;
    for (const step of HeadYield.steps) {
      HeadYield.set(el, card, step);
      HeadYield.widen(el, card);
      if (HeadYield.fits(el, card, focus)) { return; }
    }
    // With the head at its least and still no room, the telling gives back what it takes past its newest paragraph.
    HeadYield.giveBack({ focus, told, rows }, HeadYield.foot(el, card) - HeadYield.room(focus));
    if (HeadYield.fits(el, card, focus)) { return; }
    const room = HeadYield.room(focus) - card.getBoundingClientRect().top;
    Scrolled.write(card, '--head-h', Math.max(0, Math.floor(room)));
  }
  // Who stands by the bar: who is here, under it, and the panel. The bar's height is told to them alone (--bar-now), as
  // each step is tried and as the fit ends; whoever comes to stand there after is fitted before it is seen (HeadWatch).
  // The page had been told it too, and all of the page was styled again for that, twice over as a new place's page was
  // drawn (OR-13486).
  private static by(el: HTMLElement): NodeListOf<HTMLElement> {
    return el.querySelectorAll('.world-body > .focus, .surface :is(.portraits, .lens-strip)');
  }
  private static settled(el: HTMLElement) {
    const bar = el.querySelector<HTMLElement>('.world-bar');
    if (bar) { HeadYield.told(el, bar); }
  }
  private static told(el: HTMLElement, bar: HTMLElement) {
    const tall = Math.ceil(bar.getBoundingClientRect().height);
    for (const part of HeadYield.by(el)) { Scrolled.write(part, '--bar-now', tall); }
  }
  // Whether the head's foot, or who is here under it, stands clear of the telling, the head's bar measured as it now
  // is.
  private static fits(el: HTMLElement, card: HTMLElement, focus: HTMLElement): boolean {
    HeadYield.told(el, card.parentElement!);
    return HeadYield.foot(el, card) <= HeadYield.room(focus);
  }
  private static foot(el: HTMLElement, card: HTMLElement): number {
    const faces = el.querySelector<HTMLElement>('.surface .portraits')?.getBoundingClientRect();
    return Math.max(card.getBoundingClientRect().bottom, faces?.height ? faces.bottom : 0);
  }
  // What the panel must hold, written on it (--need): the telling's least (rest.css) and the rows under it.
  private static need({ focus, told, rows }: Record<'focus' | 'told' | 'rows', HTMLElement>) {
    const f = getComputedStyle(focus);
    Scrolled.write(focus, '--need', Math.ceil(parseFloat(getComputedStyle(told).minHeight) + rows.offsetHeight
      + parseFloat(f.paddingTop) + parseFloat(f.paddingBottom)));
  }
  // What the telling takes past its newest paragraph given back, as many pixels as it stands over what is above it.
  private static giveBack(at: Record<'focus' | 'told' | 'rows', HTMLElement>, over: number) {
    const least = parseFloat(getComputedStyle(at.told).minHeight);
    Scrolled.write(at.told, '--told-high', Math.max(0, Math.floor(least - over)));
    HeadYield.need(at);
  }
  // Never up under the rail where it stands over the panel (a phone): the first line had lain behind its marks.
  private static underRail(el: HTMLElement, at: Record<'focus' | 'told' | 'rows', HTMLElement>) {
    const rail = el.querySelector<HTMLElement>('.scene-rail')?.getBoundingClientRect();
    if (!rail?.height || rail.top > at.rows.getBoundingClientRect().top) { return; }
    const over = rail.bottom - HeadYield.room(at.focus);
    if (over > 0) { HeadYield.giveBack(at, over); }
  }
  private static room(focus: HTMLElement): number {
    return focus.getBoundingClientRect().top + parseFloat(getComputedStyle(focus).paddingTop) - HeadYield.clear;
  }
  // As wide as what stands beside it leaves (its own room, --rail-room, is kept for the rail's widest).
  private static widen(el: HTMLElement, card: HTMLElement) {
    const head = card.getBoundingClientRect();
    const by = [...el.ownerDocument.querySelectorAll<HTMLElement>(HeadYield.beside)].map(b => b.getBoundingClientRect())
      .filter(b => b.width && b.top < head.bottom && b.bottom > head.top && b.left > head.left).map(b => b.left);
    if (by.length) { Scrolled.write(card, '--head-w', Math.floor(Math.min(...by) - HeadYield.clear - head.left)); }
  }
  private static set(el: HTMLElement, card: HTMLElement | null, step: string | undefined) {
    for (const p of ['--head-w', '--head-h']) { card?.style.removeProperty(p); }
    if (step) { el.dataset.head = step; } else { delete el.dataset.head; }
  }
}
