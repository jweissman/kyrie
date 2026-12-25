// The calendar is the clock's (the owner, 24 December: "Fix the doc dates"; doc/architecture/calendar.md). From 4
// December the dates written into documents ran ahead of the days they were written on, and from the 21st stood at
// "28 December" for four days: a date was taken from what the page last said, never from the clock. This reads the
// clock for whoever writes a date, and refuses a date the clock has not reached.
//   bun scripts/calendar.ts today         the day to write, by the clock
//   bun scripts/calendar.ts check         every date ahead of the clock in a tracked name or a stamp (exit 1 if any)
//   bun scripts/calendar.ts concordance   each day a file is named for against the days such files were committed
export class Calendar {
  static readonly months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September',
    'October', 'November', 'December'];
  // The drift as found: names and stamps up to this day were written before the clock reached it, and are told in
  // calendar.md, not refused. Once the clock passes it this floor holds nothing.
  static readonly driftedTo = '2026-12-28';
  static readonly named = /\b20\d\d-[01]\d-[0-3]\d\b/g;
  // A stamp says when a thing was said or done: the owner's word ("the owner, 28 December"), and a row's state
  // ("open (28 Dec", "closed (28 Dec"). A day planned ("closes on 4 January") is no stamp.
  static readonly stamp = new RegExp('(?:the owner,|\\b(?:open|closed|landed|met|deferred) \\()\\s*(\\d{1,2}) '
    + `(${Calendar.months.map(m => m.slice(0, 3)).join('|')})[a-z]*`, 'g');

  static iso(at: Date): string { return at.toISOString().slice(0, 10); }
  // The day where the writer sits: on an evening in December, west of Greenwich, UTC has the next day already.
  static here(at: Date): string { return this.iso(new Date(at.getTime() - at.getTimezoneOffset() * 60_000)); }
  static said(day: string): string {
    return `${Number(day.slice(8))} ${this.months[Number(day.slice(5, 7)) - 1]!} ${day.slice(0, 4)}`;
  }
  // A day and a month with no year is the one nearest today: "4 January" read in December is next year's.
  static resolved(day: number, month: number, today: string): string {
    const year = Number(today.slice(0, 4)), now = Date.parse(today);
    const near = [year - 1, year, year + 1].map(y => new Date(Date.UTC(y, month, day)))
      .sort((a, b) => Math.abs(a.getTime() - now) - Math.abs(b.getTime() - now))[0]!;
    return this.iso(near);
  }
  static limit(today: string): string { return today > this.driftedTo ? today : this.driftedTo; }
  static aheadInName(path: string, today: string): string[] {
    return (path.match(this.named) ?? []).filter(d => d > this.limit(today));
  }
  static aheadInText(text: string, today: string): string[] {
    return [...text.matchAll(this.stamp)]
      .map(m => this.resolved(Number(m[1]), this.months.findIndex(n => n.startsWith(m[2]!)), today))
      .filter(d => d > this.limit(today));
  }
  static git(...args: string[]): string[] {
    return Bun.spawnSync(['git', ...args]).stdout.toString().split('\n').filter(Boolean);
  }
  static async ahead(today: string): Promise<string[]> {
    const files = this.git('ls-files', '--', 'doc', 'AGENTS.md', 'README.md', 'test', 'scripts', 'src', 'web', 'data');
    const names = files.flatMap(f => this.aheadInName(f, today).map(d => `${f}: named for ${d}`));
    const read = files.filter(f => f === 'AGENTS.md' || (f.startsWith('doc/') && f.endsWith('.md')));
    const texts = await Promise.all(read.map(async f => [...new Set(this.aheadInText(await Bun.file(f).text(), today))]
      .map(d => `${f}: stamped ${this.said(d)}`)));
    return [...names, ...texts.flat()];
  }
  // By git's own record: for each day a file is named for, the days (the author's) such files were first committed.
  static concordance(): string[] {
    const days = new Map<string, Map<string, number>>();
    let on = '';
    for (const line of this.git('log', '--diff-filter=A', '--name-only', '--date=short', '--format=@%ad')) {
      const named = line.startsWith('@') ? null : line.match(this.named)?.[0];
      if (line.startsWith('@')) { on = line.slice(1); }
      const at = named ? days.get(named) ?? new Map<string, number>() : null;
      if (named && at) { days.set(named, at.set(on, (at.get(on) ?? 0) + 1)); }
    }
    return [...days].sort(([a], [b]) => a.localeCompare(b)).map(([named, at]) =>
      `| ${named} | ${[...at].sort(([a], [b]) => a.localeCompare(b)).map(([d, n]) => `${d} (${n})`).join(', ')} |`);
  }
  static async main(word = 'today'): Promise<number> {
    const now = new Date(), today = this.iso(now);
    if (word === 'concordance') {
      console.log(['| named for | first committed on (files) |', '|---|---|', ...this.concordance()].join('\n'));
      return 0;
    }
    if (word !== 'check') { console.log(`${this.said(this.here(now))} (${this.here(now)})`); return 0; }
    const ahead = await this.ahead(today);
    console.log(ahead.length ? `Ahead of the clock (today is ${this.said(today)}):\n${ahead.join('\n')}`
      : `No date ahead of the clock (today is ${this.said(today)}).`);
    return ahead.length ? 1 : 0;
  }
}
if (import.meta.main) { process.exit(await Calendar.main(process.argv[2])); }
