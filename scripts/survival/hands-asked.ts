import { HallRuns } from './hall-runs';
import { HallTide } from '../../src/survival/hall-tide';
import plan from './hands-asked.json';
// Runs asked of GitHub, never landed: each line of the plan is a hall, a hand, a spell, how many runs, and what comes.
type Line = [hall: string, hand: string, spell: string, runs: number, more: string, besides: string];
const quarter = (a: number[]): string => { const s = [...a].sort((x, y) => x - y);
  return [0.25, 0.5, 0.75].map(p => Math.round(s[Math.floor(s.length * p)]!)).join('/'); };
export class Hands {
  static part(n: number): void {
    for (const line of (plan as Line[]).filter((_, i) => i % 4 === n)) { Hands.line(line); }
  }
  static line([hall, hand, spell, runs, more, besides]: Line): void {
    const tide = HallTide as unknown as { more: object; besides: object }, was = { more: tide.more, besides: tide.besides };
    if (more) { const [at, by, faster] = more.split(',').map(Number); tide.more = { at, by, faster }; }
    if (besides) {
      const [sf, se, sm, of, oe, om] = besides.split(',').map(Number);
      tide.besides = { slinger: { from: sf, every: se, most: sm }, ogre: { from: of, every: oe, most: om } };
    }
    HallRuns.in(hall === 'plain' ? undefined : hall);
    const all = Array.from({ length: runs }, (_, i) => HallRuns.played(`run-${i}`, hand as never, spell === 'all' ? undefined : spell));
    const count = (of: (r: typeof all[number]) => Record<string, number>): string => { const o: Record<string, number> = {};
      for (const r of all) { for (const [k, v] of Object.entries(of(r))) { o[k] = (o[k] ?? 0) + v / runs; } }
      return Object.entries(o).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(' '); };
    console.log('RUNS', hall, hand.padEnd(8), spell.padEnd(6), `more ${more || '-'} besides ${besides || '-'}`, 's', quarter(all.map(r => r.seconds)),
      'level', quarter(all.map(r => r.level)), 'under20', all.filter(r => r.seconds < 20).length, '| by', count(r => ({ [(r.by ?? '-').split('-')[0]!]: 1 })),
      '| hurt', count(r => r.hurts), '| fell', count(r => r.kinds));
    Object.assign(tide, was);
  }
}
