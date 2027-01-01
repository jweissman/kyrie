// A number that says what whoever plays has lost: how many, by a wound that bleeds or by a blow, and how long since.
interface Hurt { digits: readonly number[]; wound: boolean; since: number; aside: number }

// The points that whoever plays loses, each seen as it goes: a number that rises by them, so that nobody is brought
// down by what they were not shown.
export class HallHurts {
  all: Hurt[] = [];
  // How long one is seen, in milliseconds, and how high it rises, in squares.
  private static readonly long = 900;
  private static readonly high = 0.9;
  private many = 0;
  // How red the edge of the page is, from 0 to 1. It comes up with a blow and goes again slowly; more of them hold it
  // up, and it never blinks.
  edge = 0;
  private felt = 0;
  private static readonly holds = 220;
  private static readonly speed = { comes: 70, goes: 320 } as const;
  lost(amount: number, wound: boolean): void {
    this.felt = HallHurts.holds;
    // Over their head, to one side and the other by turns, so that two at once can both be read, and no nearer a wall
    // beside them than they come themselves.
    this.all.push({ digits: [...String(amount)].map(Number), wound, since: 0, aside: this.many++ % 2 ? -0.24 : 0.24 });
  }
  // bleeds: a wound keeps a little of it there.
  on(ms: number, bleeds = false): void {
    const { comes, goes } = HallHurts.speed, to = this.felt > 0 ? 1 : bleeds ? 0.35 : 0;
    this.edge += (to - this.edge) * (1 - Math.exp(-ms / (to > this.edge ? comes : goes)));
    if (Math.abs(to - this.edge) < 0.01) { this.edge = to; }
    this.felt -= ms;
    for (const hurt of this.all) { hurt.since += ms; }
    this.all = this.all.filter(h => h.since < HallHurts.long);
  }
  // How high it is, soon up and then slower.
  static up({ since }: Hurt): number { return 1.75 + this.high * (1 - (1 - since / this.long) ** 2); }
}
