import type { Word } from '../../../src/survival/hall-sentence';
import { HallLessons } from '../../../src/survival/hall-lessons';
import { HallTerms, partNames, type Part } from '../../../src/survival/hall-terms';
import { PackMarks } from './pack-marks';

// A slot's sentence in small pictures (OR-14378), wherever it is seen: whole, with a word under each, on the sheet of
// all that they have; and small, in the rows of the page of their things and on the card of a level, where only what
// is offered has its word under it. Each charm is a seal on the part that it changes.
export class LaneDrawn {
  private static readonly heads: Readonly<Record<Part, string>> = { when: 'When', source: 'From', carrier: 'What goes',
    way: 'How it goes', load: 'What it does', whom: 'To whom', leaves: 'What stays' };
  static made(tag: string, className: string, ...parts: readonly (Node | string | undefined)[]): HTMLElement {
    const el = Object.assign(document.createElement(tag), { className });
    el.append(...parts.filter(p => p !== undefined));
    return el;
  }
  static head(part: Part): string { return this.heads[part]; }
  // Those of its parts that any of some sentences has.
  static parts(all: readonly (readonly Word[])[]): Part[] {
    return partNames.filter(p => p !== 'source' || all.some(words => words.some(w => w.part === p)));
  }
  static word(word: Word): HTMLElement {
    const { part, is, by, many, large, lit } = word, pic = this.made('span', 'lane-pic', PackMarks.of(is));
    if (many) { pic.append(this.made('b', '', String(many))); }
    if (by) { pic.append(this.made('i', '', PackMarks.of(by))); }
    const el = this.made('figure', 'lane-word', pic, this.made('figcaption', '', HallTerms.says(part, is)),
      by && by !== 'set' ? this.made('small', '', HallLessons.charms[by]?.name ?? by) : undefined);
    el.dataset.is = is;
    el.toggleAttribute('data-large', !!large);
    el.toggleAttribute('data-lit', !!lit);
    return el;
  }
  // All of it in one line, told in words to whoever does not see it.
  static small(words: readonly Word[]): HTMLElement {
    const el = this.made('div', 'lane-small', ...words.map(w => this.word(w)));
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', words.map(w => HallTerms.says(w.part, w.is)).join(', '));
    return el;
  }
}
