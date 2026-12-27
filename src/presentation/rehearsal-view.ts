import type { Choice } from './choice-list';

// The foes the company can bring to mind, a page of the company's own (Frame.rehearsal). list: how many of its rows,
// from the first, are one list.
export interface DreamPage { title: string; lines: string[]; rows: Choice[]; list: number }
// The rows of a rehearsal, each asking the engine for it by its command (MenuModel.request).
export class RehearsalRows {
  static move(command?: string): string | undefined { return command?.startsWith('trial:') ? command.slice(6) : undefined; }
  static row(id: string, label: string, note?: string): Choice {
    return { id: `trial:${id}`, command: `trial:${id}`, label, tone: 'company', ...note ? { note } : {} };
  }
  // The company again, from the list or from a bout that is over.
  static back(label: string): Choice { return this.row('company', label); }
}
