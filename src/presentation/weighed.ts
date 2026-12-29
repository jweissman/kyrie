// A question a page asks of a fight, by the method of DangerSense that answers it: its whole forecast, struck at first
// (there) or as it falls on whoever comes in (falling); whether it asks before it is begun, either way (asks, coming);
// whether the one who plays would fall in it (fells); and which side of a line its odds are (beyond, doubted), or lie
// by the first few of its fights (outclassed).
export interface Weighs {
  readonly of: 'there' | 'falling' | 'asks' | 'coming' | 'fells' | 'beyond' | 'doubted' | 'outclassed';
  readonly group: string;
}

// What a game's pages have lately asked of its fights, by band, the last asked first: what the next page will ask again
// of the company as an act here would leave it (StandingAhead), and so what is worth playing while the player reads.
export class Weighed {
  // As many bands as two levels of a deep place and the barrow over them hold: past a band just fought, a page asks of
  // those behind it, last asked of when the company came by.
  static readonly most = 30;
  // Those answered by yes or no, by as few fights as settle each: a page may ask any of them in place of another, as
  // the first come out.
  private static readonly verdicts = ['beyond', 'fells', 'doubted', 'asks', 'coming'] as const;
  private readonly asked = new Map<string, Set<Weighs['of']>>();
  note({ of, group }: Weighs): void {
    const had = this.asked.get(group) ?? new Set();
    this.asked.delete(group); this.asked.set(group, had.add(of));
    if (this.asked.size > Weighed.most) { this.asked.delete(this.asked.keys().next().value!); }
  }
  // What was asked, the band last asked of first; and then the other verdicts on the same bands.
  get lately(): Weighs[] {
    const bands = [...this.asked].reverse();
    return [...bands.flatMap(([group, had]) => [...had].map(of => ({ of, group }))),
      ...bands.flatMap(([group, had]) => Weighed.verdicts.filter(of => !had.has(of)).map(of => ({ of, group })))];
  }
}
