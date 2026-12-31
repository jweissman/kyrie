import { Scrolled } from './scrolled';

// What a conversation brings into view: its first words as it opens, and as it goes on the answer, with taking your
// leave at its foot. Upright, one page scrolls whole, the likeness over it (web/reader/talk.css).
export class TalkScroll {
  // How far down the page is brought to show the leave, never past the answer's first words.
  static roomForLeave(leaveBottom: number, viewBottom: number, replyTop: number, viewTop: number): number {
    return Math.min(Math.max(0, leaveBottom - viewBottom), Math.max(0, replyTop - viewTop));
  }
  // Where what is said comes into view: beneath the likeness and the speaker's card that stay over it, and the sign
  // under them that more was said (Scrolled), or beneath the glass's clearance.
  static head(box: HTMLElement): number {
    const stays = [...box.querySelectorAll<HTMLElement>('.sitter, .speaker')].map(e => ({ e, at: getComputedStyle(e) }))
      .filter(({ at }) => at.position === 'sticky').map(({ e, at }) => (Number.parseFloat(at.top) || 0) + e.offsetHeight);
    return box.getBoundingClientRect().top + box.clientTop + (stays.length
      ? stays.reduce((a, b) => Math.max(a, b)) + Scrolled.sign
      : (Number.parseFloat(getComputedStyle(box).scrollPaddingTop) || 0));
  }
  // The lowest a row is read whole: above the fade at the foot, and the glass's clearance under it.
  static foot(box: HTMLElement): number {
    return box.getBoundingClientRect().top + box.clientTop + box.clientHeight
      - (Number.parseFloat(getComputedStyle(box).scrollPaddingBottom) || 0);
  }
  static box(target: HTMLElement | null): HTMLElement | undefined {
    let box = target?.parentElement;
    while (box && !['auto', 'scroll'].includes(getComputedStyle(box).overflowY)) { box = box.parentElement; }
    return box ?? undefined;
  }
  // A talk opens at its first words, the page as far up as it goes (OR-11372: it had opened with the speaker's name and
  // the first line off the top, brought down to show the leave). After that it is brought down as far as it takes to
  // have the leave and the last row in view, never past the answer's first words, and no further than that: where all
  // of it stands in the glass nothing moves. While an answer is waited for, what you said is in view.
  // The likeness stays over what is said while the answer, what may be said to it and the leave all stand beneath it;
  // where they do not, it goes up with the page (a brother's answer, with what he would bring, had put the leave under
  // the foot at 390 by 844: test/frame-browser).
  static settle(end: HTMLElement | null, reply?: HTMLElement | null, opens = false): void {
    const box = TalkScroll.box(end), last = [...box?.querySelectorAll<HTMLElement>('.leave .choice-row') ?? []].at(-1);
    if (!box || !end) { return; }
    if (!reply) { box.scrollTop += Math.max(0, end.getBoundingClientRect().bottom - TalkScroll.foot(box)); return; }
    const likeness = box.querySelector('.sitter');
    likeness?.removeAttribute('data-goes');
    likeness?.toggleAttribute('data-goes', !!last && last.getBoundingClientRect().bottom
      - reply.getBoundingClientRect().top > TalkScroll.foot(box) - TalkScroll.head(box));
    box.scrollTop = 0;
    if (opens || !last) { return; }
    box.scrollTop = TalkScroll.roomForLeave(last.getBoundingClientRect().bottom, TalkScroll.foot(box),
      reply.getBoundingClientRect().top, TalkScroll.head(box));
  }
  // Brought into view again where the window's width changes, a phone turned on its side or a window drawn narrower: it
  // had stayed as far down as it was, with one row of four in sight. Never for its height alone, which a phone's own
  // bars change as the reader scrolls.
  static turned(again: () => void): () => void {
    const turn = TalkScroll.turn.bind(TalkScroll, { wide: window.innerWidth }, again);
    window.addEventListener('resize', turn);
    return window.removeEventListener.bind(window, 'resize', turn);
  }
  private static turn(was: { wide: number }, again: () => void) {
    if (window.innerWidth === was.wide) { return; }
    was.wide = window.innerWidth;
    again();
  }
}
