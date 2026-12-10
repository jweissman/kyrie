import { useRef, type MutableRefObject } from 'react';

// A held choice taken by pressing it again where it is already read (the owner's playtest, 12 December, P0, OR-8367:
// nothing drawn as a row of the four outside the four; the row that took what was read, TakeRow, is gone). A press
// reads a choice and a hold takes it, on the choice itself, among the four or in its instrument; and for one who
// cannot hold (an assistive technology's activation, a key pressed and let up), a second press on the same choice
// takes it, as the TakeRow's second press had. A step changed forgets the first press.
type Last = MutableRefObject<{ step?: string; id?: string }>;
interface Asked { step: string | undefined; held: boolean; read: (id: string) => void; take: (id: string) => void }
export class ReadTwice {
  constructor(private readonly last: Last, private readonly asked: Asked) {}
  static use(step: string | undefined, held: boolean, read: (id: string) => void,
    take: (id: string) => void): (id: string) => void {
    const twice = new ReadTwice(useRef({}), { step, held, read, take });
    return twice.press.bind(twice);
  }
  press(id: string): void {
    const { step, held, read, take } = this.asked;
    const last = this.last.current;
    if (held && last.step === step && last.id === id) { this.last.current = {}; take(id); return; }
    this.last.current = { step, id };
    read(id);
  }
}
