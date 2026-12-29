import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { Ratchets } from '../ratchet-ledger';
import type { RatchetLedger } from '../ratchet-merge';
import { FirstHour } from '../../test/support/first-hour';
import { LoopWalk, type Round } from '../../test/support/loop-walk';
import { Met } from './met';
import { MetNight } from './met-night';

// Whether the bare loop closes (DR-508, OR-13280, OR-13281): a new life goes down into a ruin, comes home, uses the
// town and goes down again (LoopWalk), counted in presses of the page. led: by the page's lit row alone, in the four
// countries the site hands out and four others; read: by whoever turns each new place's pages and speaks to everybody
// met before taking it, in the site's four. Held by ratchets (ratchets.json: loop.<reading>) and read every night.
//   bun scripts/census/loop.ts [--most=600] [--from=loop.jsonl] [--update]     (every life, a country to a process)
//   bun scripts/census/loop.ts [--most=600] talirawe:warrior s0:mage:read …    (those lives, a life to a line)
export interface LoopLife extends Round { life: string; read?: true }
export class LoopCensus {
  static readonly site = ['talirawe', 'pufopude', 'fowigono', 'nuvabefu'];
  static readonly others = ['s0', 's4', 'kite', 'bakoru'];
  static readonly rising = ['closed', 'read closed'];
  // The opening's budget (DR-510, the owner's counts): the presses the middle life is to come to each milestone in.
  // Each is held as the loop's own readings are, of whoever looks about (DR-529): a night on which the first fight came
  // later had been green, the milestones drawn in its table and compared with nothing.
  static readonly budget = { company: 10, down: 20, fight: 30, prize: 50, full: 70 } as const;
  static readonly falling = ['presses', 'homecoming', 'read presses', 'turning', 'nowhere', 'unmet',
    ...Object.keys(this.budget).map(m => `to ${m}`)];
  static readonly most = 600;
  static lives(seed: string): string[] {
    const at = [...this.site, ...this.others].indexOf(seed), callings = at % 2 ? ['mage', 'thief'] : ['warrior', 'cleric'];
    return callings.flatMap(c => [`${seed}:${c}`, ...this.site.includes(seed) ? [`${seed}:${c}:read`] : []]);
  }
  static async life(named: string, most: number): Promise<LoopLife> {
    const [seed, calling, read] = named.split(':') as [string, string, string?];
    const { s } = await FirstHour.made(calling, undefined, seed);
    return { life: `${seed} ${calling}`, ...read ? { read: true as const } : {}, ...await new LoopWalk(s, !!read).round(most) };
  }
  // closed: of a hundred lives, those that went down again; presses: to that, of a middling life that did; homecoming:
  // of those, from the town come home to until down again; nowhere: lives the page left with no way on, or led round.
  // read closed, read presses: the same of whoever looks about, one who never closed it counted at the most walked, so
  // that a life more that closes is never a worse reading; turning: of a hundred of their presses, those that did
  // nothing but turn a page. unmet: of a hundred needs brought home or found there (a mending, a sale: TownNeeds), by
  // those that went down again, the needs they still had. to company, to down and on: the opening's milestones.
  static read(lives: readonly LoopLife[]): Record<string, number> {
    const led = lives.filter(l => !l.read), read = lives.filter(l => l.read);
    return { closed: this.share(led), presses: this.middle(led, l => l.stages.again!),
      homecoming: this.middle(led, l => l.stages.again! - l.stages.home!), 'read closed': this.share(read),
      'read presses': MetNight.median(read.map(l => l.stages.again ?? this.most)),
      turning: Math.round(100 * this.sum(read, l => l.uses.turns) / Math.max(1, this.sum(read, l => l.presses))),
      nowhere: lives.filter(l => /^led nowhere|led round/.test(l.ended ?? '')).length, unmet: this.unmet(this.closed(led)),
      ...Object.fromEntries(Object.entries(this.opening(lives, true)).map(([m, n]) => [`to ${m}`, n])) };
  }
  private static unmet(of: readonly LoopLife[]): number {
    const left = this.sum(of, l => l.needs?.unmet.length ?? 0), had = this.sum(of, l => l.needs?.met.length ?? 0);
    return Math.round(100 * left / Math.max(1, left + had));
  }
  private static sum(of: readonly LoopLife[], n: (l: LoopLife) => number): number {
    return of.reduce((a, l) => a + n(l), 0);
  }
  private static share(of: readonly LoopLife[]): number {
    return Math.round(100 * this.closed(of).length / Math.max(1, of.length));
  }
  private static middle(of: readonly LoopLife[], n: (l: LoopLife) => number): number {
    return MetNight.median(this.closed(of).map(n));
  }
  private static closed(of: readonly LoopLife[]): LoopLife[] { return of.filter(l => l.stages.again !== undefined); }
  static ledger(now: Record<string, number>): RatchetLedger {
    return Object.fromEntries([...this.rising, ...this.falling].map(k => [`loop.${k}`,
      { direction: this.falling.includes(k) ? 'min' as const : 'max' as const, value: now[k]! }]));
  }
  // The readings further from the kept than a tenth; one life more led nowhere is told at once.
  static short(now: Record<string, number>, kept: Record<string, number>): string[] {
    const out = [...this.rising.filter(k => now[k]! < (kept[k] ?? 0) * (1 - MetNight.slack)),
      ...this.falling.filter(k => now[k]! > (kept[k] ?? Infinity) * (1 + MetNight.slack))];
    return out.map(k => `${k}: ${now[k]}, kept ${kept[k] ?? 'none'}`);
  }
  // The presses of the middle life at each milestone, one that never came to it counted at the most walked.
  static opening(lives: readonly LoopLife[], read: boolean): Record<string, number> {
    const of = lives.filter(l => !!l.read === read);
    return Object.fromEntries(Object.keys(this.budget).map(m =>
      [m, MetNight.median(of.map(l => l.stages[m as keyof typeof LoopCensus.budget] ?? this.most))]));
  }
  // How many of the lives never came to a milestone at all, which a middle life says nothing of.
  private static missed(lives: readonly LoopLife[], read: boolean, m: string): string {
    const of = lives.filter(l => !!l.read === read);
    return `${of.filter(l => l.stages[m as keyof typeof LoopCensus.budget] === undefined).length} of ${of.length}`;
  }
  private static opened(lives: readonly LoopLife[]): string[] {
    const led = this.opening(lives, false), read = this.opening(lives, true);
    return ['### The opening, in presses at the middle life', '',
      '| Milestone | Budget | Led | Never, led | Reading | Never, reading |', '|---|---|---|---|---|---|',
      ...Object.entries(this.budget).map(([m, most]) => `| ${m} | ${most} | ${led[m]} | ${this.missed(lives, false, m)} | ${
        read[m]} | ${this.missed(lives, true, m)} |`), ''];
  }
  static table(lives: readonly LoopLife[], now: Record<string, number>, kept: Record<string, number>): string {
    const stages = ['company', 'down', 'fight', 'prize', 'full', 'home', 'served', 'again'] as const;
    return [`### Whether the loop closes, in ${lives.length} lives`, '', '| Reading | Now | Kept |', '|---|---|---|',
      ...Object.entries(now).map(([k, n]) => `| ${k} | ${n} | ${kept[k] ?? 'none'} |`), '',
      `| Life | ${stages.join(' | ')} | Turned | Talk left | Still wanted | Ended |`, `|---|${'---|'.repeat(stages.length + 4)}`,
      ...lives.map(l => `| ${l.life}${l.read ? ', reading' : ''} | ${stages.map(k => l.stages[k] ?? '').join(' | ')} | ${
        l.uses.turns} | ${l.uses.leaves} | ${this.wanted(l)} | ${l.ended ?? ''} |`), '',
      ...this.opened(lives)].join('\n');
  }
  // What a life went down again still wanting, and beside it what would have paid it and is counted as no debt
  // (TownNeeds), by name: a debt taken for an offer is seen here.
  private static wanted({ needs }: LoopLife): string {
    return [...needs?.unmet ?? [], ...needs?.offers?.length ? [`(on offer: ${needs.offers.join(', ')})`] : []].join(', ');
  }
  private static async walked(most: string): Promise<string> {
    const said: string[] = [], seeds = [...this.site, ...this.others];
    // Four at once: as many as a runner has hands for.
    await Promise.all([0, 1, 2, 3].map(async hand => {
      for (const seed of seeds.filter((_, i) => i % 4 === hand)) {
        const run = Bun.spawn(['bun', 'scripts/census/loop.ts', `--most=${most}`, ...this.lives(seed)],
          { stdout: 'pipe', stderr: 'inherit' });
        said.push(await new Response(run.stdout).text());
        if (await run.exited) { throw new Error(`The lives of ${seed} were not read`); }
      }
    }));
    return said.join('');
  }
  static async main(args: string[]): Promise<number> {
    const named = args.filter(a => !a.startsWith('--')), most = Met.asked(args, 'most') ?? `${this.most}`, from = Met.asked(args, 'from');
    for (const life of named) { console.log(JSON.stringify(await this.life(life, Number(most)))); }
    if (named.length) { return 0; }
    const text = from ? readFileSync(from, 'utf8') : await this.walked(most);
    if (!from) { writeFileSync('loop.jsonl', text); }
    const lives = text.split('\n').filter(l => l.startsWith('{')).map(l => JSON.parse(l) as LoopLife);
    const now = this.read(lives), kept = Ratchets.group('loop'), short = this.short(now, kept), said = this.table(lives, now, kept);
    console.log(said);
    if (process.env.GITHUB_STEP_SUMMARY) { appendFileSync(process.env.GITHUB_STEP_SUMMARY, said); }
    if (args.includes('--update')) { Ratchets.update(this.ledger(now)); return 0; }
    if (short.length) { console.error(`The loop closes less than it did:\n  ${short.join('\n  ')}`); }
    return short.length ? 1 : 0;
  }
}
if (import.meta.main) { process.exit(await LoopCensus.main(process.argv.slice(2))); }
