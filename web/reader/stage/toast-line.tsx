import type { Frame } from '../../../src/creation/protocol';
import { Toasts } from '../../../src/presentation/toasts';
import { Typography } from '../../../src/presentation/typography';

// What the last act came to that the telling does not say (Leaf.toasts: a level gained, coin got or paid, a note
// taken), one quiet line at the top of the window that stays some seconds and fades (the owner, 24 December: "some
// slight, very simple, fading toast somewhere", OR-11252, DR-409). It stood in the place's head until the next act,
// one line more of small print there. In the strip over the head and the telling, where no other words are; neutral;
// it takes no pointer, moves nothing by its coming or going, and asks nothing: what it told is kept in the Book.
// Said once by a screen reader, as it changes: each act's its own, though its words be the last act's again.
export class ToastLine {
  static View({ frame }: { frame: Frame }) {
    const said = Toasts.line(frame.leaf);
    return <p className="toast-line" data-id="toasts" role="status">
      {said && <span key={frame.entries.at(-1)?.id ?? 0}>{Typography.curl(said)}</span>}</p>;
  }
}
