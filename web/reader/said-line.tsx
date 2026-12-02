import type { ReactNode } from 'react';

// The line that says what the row under the hand or the keys is (how a new game begins, a step of a life): its room
// the longest of every sentence it can say, kept whether or not one is said now, so that coming to another row never
// changes its height and nothing around it moves (the owner, 1 December, late: "Hovering on different options should
// never change the position of menu action items"; OR-6600). Each sentence it can say is laid in the one cell of a
// grid, unseen and unread (said-line.css), and the one said now over them: the box is the tallest of them at the
// width it has. A frame's part, for every page that says a row's sentence under or over its rows.
export class SaidLine {
  static View({ said, all, className, render = s => s }: { said: string; all: readonly string[]; className: string;
    render?: (s: string) => ReactNode }) {
    const room = [...new Set(all.filter(s => s && s !== said))];
    return <p className={`${className} said-line`} aria-live="polite">
      {room.map(s => <span key={s} className="said-room" aria-hidden="true">{render(s)}</span>)}
      <span className="said-now">{render(said)}</span>
    </p>;
  }
}
