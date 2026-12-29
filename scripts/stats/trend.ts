import { NightReads, type NightRead } from './night-reads';

// What moved, night by night: the readings the last nightlies of main kept (the experience gate's and the world
// gate's artifacts), laid side by side, with a word on each measure's way over the whole stretch. The health page says
// how one night stood; this says whether the work is getting anywhere (the owner, 29 December: `scripts/support health`
// "really hasn't been very revelatory for me lately").
// Speeds are said as the last night's runner would have read them: a runner is up to half as fast again as another, and
// a night's milliseconds are divided by that night's reading of one small thing whose code no work here changes (a
// thousand journey commitments, in microseconds each). A move smaller than a tenth is called no move.
//   scripts/support trend [--nights=12]
type Way = 'down' | 'up';
interface Measure { id: string; label: string; way: Way; speed?: true; target?: number }
export class Trend {
  static readonly yardstick = 'commitment';
  static readonly least = 0.1;
  static readonly apart = 0.3;
  static readonly groups: readonly { title: string; rows: readonly Measure[] }[] = [
    { title: 'Speed (ms, by one runner\'s pace)', rows: [
      { id: 'start', label: 'a new life to its first frame', way: 'down', speed: true, target: 1000 },
      { id: 'country', label: '  of it, drawing the country', way: 'down', speed: true },
      { id: 'compile', label: '  of it, installing its modules', way: 'down', speed: true },
      { id: 'ahead', label: 'a life made ahead, to its first frame', way: 'down', speed: true, target: 1000 },
      { id: 'still', label: 'a turn with no journey, median', way: 'down', speed: true, target: 30 },
      { id: 'still95', label: '  the slowest in twenty', way: 'down', speed: true },
      { id: 'decision', label: 'a decision, median', way: 'down', speed: true, target: 15 },
      { id: 'leg', label: 'a leg of a journey, median', way: 'down', speed: true, target: 5 },
      { id: 'page', label: 'a leg through the page, median', way: 'down', speed: true }] },
    { title: 'Memory (MB)', rows: [
      { id: 'begun', label: 'after the start', way: 'down' },
      { id: 'plateau', label: 'after a first day\'s walk', way: 'down' }] },
    { title: 'What the page says, four first hours', rows: [
      { id: 'unsensed', label: 'sentences of no sense', way: 'down' },
      { id: 'mixed', label: 'sentences of two senses at once', way: 'down' },
      { id: 'crowded', label: 'crowded screens', way: 'down' },
      { id: 'answer', label: 'sentences in an answer', way: 'down' }] },
    { title: 'What a life meets', rows: [
      { id: 'mouth', label: 'moves to the first dungeon', way: 'down' },
      { id: 'places', label: 'fights an hour where there are fights', way: 'up' },
      { id: 'delved', label: 'fights an hour, delving', way: 'up' },
      { id: 'costs', label: 'what a fight costs a new company (%)', way: 'up' },
      { id: 'routine', label: 'moves that are errands and walking (%)', way: 'down' },
      { id: 'entered', label: 'adventures entered in five outings', way: 'up' },
      { id: 'fifth', label: 'coin from the fifth outing', way: 'up' },
      { id: 'bestiary', label: 'kinds of creature below', way: 'up' }] },
  ];
  // A night's reading as the last night's runner would have had it.
  static paced(nights: readonly NightRead[], m: Measure): (number | undefined)[] {
    const last = nights.at(-1)?.values[this.yardstick];
    return nights.map(n => {
      const v = n.values[m.id], pace = n.values[this.yardstick];
      // (A speed of nothing is one that night did not read.)
      return v === undefined || !m.speed ? v : v && last && pace ? v / pace * last : undefined;
    });
  }
  // The way over the stretch: its first third's middle against its last third's, so that no one night decides it.
  static word(row: readonly (number | undefined)[], m: Measure): string {
    const read = row.filter((v): v is number => v !== undefined), third = Math.max(1, Math.floor(read.length / 3));
    if (read.length < 2) { return 'too few nights'; }
    const was = this.middle(read.slice(0, third)), now = this.middle(read.slice(-third));
    const by = was ? (now - was) / Math.abs(was) : now ? 1 : 0, met = m.target === undefined ? ''
      : now <= m.target ? ', met' : `, ${(now / m.target).toFixed(1)} times its target`;
    // The last night far from the nights just before it is said beside them: one night's chance, or a move just made.
    const last = read.at(-1)!, before = this.middle(read.slice(-third - 1, -1)), apart = before ? last / before - 1 : 0;
    const lately = Math.abs(apart) < this.apart ? '' : `; last night ${this.cell(last).trim()} for ${this.cell(before).trim()}`;
    if (Math.abs(by) < this.least) { return `no move${met}${lately}`; }
    return `${(by < 0) === (m.way === 'down') ? 'better' : 'WORSE'} by ${Math.round(Math.abs(by) * 100)}%${met}${lately}`;
  }
  static said(nights: readonly NightRead[]): string {
    if (!nights.length) { return 'No nightly of main kept its readings.'; }
    const wide = Math.max(...this.groups.flatMap(g => g.rows.map(r => r.label.length))) + 2;
    return [`What moved, ${nights[0]!.day} to ${nights.at(-1)!.day}: ${nights.length} nightlies of main`,
      ...this.groups.flatMap(g => ['', g.title.padEnd(wide) + nights.map(n => n.day.slice(8).padStart(6)).join(''),
        ...g.rows.map(m => {
          const row = this.paced(nights, m);
          return `${m.label.padEnd(wide)}${row.map(v => this.cell(v)).join('')}   ${this.word(row, m)}`;
        })])].join('\n');
  }
  private static cell(v?: number): string {
    return (v === undefined ? '·' : v >= 100 ? String(Math.round(v)) : String(+v.toFixed(1))).padStart(6);
  }
  private static middle(xs: readonly number[]): number {
    const s = [...xs].sort((a, b) => a - b), i = s.length >> 1;
    return s.length % 2 ? s[i]! : (s[i - 1]! + s[i]!) / 2;
  }
}
if (import.meta.main) {
  const n = Number(process.argv.find(a => a.startsWith('--nights='))?.slice(9) ?? 12);
  console.log(Trend.said(NightReads.last(n)));
}
