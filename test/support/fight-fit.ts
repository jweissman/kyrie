/// <reference lib="dom" />
import type { Page } from 'playwright-core';

// Whether a fight fits its window (OR-4281): every card, every row and every word of it inside the window, and inside
// each box that clips it. A box that hides what overflows it (overflow hidden or clip, an ellipsis) and cuts words is
// a fault, as the window's edge is: the old census had exempted clipped text, which is how the owner's fight of 29
// November, the company's cards run off the right edge, was missed. A box that scrolls on its own axis does not cut
// what lies beyond its fold, which scrolling shows (its fade says it goes on); but a foe's name and intent are in view
// as the fight is first drawn.
export class FightFit {
  static async faults(page: Page, whole = true, root = '.fight'): Promise<string[]> {
    return page.evaluate(([whole, root]) => {
      const out: string[] = [], W = innerWidth, H = innerHeight;
      const fight = document.querySelector(root);
      if (!fight) { return ['no fight drawn']; }
      const name = (e: Element) => {
        const text = (e.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40);
        return `${e.tagName.toLowerCase()}.${[...e.classList].join('.')} "${text}"`;
      };
      const shown = (e: Element) => {
        const s = getComputedStyle(e), r = e.getBoundingClientRect();
        return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0;
      };
      // The leaves that carry words, each word's own extent (a text node's range, not its block's).
      const words: [Element, DOMRect][] = [];
      const walker = document.createTreeWalker(fight, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (!(n.textContent ?? '').trim() || !n.parentElement || !shown(n.parentElement)) { continue; }
        const range = document.createRange(); range.selectNodeContents(n);
        for (const r of range.getClientRects()) { if (r.width > 0) { words.push([n.parentElement, r]); } }
      }
      const boxes: [Element, DOMRect][] = [...fight.querySelectorAll('.fighter, .hand-menu > *, .status > *, .beat, .turn')]
        .filter(shown).map(e => [e, e.getBoundingClientRect()]);
      for (const [e, r] of [...words, ...boxes]) {
        if (r.left < -0.5 || r.right > W + 0.5) {
          out.push(`past the window's ${r.left < 0 ? 'left' : 'right'} edge (${Math.round(r.left)}–${Math.round(r.right)} of ${W}): ${name(e)}`);
          continue;
        }
        // Under the window's foot is a fault unless a box that scrolls holds it (its fold, which scrolling shows).
        const scroller = (() => { for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) {
          const y = getComputedStyle(a).overflowY; if (y === 'auto' || y === 'scroll') { return a; } } return undefined; })();
        if (r.bottom > H + 0.5 && !(scroller && scroller.getBoundingClientRect().bottom <= H + 0.5)) {
          out.push(`under the window's foot (${Math.round(r.bottom)} of ${H}): ${name(e)}`); continue;
        }
        // Each ancestor that clips: one that hides its overflow cuts, on either axis; one that scrolls cuts only across
        // (what lies past its fold is clipped to it, for the boxes above it).
        let top = r.top, bottom = r.bottom;
        for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) {
          const s = getComputedStyle(a), b = a.getBoundingClientRect();
          const hides = (v: string) => v === 'hidden' || v === 'clip';
          const x = s.overflowX !== 'visible';
          const y = hides(s.overflowY);
          if (s.overflowY === 'auto' || s.overflowY === 'scroll') {
            top = Math.max(top, b.top); bottom = Math.min(bottom, b.bottom);
            if (bottom <= top) { break; }
          }
          if (x && (r.left < b.left - 0.5 || r.right > b.right + 0.5)) {
            out.push(`cut across by ${name(a).split(' "')[0]} (${Math.round(r.left)}–${Math.round(r.right)} in ${Math.round(b.left)}–${Math.round(b.right)}): ${name(e)}`);
            break;
          }
          if (y && (top < b.top - 0.5 || bottom > b.bottom + 0.5)) {
            out.push(`cut at the foot by ${name(a).split(' "')[0]} (${Math.round(bottom)} of ${Math.round(b.bottom)}): ${name(e)}`);
            break;
          }
        }
      }
      // No words over others: each region's words clear of every other region's (the telling had run under the rows).
      const regions = ['.beat', '.telling-head', '.ours', '.field', '.status', '.sides', '.turn', '.moves', '.zx-title', '.zx-region', '.zx-log', '.zx-rows',
        '.zx-console', '.zx-text'];
      const region = (e: Element) => regions.find(r => e.closest(r));
      // Only what is in sight: words past a scrolling box's fold are under it, not over anything.
      const sighted = words.flatMap(([e, r]): [Element, DOMRect][] => {
        let top = r.top, bottom = r.bottom;
        for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) {
          if (getComputedStyle(a).overflowY === 'visible') { continue; }
          const b = a.getBoundingClientRect();
          top = Math.max(top, b.top); bottom = Math.min(bottom, b.bottom);
        }
        return bottom - top > 1 ? [[e, new DOMRect(r.left, top, r.width, bottom - top)]] : [];
      });
      for (let i = 0; i < sighted.length; i++) {
        for (let j = i + 1; j < sighted.length; j++) {
          const [ea, a] = sighted[i]!, [eb, b] = sighted[j]!;
          if (region(ea) === region(eb)) { continue; }
          if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) {
            out.push(`words over words: ${name(ea)} and ${name(eb)}`);
          }
        }
      }
      // An ellipsis is words cut.
      for (const e of fight.querySelectorAll('*')) {
        const s = getComputedStyle(e);
        if (shown(e) && s.textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth + 1) { out.push(`cut short: ${name(e)}`); }
      }
      // A foe's name and intent in view as the fight is first drawn, inside the field that holds them.
      // The field: its own box on a wide screen, the sides' on a narrow one.
      const field = [...document.querySelectorAll('.fight .field, .fight .sides')].map(e => e.getBoundingClientRect())
        .find(r => r.height > 0);
      for (const f of whole ? fight.querySelectorAll('.foes .fighter') : []) {
        for (const part of f.querySelectorAll('.n b, .intent, [data-part="intent"]')) {
          const r = part.getBoundingClientRect();
          if (shown(part) && field && (r.bottom > Math.min(field.bottom, H) + 0.5 || r.top < field.top - 0.5)) {
            out.push(`a foe's ${part.matches('.n b') ? 'name' : 'intent'} out of view (${Math.round(r.top)}–${Math.round(r.bottom)} in ${Math.round(field.top)}–${Math.round(field.bottom)}): ${name(part)}`);
          }
        }
      }
      // Every face and every word wholly inside its card (the owner, 29 November: Naivara's circle had run past her
      // card's foot), and none of a card's words over another's: a card's height is the page's, and how much it says is
      // chosen by that height (fight-card.css), so that a line too many runs out of it and not into more room.
      for (const f of fight.querySelectorAll('.fighter')) {
        const c = f.getBoundingClientRect(), said = words
          .filter(([e]) => f.contains(e) && getComputedStyle(e).opacity !== '0');
        for (const [i, [e, r]] of said.entries()) {
          if (r.top < c.top - 0.5 || r.bottom > c.bottom + 0.5 || r.right > c.right + 0.5) {
            out.push(`out of its card: ${name(e)}`);
          }
          for (const [o, b] of said.slice(i + 1)) {
            const meet = r.left < b.right - 1 && b.left < r.right - 1 && r.top < b.bottom - 2 && b.top < r.bottom - 2;
            if (o !== e && meet) { out.push(`words over words in a card: ${name(e)} and ${name(o)}`); }
          }
        }
        for (const face of f.querySelectorAll('.face')) {
          const r = face.getBoundingClientRect();
          const edges = (b: DOMRect) => [b.left, b.top, b.right, b.bottom].map(Math.round);
          if (shown(face) && (r.left < c.left - 0.5 || r.right > c.right + 0.5 || r.top < c.top - 0.5
            || r.bottom > c.bottom + 0.5)) {
            out.push(`a face out of its card (${edges(r).join(',')} in ${edges(c).join(',')}): ${name(f)}`);
          }
        }
      }
      return [...new Set(out)];
    }, [whole, root] as const);
  }
  // Every card in view in the field as first drawn, none needing the field scrolled (the owner, 29 November: a fight
  // of six against four fits the stage without scrolling, from 1366 by 650).
  static async scrolled(page: Page): Promise<string[]> {
    return page.evaluate(() => {
      const field = [...document.querySelectorAll('.fight .field, .fight .sides')].map(e => e.getBoundingClientRect())
        .find(r => r.height > 0)!;
      return [...document.querySelectorAll('.fight .fighter')].filter(f => {
        const r = f.getBoundingClientRect(), ours = f.closest('.ours')?.getBoundingClientRect();
        return r.bottom > Math.min((ours ?? field).bottom, innerHeight) + 0.5;
      }).map(f => `a card under the field's fold: ${(f.textContent ?? '').trim().slice(0, 30)}`);
    });
  }
  // Each card a picture with the fight beside it, foe and friend (OR-11132, OR-11336; the owner, 28 December:
  // "pictures should take up the entire height and be pinned to the lhs -- no borders"): from the card's head to its
  // foot at its left edge, or, of an upright card, from side to side over the words and the greater part of it
  // (DR-482); with no edge or ground of its own, the card bare of a border too.
  static async pictures(page: Page): Promise<string[]> {
    return page.evaluate(() => [...document.querySelectorAll('.fight .fighter')].flatMap(f => {
      const face = f.querySelector(':scope > .face'), who = (f.textContent ?? '').trim().slice(0, 30);
      if (!face) { return [`a card with no picture: ${who}`]; }
      const r = f.getBoundingClientRect(), p = face.getBoundingClientRect(), s = getComputedStyle(face);
      const over = Math.abs(r.right - p.right) < 1 && p.height > r.height * .55;
      const foot = over ? 0 : r.bottom - p.bottom;
      const off = ([['left', p.left - r.left], ['head', p.top - r.top], ['foot', foot]] as const)
        .filter(([, by]) => Math.abs(by) > 0.75).map(([edge, by]) => `${edge} by ${by.toFixed(1)}`);
      const edged = [s, getComputedStyle(f)]
        .some(x => parseFloat(x.borderTopWidth) + parseFloat(x.borderLeftWidth) > 0);
      return [...off.length ? [`a picture short of its card (${off.join(', ')}): ${who}`] : [],
        ...edged ? [`a border about a card or its picture: ${who}`] : []];
    }));
  }
  // The hand's rows not wholly in view as the fight is first drawn: cut at the foot of the box that scrolls them. Six
  // foes against four had left a phone's fourth row half under the fold, an empty line kept below it (OR-11132).
  static async hand(page: Page): Promise<string[]> {
    return page.evaluate(() => [...document.querySelectorAll('.fight .hand-menu > *')].flatMap(e => {
      let box = e.parentElement;
      while (box && !['auto', 'scroll'].includes(getComputedStyle(box).overflowY)) { box = box.parentElement; }
      const r = e.getBoundingClientRect();
      const foot = Math.min(innerHeight, box?.getBoundingClientRect().bottom ?? innerHeight);
      return r.height && r.bottom > foot + 1
        ? [`a row under the hand's fold by ${Math.round(r.bottom - foot)}: ${(e.textContent ?? '').trim().slice(0, 30)}`] : [];
    }));
  }
  // The cards' sizes, one box for all of the foes (the owner, 29 November, had asked for one for both sides; since 27
  // December the foes are the picture of the page and stand larger, DR-482). The company stands as one picture, each in
  // so much of its width as their own figure takes (DR-610): of one height, and nobody's place under three fifths of
  // another's.
  static uneven(sizes: readonly string[]): boolean {
    const [wide, high] = [0, 1].map(i => sizes.map(s => Number(s.split('x')[i])));
    return Math.max(...high!) - Math.min(...high!) > 1 || Math.min(...wide!) < Math.max(...wide!) * 3 / 5;
  }
  static async sizes(page: Page, side: 'foes' | 'ours'): Promise<string[]> {
    return page.evaluate(of => {
      const all = [...document.querySelectorAll(`.fight .${of} .fighter`)].map(f => f.getBoundingClientRect());
      // A column a half pixel wide is drawn a pixel wider on one side than on the other: one size, to the eye.
      const alike = (a: DOMRect, b: DOMRect) => Math.abs(a.width - b.width) <= 1 && Math.abs(a.height - b.height) <= 1;
      return all.filter((r, i) => !all.slice(0, i).some(o => alike(o, r)))
        .map(r => `${Math.round(r.width)}x${Math.round(r.height)}`);
    }, side);
  }
  // How much of the screen's height each foe's card stands (OR-12541), the least of them.
  static async tall(page: Page): Promise<number> {
    return page.evaluate(() => Math.min(...[...document.querySelectorAll('.fight .foes .fighter')]
      .map(f => f.getBoundingClientRect().height)) / innerHeight);
  }
  // The Spectrum's figures (ZxSprite): each one's height as a part of the screen's, 0 where nothing is drawn on it, as
  // where the browser refused the page its picture's pixels.
  static async figures(page: Page): Promise<number[]> {
    return page.evaluate(() => [...document.querySelectorAll<HTMLCanvasElement>('[data-foe] canvas.zx-sprite')].map(c => {
      const drawn = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data.some((v, i) => i % 4 < 3 && v > 128);
      return drawn ? c.getBoundingClientRect().height / innerHeight : 0;
    }));
  }
  // How far the telling's box runs on under its last line, in pixels (OR-12543: a black log with two lines in it had
  // been the largest thing on the page).
  static async empty(page: Page): Promise<number> {
    return page.evaluate(() => {
      const box = document.querySelector('.fight .telling')!.getBoundingClientRect();
      const lines = [...document.querySelectorAll('.fight .telling p')].map(e => e.getBoundingClientRect())
        .filter(r => r.height > 0);
      return Math.round(box.bottom - Math.max(...lines.map(r => r.bottom)));
    });
  }
  // How many of the telling's lines are whole in view, and how many there are (OR-12543: with five of a company at 1280
  // by 800 the telling had shown its two arrows and not a word).
  static async told(page: Page): Promise<{ seen: number; lines: number }> {
    return page.evaluate(() => {
      // A phone tells it by the turn (.fresh), the whole of it a touch away.
      const beat = [...document.querySelectorAll('.fight .beat, .fight .turn .fresh')].find(e => e.getClientRects().length);
      const box = beat?.getBoundingClientRect();
      const range = document.createRange();
      const tops = new Map<number, boolean>();
      for (const p of beat?.querySelectorAll('p') ?? []) {
        range.selectNodeContents(p);
        for (const r of range.getClientRects()) {
          if (r.width > 0) { tops.set(Math.round(r.bottom), r.top >= box!.top - 1 && r.bottom <= box!.bottom + 1); }
        }
      }
      return { seen: [...tops.values()].filter(Boolean).length, lines: tops.size };
    });
  }
  // The room in the field past its cards: the field as wide as its cards, not an empty track (the foes' track had stood
  // 282 px wider than its cards, OR-4280). Since OR-8024 the telling and the hand's rows are the frame's menu column at
  // the right, as every page's rows are, so the painting between the field and that column is the frame's, not a track
  // of the field's (OR-8672: read against the column, the gap had grown with the window, 219 px at 1280, 634 at 1920).
  static async gap(page: Page): Promise<number> {
    return page.evaluate(() => {
      const cards = [...document.querySelectorAll('.fight .fighter')].map(e => e.getBoundingClientRect().right);
      const field = [...document.querySelectorAll('.fight .field')].find(e => e.getBoundingClientRect().width > 0);
      if (!field || !cards.length) { return 0; }
      return Math.round(field.getBoundingClientRect().right - parseFloat(getComputedStyle(field).paddingRight)
        - Math.max(...cards));
    });
  }
}
