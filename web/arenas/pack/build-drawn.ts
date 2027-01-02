import type { SlotName } from '../../../src/rules/charms';

// One line of the page, as it is to be seen now. quiet: nothing is there, or nothing of it can be done; words: what is
// said under it, the first the more of account.
export interface Line { name: string; dots: number; room?: number; when?: string; slot?: SlotName; on: boolean;
  quiet: boolean; words: readonly string[] }

// The lines of the page of one's things (DR-759): a place has its own shape, and is told by that and by its words and
// never by a colour; a thing is its name, a dot for each charm that is on it, and a ring for each more
// that there is room for.
export class BuildDrawn {
  private static readonly space = 'http://www.w3.org/2000/svg';
  // On a square of a hundred, its middle at nothing.
  private static readonly shapes: Readonly<Record<SlotName, string>> = {
    primary: 'M0,-46 L40,-6 L40,40 L0,18 L-40,40 L-40,-6 Z',
    area: 'M-34,-42 L34,-42 L7,0 L34,42 L-34,42 L-7,0 Z',
    aura: 'M0,-43 A43,43 0 1 1 -0.1,-43 Z',
    reaction: 'M0,-44 L38,-32 L38,2 C38,26 16,40 0,46 C-16,40 -38,26 -38,2 L-38,-32 Z',
    signature: 'M0,-48 L12,-16 L46,-15 L19,6 L28,39 L0,20 L-28,39 L-19,6 L-46,-15 L-12,-16 Z' };
  static made(tag: string, className: string, textContent = ''): HTMLElement {
    return Object.assign(document.createElement(tag), { className, textContent });
  }
  private static shape(slot: SlotName): SVGElement {
    const mark = document.createElementNS(this.space, 'svg'), path = document.createElementNS(this.space, 'path');
    mark.setAttribute('viewBox', '-50 -50 100 100');
    mark.setAttribute('aria-hidden', 'true');
    path.setAttribute('d', this.shapes[slot]);
    mark.append(path);
    return mark;
  }
  private static dots(many: number, room = 0): HTMLElement {
    const all = this.made('span', 'dots');
    all.setAttribute('aria-label', [many ? `${many} charm${many > 1 ? 's' : ''}` : '',
      room ? `room for ${room} more` : ''].filter(Boolean).join(', '));
    all.append(...Array.from({ length: many + room }, (_, n) => this.made('i', n < many ? '' : 'room')));
    return all;
  }
  // One of what a level offers: its picture, its number, its name, and what it does where it would go.
  static card(of: HTMLElement, { name, n, on, words }: { name: string; n: number; on: boolean; words: string }): void {
    of.toggleAttribute('data-on', on);
    of.setAttribute('aria-pressed', String(on));
    if (!of.firstChild) {
      const title = this.made('b', '', name);
      title.prepend(this.made('kbd', '', String(n + 1)));
      of.append(this.made('div', 'hall-reel'), title, this.made('span', ''));
    }
    const said = of.querySelector('span')!;
    if (said.textContent !== words) { said.textContent = words; }
  }
  // What is there stays there, and only its words are made again: a press that began on a part which is gone before it
  // ends is no press to the browser.
  static line(of: HTMLElement, { name, dots, room = 0, when, slot, on, quiet, words }: Line): void {
    of.toggleAttribute('data-on', on);
    of.toggleAttribute('data-quiet', quiet);
    if (!of.firstChild) {
      of.append(...slot ? [this.shape(slot)] : [], this.made('b', ''), this.dots(0),
        ...when ? [this.made('span', 'when', when)] : []);
    }
    const [title, all] = [of.querySelector('b')!, of.querySelector('.dots')!], said = [...of.querySelectorAll('.says')];
    if (title.textContent !== name) { title.textContent = name; }
    if (all.childElementCount !== dots + room || all.querySelectorAll('.room').length !== room) { all.replaceWith(this.dots(dots, room)); }
    if (said.map(s => s.textContent).join('\n') === words.join('\n')) { return; }
    of.querySelector('.said')?.remove();
    if (!words.length) { return; }
    const told = this.made('span', 'said');
    told.append(...words.map(w => this.made('span', 'says', w)));
    of.append(told);
  }
}
