import type { Substance } from '../rules/coats';
import { HallClock } from './hall-clock';
import { HallNames } from './hall-names';
import type { Receipt, Works } from './hall-types';

// What one thing of theirs has done of late: how much harm, and to how many; how many blows, shafts or spells it took;
// and to how many it came, harmed or not.
export interface Did { harm: number; harmed: number; took: number; met: number }
// harm, took, met: as above, by whom or what it was; hurt: a blow has told on whoever plays; joins: one thing used what
// another had made.
interface Mark { tick: number; kind: 'harm' | 'took' | 'met' | 'hurt' | 'joins'; by: string; who: string; n: number }

// The last minute's work of each thing that they have (OR-14378), from the record of what happened and from nothing
// else. What a coat does as it goes off is the work of whatever laid it, and a bolt of the signature is the
// signature's.
export class HallWork {
  static readonly seconds = 60;
  private marks: Mark[] = [];
  // Which bolts are the signature's, and who last laid each substance that has gone off.
  private readonly signed = new Set<number>();
  private readonly laid = new Map<string, string>();
  // Who has fallen in that time.
  private fell: number[] = [];
  private tick = 0;
  private static readonly takes = { turned: 'force_shield', hangs: 'protection_from_arrows', dies: 'invulnerability',
    shared: 'reaction:fork' } as const;
  hears(all: readonly Receipt[]): void {
    const signs = all.some(r => r.kind === 'signs');
    for (const r of all) {
      this.tick = r.tick;
      if (signs && r.kind === 'looses' && r.toward) { this.signed.add(r.bolt); }
      if (r.kind === 'lands' || r.kind === 'stopped') { this.ended.push(r.bolt); }
      if (r.kind === 'blasts') { this.laid.set(r.of, r.from); }
    }
    for (const r of all) { this.hear(r); }
    for (const bolt of this.ended.splice(0)) { this.signed.delete(bolt); }
    const since = this.tick - HallWork.seconds * HallClock.ticks;
    if ((this.marks[0]?.tick ?? Infinity) < since) { this.marks = this.marks.filter(m => m.tick >= since); }
    if ((this.fell[0] ?? Infinity) < since) { this.fell = this.fell.filter(t => t >= since); }
  }
  // Those bolts that are at an end in this tick, whose harm may be told after that.
  private readonly ended: number[] = [];
  private hear(r: Receipt): void {
    if (r.kind === 'falls' && r.who !== HallNames.you) { this.fell.push(r.tick); return; }
    if (r.kind === 'touches') { this.puts('met', r.ability, r.who); return; }
    if (r.kind === 'turned' || r.kind === 'hangs' || r.kind === 'dies' || r.kind === 'shared') {
      this.puts('took', HallWork.takes[r.kind], HallNames.you);
      return;
    }
    if (r.kind === 'shivers') {
      this.puts('took', r.who.startsWith('image') ? 'aura:fork' : 'area:fork', r.who);
      return;
    }
    if (r.kind === 'coats' || r.kind === 'blasts') { this.joins(r.of, r.from, r.by); return; }
    if (r.kind !== 'harms') { return; }
    if (r.who === HallNames.you) { this.puts('hurt', r.with, r.who); return; }
    const by = r.bolt !== undefined && this.signed.has(r.bolt) ? 'signature'
      : r.with === 'given' ? HallWork.takes.turned : this.laid.get(r.with) ?? r.with;
    this.puts('harm', by, r.who, Math.min(r.harm, r.had));
    if (r.after) { this.joins('heap', r.after, r.with); }
  }
  private puts(kind: Mark['kind'], by: string, who: string, n = 1): void {
    this.marks.push({ tick: this.tick, kind, by, who, n });
  }
  private joins(of: Substance | 'heap', from: string, by: string): void {
    if (from !== by) { this.puts('joins', `${of}:${from}>${by}`, by); }
  }
  // How many blows have told on whoever plays.
  get hurt(): number { return this.marks.filter(m => m.kind === 'hurt').length; }
  get fallen(): number { return this.fell.length; }
  of(by: string): Did {
    const { harm = [], took = [], met = [] } = Object.groupBy(this.marks.filter(m => m.by === by), m => m.kind);
    return { harm: Math.round(harm.reduce((n, m) => n + m.n, 0)), harmed: HallWork.whom(harm), took: took.length,
      met: HallWork.whom(met) };
  }
  private static whom(all: readonly Mark[]): number { return new Set(all.map(m => m.who)).size; }
  // How many times one used what the other had made.
  used({ of }: Pick<Works, 'of'>, maker: string, user: string): number {
    return this.marks.filter(m => m.kind === 'joins' && m.by === `${of}:${maker}>${user}`).length;
  }
}
