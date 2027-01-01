import { HallCast } from '../../src/survival/hall-cast';
import { HallDarts } from '../../src/survival/hall-darts';
import { HallRun } from '../../src/survival/hall-run';
import { HallTide } from '../../src/survival/hall-tide';
import { HallRuns } from './hall-runs';
import plan from './hands-asked.json';
// Runs asked of GitHub, never landed: each line is a name, a hand, how many runs, and what is set otherwise for it.
type Line = [name: string, hand: string, runs: number, set: Record<string, Record<string, unknown>>, spell?: string];
const q = (a: number[], ps = [0.1, 0.5, 0.9], d = 0): string => { const s = [...a].sort((x, y) => x - y); return ps.map(p => s.length ? s[Math.floor(s.length * p)]!.toFixed(d) : '-').join('/'); };
export class Hands {
  static part(n: number): void { HallRuns.in('hall-of-the-tree'); for (const l of (plan as Line[]).filter((_, i) => i % 4 === n)) { HallRuns.in(l[0].startsWith('p') ? undefined : 'hall-of-the-tree'); Hands.line(l); } }
  static line([name, hand, runs, set, spell]: Line): void {
    const of: Record<string, Record<string, unknown>> = { tide: HallTide as never, cast: HallCast as never, run: HallRun as never, darts: HallDarts as never }, undo: (() => void)[] = [];
    for (const [k, v] of Object.entries(set)) { for (const [p, x] of Object.entries(v)) { const was = of[k]![p]; undo.push(() => { of[k]![p] = was; }); of[k]![p] = typeof x === 'object' ? { ...was as object, ...x as object } : x; } }
    const began = performance.now(), all = Array.from({ length: runs }, (_, i) => HallRuns.played(`run-${i}`, hand as never, spell));
    const by: Record<string, number> = {}; for (const r of all) { const k = (r.by ?? '-').split('-')[0]!; by[k] = (by[k] ?? 0) + 1; }
    console.log('RUNS', name.padEnd(10), hand.padEnd(8), 's', q(all.map(r => r.seconds)), 'lvl', q(all.map(r => r.level)), 'under10', all.filter(r => r.seconds < 10).length, '| felled by minute', [0, 1, 2, 3, 4].map(m => q(all.flatMap(r => r.minutes.length > m + 1 || (m === 0) ? [r.minutes[m] ?? 0] : []), [0.5])).join(' '), '| first', q(all.map(r => r.first), [0.5, 0.9], 1), 'alone', q(all.map(r => r.alone), [0.5, 0.9], 1), 'most', q(all.map(r => r.most)), '| by', JSON.stringify(by), 'ms', ((performance.now() - began) / runs).toFixed(0));
    for (const u of undo) { u(); }
  }
}
