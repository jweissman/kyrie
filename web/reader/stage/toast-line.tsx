import { useLayoutEffect, useRef, type CSSProperties, type RefObject } from 'react';
import type { Frame } from '../../../src/creation/protocol';
import { Toasts } from '../../../src/presentation/toasts';
import { Typography } from '../../../src/presentation/typography';

// What the last act came to that the telling does not say (Leaf.toasts: a level gained, coin got or paid, a thing
// learned), in plain words that stay as long as it takes to read them and fade (the owner, 24 December: "some slight,
// very simple, fading toast somewhere", OR-11252, DR-409). In the empty corner of the painting, above the company's
// likenesses (the owner, 25 December: "the negative space above the portrait rows, not at the top-center of the
// screen (which I think interferes with readability) … plain text that faded away, no scrim", OR-11370, DR-422), where
// no other words are; neutral; it takes no pointer, moves nothing by its coming or going, and asks nothing: what it
// told is kept in the Book. Said once by a screen reader, as it changes: each act's its own, though its words be the
// last act's again.
export class ToastLine {
  static View({ frame }: { frame: Frame }) {
    const said = Toasts.line(frame.leaf), at = useRef<HTMLParagraphElement>(null);
    ToastLine.above(at);
    return <p ref={at} className="toast-line" data-id="toasts" role="status">
      {said && <span key={frame.entries.at(-1)?.id ?? 0} style={{ '--stays': `${ToastLine.stays(said)}s` } as CSSProperties}>
        {Typography.curl(said)}</span>}</p>;
  }
  // How long it stays: a glance to it and a third of a second a word, and never under five and a half seconds.
  static stays(said: string): string {
    return Math.max(5.5, 2 + said.split(/\s+/).length / 3).toFixed(1);
  }
  // How high the company's likenesses stand at the foot of the painting, where it has any. In a talk nothing stands
  // there but whoever is spoken with (DR-527), and it is said at the page's foot.
  private static above(at: RefObject<HTMLElement | null>) {
    useLayoutEffect(() => {
      const faces = at.current?.parentElement?.querySelector('.surface .portraits');
      const high = faces ? Math.ceil(faces.getBoundingClientRect().height) + 14 : 0;
      at.current?.style.setProperty('--faces-h', `${high}px`);
    });
  }
}
