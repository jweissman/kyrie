import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RegisterTickets } from './register-tickets';

// The standing rulings (doc/DECISIONS.md) as haystack is told of them (OR-14096), so that one is asked for by its name
// (`hs info DR-676`) and the page of them all is never printed. state: as the page has it: active, next, held,
// superseded, done; what its heading says besides ("in part (DR-548)") is kept beside it. by: what replaced it. text:
// what it says, as far as a screen of it goes. section: none for one newer than the page's sections, which are filed
// after its last.
export interface Ruling { id: string; title: string; date?: string; state: string; besides?: string; by?: string;
  section?: string; line: number; text: string }
export class Rulings {
  static readonly file = 'doc/DECISIONS.md';
  private static readonly headed = /^### (DR-\d+) · (.+) · ([\w-]+) · (.+)$/;
  // One met, a line each in the last section: "- DR-063 · title · date: what it was".
  private static readonly met = /^- (DR-\d+) · (.+?) · ([\w-]+): /;
  private static readonly screen = 900;
  static all(text = readFileSync(join(RegisterTickets.root, this.file), 'utf8')): Ruling[] {
    const out: Ruling[] = [];
    let section = '';
    for (const [i, line] of text.split('\n').entries()) {
      section = /^## (.+)/.exec(line)?.[1] ?? section;
      const [all, id, title, date, status] = this.headed.exec(line) ?? this.met.exec(line) ?? [];
      if (id) {
        out.push({ id, title: title!, ...this.dated(date!), ...this.stood(status ?? 'done'),
          ...section === 'Done' && status ? {} : { section }, line: i + 1, text: line.slice(all!.length) });
        continue;
      }
      const by = /Superseded by: ((?:DR-\d+(?:, )?)+)/.exec(line)?.[1], last = out.at(-1);
      if (by && last) { last.by = by; }
      if (last && !line.startsWith('#')) { last.text += ` ${line.trim()}`; }
    }
    return out.map(r => ({ ...r, text: this.said(r.text) }));
  }
  // Its words without their marks, up to the end of a sentence.
  private static said(text: string): string {
    const plain = text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
    if (plain.length <= this.screen) { return plain; }
    const cut = plain.slice(0, this.screen), end = cut.lastIndexOf('. ');
    return `${end > 0 ? cut.slice(0, end + 1) : cut} …`;
  }
  private static dated(date: string): { date?: string } { return /^\d{4}-\d\d-\d\d$/.test(date) ? { date } : {}; }
  private static stood(status: string): { state: string; besides?: string } {
    const [, state, besides] = /^~*(\w+)~*(?:, (.+))?$/.exec(status) ?? [];
    return { state: state ?? status, ...besides ? { besides } : {} };
  }
}
