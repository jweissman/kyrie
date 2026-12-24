// What a conversation brings into view as it goes on: what you said last at the head of what scrolls, the answer under
// it, and taking your leave at its foot. Upright, one page scrolls whole, the likeness over it (web/reader/talk.css).
export class TalkScroll {
  // How far down the page is brought to show the leave, never past the answer's first words.
  static roomForLeave(leaveBottom: number, viewBottom: number, replyTop: number, viewTop: number): number {
    return Math.min(Math.max(0, leaveBottom - viewBottom), Math.max(0, replyTop - viewTop));
  }
  // Where what is said comes into view: beneath the likeness that stays over it, or beneath the glass's clearance.
  static head(box: HTMLElement): number {
    const stays = box.querySelector<HTMLElement>('.sitter'), top = box.getBoundingClientRect().top + box.clientTop;
    return stays && getComputedStyle(stays).position === 'sticky' ? top + stays.offsetHeight
      : top + (Number.parseFloat(getComputedStyle(box).scrollPaddingTop) || 0);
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
  // What you said last to the head (nothing said yet, the end of what is told in view), then the leave as far as there
  // is room; no reply given while the answer is waited for.
  // The likeness stays over what is said while the answer, what may be said to it and the leave all stand beneath it;
  // where they do not, it goes up with the page (a brother's answer, with what he would bring, had put the leave under
  // the foot at 390 by 844: test/frame-browser).
  static settle(said: HTMLElement | null, end: HTMLElement | null, reply?: HTMLElement | null): void {
    const box = TalkScroll.box(said ?? end), leave = box?.querySelector<HTMLElement>('.leave .choice-row');
    if (!box) { return; }
    if (leave && reply) {
      const likeness = box.querySelector('.sitter');
      likeness?.removeAttribute('data-goes');
      likeness?.toggleAttribute('data-goes', leave.getBoundingClientRect().bottom - reply.getBoundingClientRect().top
        > TalkScroll.foot(box) - TalkScroll.head(box));
    }
    if (said) { box.scrollTop += said.getBoundingClientRect().top - TalkScroll.head(box); }
    else if (end) { box.scrollTop += Math.max(0, end.getBoundingClientRect().bottom - TalkScroll.foot(box)); }
    if (leave && reply) {
      box.scrollTop += TalkScroll.roomForLeave(leave.getBoundingClientRect().bottom, TalkScroll.foot(box),
        reply.getBoundingClientRect().top, TalkScroll.head(box));
    }
  }
}
