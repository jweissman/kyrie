import type { RefObject } from 'react';
import { HeldPlace } from '../held-place';
import { Scrolled } from '../stage/scrolled';
import type { ZxGrid } from './zx-grid';
import type { ZxLine, ZxParts } from './zx-screen';

// A line as it is drawn, the answer's own among them.
type Drawn = Omit<ZxLine, 'now'> & { now?: boolean | undefined };
// The words told in the box, and which of them the last press was answered by (ZxLine.now; OR-11203, the careful
// reader's run of 24 December on a phone: Myriil's answer of six lines laid out under the rows and drawn nowhere, the
// older lines of the talk standing whole over its place). The box holds the answer whole: the older lines go first, up
// out of it, a sign over them (Scrolled.useCue, spectrum.css); then the painting, where the answer alone is longer than
// the room the painting leaves (ZxGrids.place's most); and where the whole screen is too short for it, it is read from
// its beginning, a sign under it that it goes on. At a desk the same (the wanderer's run of that day: Arannis asked whose
// boots stood at the stair, and neither the question nor her answer drawn). The painted page's telling is kept by the
// same rule (Scrolled.useEnd).
export class ZxTold {
  // The templates that tell what came of a press; any other page is read from its head.
  static readonly kinds: ReadonlySet<string> = new Set(['scene', 'talk', 'trade']);
  // The kind of a line that waits for nobody (the Book's note: Toasts.parted): last, and no part of the answer held whole.
  static readonly idle = 'noted';
  static use(at: RefObject<HTMLElement | null>, parts: ZxParts, busy: boolean) {
    HeldPlace.use(at, busy);
    const key = `${busy}:${parts.lines.map(l => l.text).join('\n')}:${parts.asked ?? ''}`;
    Scrolled.useEnd(at, key, (ZxTold.kinds.has(parts.kind) || !!parts.newest || !!parts.asked) && !busy);
    Scrolled.useCue(at, key);
  }
  // The words moved up or down by what is shown of them, less a line, so that where the reading was is still in view:
  // the box's, and in a fight its log's.
  static turn(by: 1 | -1): boolean {
    const el = document.querySelector<HTMLElement>('.zx-log, .zx-text');
    if (!el || el.scrollHeight <= el.clientHeight) { return false; }
    el.scrollTop += by * Math.max(el.clientHeight / 2, el.clientHeight - 3 * Scrolled.sign);
    return true;
  }
  // The lines in order, those of the answer held together: all of them where none is marked, a place come to and only
  // told of being the whole of what the press came to, read from its own first line.
  static Lines({ parts }: { parts: Pick<ZxParts, 'kind' | 'lines' | 'asked'> }) {
    const lines = ZxTold.asking(parts.asked ? [...parts.lines, { text: parts.asked, kind: 'asked' }] : parts.lines);
    const marked = lines.some(l => l.now);
    if (!marked && !ZxTold.kinds.has(parts.kind)) { return <>{lines.map(ZxTold.line)}</>; }
    const from = marked ? lines.findIndex(l => l.now) : 0, to = (marked ? lines.findLastIndex(l => l.now)
      : lines.findLastIndex(l => l.kind !== ZxTold.idle)) + 1;
    return <>{lines.slice(0, from).map(ZxTold.line)}
      <div className="zx-now">{lines.slice(from, to).map(ZxTold.line)}</div>
      {lines.slice(to).map(ZxTold.line)}</>;
  }
  // Where the page asks something, that alone is held whole in the box, as the painted page holds it (Scrolled.end): a
  // grave act chosen once, asking before it is done (OR-11206); a level's perks, whose rows had stood bare under the
  // first half of a night's telling, what they were and why they were there below its foot (impatient-presser-v3-11,
  // P119; OR-13393).
  static asking(lines: readonly ZxLine[]): readonly Drawn[] {
    return lines.some(l => l.kind === 'asked') ? lines.map(l => ({ ...l, now: l.kind === 'asked' || undefined })) : lines;
  }
  private static line(this: void, l: Omit<ZxLine, 'now'>, i: number) {
    return <p key={i} className={`zx-line${l.kind ? ` zx-k-${l.kind}` : ''}`}>
      {l.sure && <span className="sure-mark zx-sure" role="img" aria-label="sure" />}{l.text}</p>;
  }
  // A talk's last lines, heard of them at the least and never less than its answer: what was said since the company last
  // spoke, their own words its first (all of it where they have not spoken).
  static answered(lines: ZxLine[], heard: number): ZxLine[] {
    const from = Math.max(0, lines.findLastIndex(l => l.kind === 'you'));
    return lines.map((l, i) => i < from ? l : { ...l, now: true as const })
      .slice(Math.max(0, Math.min(from, lines.length - heard)));
  }
  // How many cells the box needs to hold the answer whole, with all that stands in it beside the words told and the sign
  // over them; none where nothing answers a press.
  static need(inner: HTMLElement, grid: ZxGrid): number {
    const words = inner.querySelector<HTMLElement>('.zx-text'), now = words?.querySelector<HTMLElement>('.zx-now');
    if (!words || !now) { return 0; }
    const above = now.previousElementSibling ? 2 * Scrolled.sign : 0;
    return Math.ceil((inner.offsetHeight - words.offsetHeight + now.offsetHeight + above - 0.5) / grid.cell);
  }
}
