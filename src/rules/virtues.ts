import type { Charmed } from './charms';

// The virtues that whoever plays by the hand can have (OR-14370): a leaning of the whole person, and two at the most.
// The names are the laboratory's (DR-592, scripts/balance/virtues.json), and for trying. What each rewards, and how,
// is the table's that plays them (HallVirtues); nothing else knows one by its name.
export const virtueNames = ['tree', 'moon', 'sword', 'eye'] as const;
export type VirtueName = typeof virtueNames[number];

export class Virtues {
  static readonly most = 2;
  static has({ virtues = [] }: Charmed = {}, which: VirtueName): boolean { return virtues.includes(which); }
  // Whether what a creature has of them can be: each is there, and had once, and there are no more than two.
  static valid({ virtues = [] }: Charmed = {}): boolean {
    return virtues.length <= this.most && new Set(virtues).size === virtues.length
      && virtues.every(v => (virtueNames as readonly string[]).includes(v));
  }
}
