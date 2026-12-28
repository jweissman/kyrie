import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { Ratchets } from '../ratchet-ledger';
import type { RatchetLedger } from '../ratchet-merge';
import type { HeldLife, HeldTo } from './held';
import { Met } from './met';
import { MetNight } from './met-night';

// What becomes of what is undertaken, read every night (OR-11282): scripts/census/held.ts over the sixteen lives of
// the met census, a country to a process, held by ratchets (ratchets.json: held.<reading>), and every thread lost
// named with the press it was lost at. A reading may stand a tenth short of the one kept, as the met census's may.
//   bun scripts/census/held-night.ts [--moves=140] [--from=held.jsonl] [--update]
export class HeldNight {
  static readonly rising = ['over'];
  static readonly falling = ['lost', 'empty', 'untrue', 'stopped', 'silent'];
  // The aims and the jobs: a favour's answer is all that is asked of whoever gives it.
  static asked(lives: readonly HeldLife[]): HeldTo[] {
    return lives.flatMap(l => l.undertaken).filter(u => u.kind !== 'favour');
  }
  // Those held to for as long as they were to be: not the last of a life, cut off by its end, nor one with nothing left
  // of it but a wait.
  private static whole(lives: readonly HeldLife[], most: number): HeldTo[] {
    return this.asked(lives).filter(u => u.ended !== 'waits' && (u.ended !== 'left' || u.presses >= most));
  }
  private static share(n: number, of: number): number { return Math.round((100 * n) / Math.max(1, of)); }
  // taken: aims and jobs held to; over: of a hundred held to for as long as they were to be, those that came to their
  // end; lost: of a hundred, those that came to a press with nothing toward them; empty: such presses, of a hundred;
  // untrue: those told to wait beside an act that would have moved them on; stopped: those the page led nowhere, or
  // round, before their end; waits: those let go of once all that was left of them was a wait (not held to a number);
  // silent: the pages of a life with an aim followed where no row bore the gold and no line said why (OR-13051).
  static read(lives: readonly HeldLife[], most = 60): Record<string, number> {
    const all = this.asked(lives), whole = this.whole(lives, most);
    const presses = all.reduce((n, u) => n + u.presses, 0), empty = all.reduce((n, u) => n + (u.kept.nothing ?? 0), 0);
    return { taken: all.length, over: this.share(whole.filter(u => u.ended === 'over').length, whole.length),
      lost: this.share(all.filter(u => u.lost).length, all.length), empty: this.share(empty, presses),
      untrue: all.filter(u => u.untrue).length, stopped: all.filter(u => u.ended === 'stopped').length,
      waits: all.filter(u => u.ended === 'waits').length,
      silent: lives.reduce((n, l) => n + (l.gold?.silent ?? 0), 0) };
  }
  static ledger(now: Record<string, number>): RatchetLedger {
    return Object.fromEntries([...this.rising, ...this.falling].map(k => [`held.${k}`,
      { direction: this.falling.includes(k) ? 'min' as const : 'max' as const, value: now[k]! }]));
  }
  // Of a share of a hundred as small as these, a tenth is less than one thread: three more may be lost, or empty, as a
  // country's stories move, before the night is red. An untrue word or a life stopped, never one more.
  private static readonly shares: Readonly<Record<string, number>> = { lost: 3, empty: 3 };
  static short(now: Record<string, number>, kept: Record<string, number>): string[] {
    const out = [...this.rising.filter(k => now[k]! < (kept[k] ?? 0) * (1 - MetNight.slack)),
      ...this.falling.filter(k => now[k]! > (kept[k] ?? Infinity) * (1 + MetNight.slack) + (this.shares[k] ?? 0))];
    return out.map(k => `${k}: ${now[k]}, kept ${kept[k]}`);
  }
  // Of each thing undertaken with something to say of it: whose life, what was promised, and that.
  private static each(lives: readonly HeldLife[], of: (u: HeldTo) => string | undefined): string[] {
    return lives.flatMap(l => l.undertaken.map(u => [u, of(u)] as const).filter(([, said]) => said)
      .map(([u, said]) => `- ${l.life}, "${u.promised.slice(0, 80)}" (${u.id}): ${said}`));
  }
  static table(lives: readonly HeldLife[], now: Record<string, number>, kept: Record<string, number>): string {
    return [`### What ${lives.length} lives held to came to`, '', '| Reading | Now | Kept |', '|---|---|---|',
      ...Object.entries(now).map(([k, n]) => `| ${k} | ${n} | ${kept[k] ?? 'none'} |`), '',
      '#### Lost, at the first press with nothing toward it', '', ...this.each(lives, u => u.lost), '',
      '#### Told to wait beside an act that would move it on', '', ...this.each(lives, u => u.untrue), '',
      '#### Stopped, or left unended', '', ...this.each(lives, u => u.ended === 'over' ? undefined
        : `${u.ended} after ${u.presses} (${Object.entries(u.kept).map(([k, n]) => `${k} ${n}`).join(', ')})${u.why ? `: ${u.why}` : ''}`),
      '#### An aim followed, with neither its gold nor a word why', '',
      ...lives.flatMap(l => (l.silent ?? []).map(x => `- ${l.life}, ${x}`)), ''].join('\n');
  }
  private static async walked(moves: string): Promise<string> {
    const runs = MetNight.seeds.map(seed => Bun.spawn(['bun', 'scripts/census/held.ts', `--moves=${moves}`, seed],
      { stdout: 'pipe', stderr: 'inherit' }));
    const said = await Promise.all(runs.map(r => new Response(r.stdout).text()));
    const failed = await Promise.all(runs.map(r => r.exited));
    if (failed.some(code => code)) { throw new Error(`A country's lives were not read: exits ${failed.join(', ')}`); }
    return said.join('');
  }
  static async main(args: string[]): Promise<number> {
    const from = Met.asked(args, 'from'), text = from ? readFileSync(from, 'utf8') : await this.walked(Met.asked(args, 'moves') ?? '140');
    if (!from) { writeFileSync('held.jsonl', text); }
    const lives = text.split('\n').filter(l => l.startsWith('{')).map(l => JSON.parse(l) as HeldLife);
    const now = this.read(lives), kept = Ratchets.group('held'), short = this.short(now, kept), said = this.table(lives, now, kept);
    console.log(said);
    if (process.env.GITHUB_STEP_SUMMARY) { appendFileSync(process.env.GITHUB_STEP_SUMMARY, said); }
    if (args.includes('--update')) { Ratchets.update(this.ledger(now)); return 0; }
    if (short.length) { console.error(`What is undertaken comes to less than it did:\n  ${short.join('\n  ')}`); }
    return short.length ? 1 : 0;
  }
}
if (import.meta.main) { process.exit(await HeldNight.main(process.argv.slice(2))); }
