import type { Choice } from './choice-list';
import type { CompanyOrder } from '../model';

export interface RehearsalFighter {
  id: string; name: string; hp: number; maxHp: number; points: number; role: string; ours: boolean;
}
export interface DreamPage {
  kind: 'memories' | 'opponent'; plate?: string | undefined; bout: number; revision: number; title: string; lines: string[];
  rows: Choice[]; list?: number; running: false;
}
export type RehearsalPage = RehearsalView | DreamPage;
export interface RehearsalView {
  kind: 'bout'; opponent: string; study?: string; foresight?: string;
  bout: number; revision: number; title: string; order: CompanyOrder; tick: number; full: number; actor: string;
  fighters: RehearsalFighter[]; lines: string[]; rows: Choice[]; running: boolean;
  outcome?: string; costs?: string[];
}
export class RehearsalRows {
  static move(command?: string): string | undefined { return command?.startsWith('trial:') ? command.slice(6) : undefined; }
  static row(id: string, label: string, note?: string): Choice {
    return { id: `trial:${id}`, command: `trial:${id}`, label, tone: 'company', ...note ? { note } : {} };
  }
  // The orders a bout is begun under.
  static orders(): Choice[] {
    return [this.row('start-strike', 'Strike together', 'Press the attack'),
      this.row('start-hold', 'Hold the line', 'Protect the company')];
  }
}
