import { Costs, type Stage } from '../../src/costs';

// Work laid out by what was being done at each moment of it: every stage Costs is told of (Costs.heard), with when it
// ran, so that a moment within several stages is counted once and the parts add up to the whole. A part is asked in
// order: a moment is the first part's that one of the stages under way then belongs to, and the rest is `unmarked`.
export interface Part { name: string; stages: readonly (Stage | 'unmarked')[] }
interface Ran { stage: Stage; from: number; to: number }
export class StageLedger {
  private readonly ran: Ran[] = [];
  private from = 0;
  private to = 0;
  // Work done with its stages heard, and what it took whole.
  static async of(work: () => Promise<unknown>): Promise<StageLedger> {
    const ledger = new StageLedger(), was = Costs.heard;
    Costs.heard = ledger.hear.bind(ledger);
    ledger.from = performance.now();
    try { await work(); } finally { ledger.to = performance.now(); Costs.heard = was; }
    return ledger;
  }
  private hear(stage: Stage, ms: number): void {
    const to = performance.now();
    this.ran.push({ stage, from: to - ms, to });
  }
  get whole(): number { return this.to - this.from; }
  // Milliseconds by part, every part asked for among them, and the rest.
  by(parts: readonly Part[]): Record<string, number> {
    const out: Record<string, number> = Object.fromEntries([...parts.map(p => [p.name, 0]), ['unmarked', 0]]);
    const at = this.ran.flatMap(r => [{ t: r.from, stage: r.stage, n: 1 }, { t: r.to, stage: r.stage, n: -1 }])
      .sort((a, b) => a.t - b.t);
    const open = new Map<string, number>();
    let last = this.from;
    for (const { t, stage, n } of [...at, { t: this.to, stage: undefined, n: 0 }]) {
      const now = Math.min(this.to, Math.max(last, t));
      const part = parts.find(p => p.stages.some(s => open.get(s)))?.name ?? 'unmarked';
      out[part] = out[part]! + now - last;
      last = now;
      if (stage) { open.set(stage, (open.get(stage) ?? 0) + n); }
    }
    return out;
  }
}
