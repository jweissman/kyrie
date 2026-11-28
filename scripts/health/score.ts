import { Acceptance, type AcceptanceScore, type Instrument, type InstrumentScore } from './acceptance';
import { ColdPlay, type ColdRound } from './cold-play';

export interface Capability {
  id: string;
  title: string;
  due: boolean;
  met: boolean;
  // What meeting it would take: how many pins it names, those not met, and the live rows placed on it.
  named?: number;
  unmet?: string[];
  open?: string[];
}
export interface AspectInput { id: string; name: string; capabilities: Capability[] }
export interface DefectInput { id: string; status: string; existedYesterday: boolean }
export interface Ratchet { id: string; name: string; why: string; count: number; recorded?: number }
// The experience gate's own measure of a new world's start, "a new life to its first frame" (scripts/quality), in ms,
// and whence it was read: the night's CI reading, or the CI baseline kept from one. None, and there is no penalty.
export interface StartReading { ms: number; source: string }
export interface HealthInput {
  date: string;
  start?: StartReading | null;
  rounds: ColdRound[];
  aspects: AspectInput[];
  p0: string[];
  p1: DefectInput[];
  ratchets: Ratchet[];
  // The acceptance instruments as read tonight (scripts/health/acceptance.ts); none, and the component reads nothing.
  acceptance?: Instrument[];
}
export interface Age { id: string; date: string | null; days: number | null; cost: number; newToday: boolean }
export interface AspectScore {
  // value: the share met of what is due, or null where nothing is asked (never a vacuous 100: the owner, 28 November).
  id: string; name: string; value: number | null; eligible: number; met: number; missing: Capability[];
}
// A move: what to do (text), why it counts (why), the headline points it would bring (points; net after the clamp), and
// its effort counted from the work it names (basis): a capability's unmet pins and open rows, a ratchet's count.
export interface Move { text: string; why: string; basis: string; points: number; net: number; effort: number }
export interface HealthScore {
  verified: boolean;
  headline: number;
  cold: { value: number; rounds: ColdRound[] };
  feature: { value: number | null; aspects: AspectScore[] };
  acceptance: AcceptanceScore;
  p0: string[];
  p1: { cost: number; defects: Age[] };
  debt: { cost: number; ratchets: Ratchet[] };
  start: { ms: number | null; source: string; cost: number };
  moves: Move[];
  largest: Move[];
}

export class HealthScoreModel {
  // The headline's parts (the owner, 28 November: 10% for the acceptance instruments there are): cold play and the
  // features alike, the acceptance instruments a tenth; each a share of 100, a part with no reading counting nothing.
  static readonly weights = { cold: 0.45, feature: 0.45, acceptance: 0.1 } as const;
  static readonly months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  static clamp(n: number): number { return Math.max(0, Math.min(100, n)); }
  static age(today: string, date: string): number {
    return (ColdPlay.date(today) - ColdPlay.date(date)) / ColdPlay.day;
  }
  static calendar(day: string, month: string, year: string | undefined, today: string): string {
    const m = String(this.months.indexOf(month.toLowerCase().slice(0, 3)) + 1).padStart(2, '0');
    const suffix = `${m}-${day.padStart(2, '0')}`;
    const inferred = Number(today.slice(0, 4)) - (suffix > today.slice(5) ? 1 : 0);
    return `${year ?? inferred}-${suffix}`;
  }
  static statusDate(status: string, today: string): string | null {
    const lead = status.replaceAll('*', '');
    const dates: { date: string; index: number }[] = [];
    for (const match of lead.matchAll(/\b(\d{4}-\d{2}-\d{2})\b/g)) {
      dates.push({ date: match[1]!, index: match.index });
    }
    const dated = /\b(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)(?:[a-z]*)\.?(?:\s+(\d{4}))?\b/gi;
    for (const match of lead.matchAll(dated)) {
      dates.push({ date: this.calendar(match[1]!, match[2]!, match[3], today), index: match.index });
    }
    const reversed = /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+(\d{1,2})(?:,?\s+(\d{4}))?\b/gi;
    for (const match of lead.matchAll(reversed)) {
      dates.push({ date: this.calendar(match[2]!, match[1]!, match[3], today), index: match.index });
    }
    return dates.filter(d => Number.isFinite(ColdPlay.date(d.date)) && d.date <= today)
      .sort((a, b) => a.index - b.index)[0]?.date ?? null;
  }
  static defect(input: DefectInput, today: string): Age {
    const date = this.statusDate(input.status, today), days = date ? this.age(today, date) : null;
    const cost = !input.existedYesterday ? 0 : days === null ? 1
      : days < 7 ? 0 : Math.min(3, 1 + Math.floor((days - 7) / 14));
    return { id: input.id, date, days, cost, newToday: !input.existedYesterday };
  }
  // A point for each second past one that a new world takes to start (the owner, 28 November), never below nothing.
  static start(reading: StartReading | null | undefined): HealthScore['start'] {
    if (!reading || !Number.isFinite(reading.ms)) { return { ms: null, source: 'no reading', cost: 0 }; }
    return { ms: reading.ms, source: reading.source, cost: Math.max(0, reading.ms / 1000 - 1) };
  }
  // The penalty as the report says it: "start 4.9 s: −3.9", or that there was no reading.
  static said(start: HealthScore['start'] | undefined): string {
    return !start || start.ms === null ? 'start: no reading, no penalty'
      : `start ${(start.ms / 1000).toFixed(1)} s: −${start.cost.toFixed(1)}`;
  }
  static aspect(input: AspectInput): AspectScore {
    const due = input.capabilities.filter(c => c.due), met = due.filter(c => c.met);
    return { id: input.id, name: input.name, value: due.length ? 100 * met.length / due.length : null,
      eligible: due.length, met: met.length, missing: due.filter(c => !c.met) };
  }
  static compute(input: HealthInput): HealthScore {
    if (input.aspects.length !== 6) { throw new Error('Health requires six aspects'); }
    const rounds = ColdPlay.qualifying(input.rounds, input.date);
    const cold = rounds.length ? rounds.reduce((sum, r) => sum + r.total, 0) / rounds.length : 0;
    const aspects = input.aspects.map(a => this.aspect(a));
    // The mean over the aspects asked anything; none asked, no feature reading, and the headline is unverified.
    const asked = aspects.flatMap(a => a.value === null ? [] : [a.value]);
    const feature = asked.length ? asked.reduce((sum, v) => sum + v, 0) / asked.length : null;
    const defects = input.p1.map(d => this.defect(d, input.date)), cost = defects.reduce((n, d) => n + d.cost, 0);
    const ratchets = input.ratchets.map(r => r.id === 'slice'
      ? { ...r, recorded: r.count, count: input.p1.filter(d => d.existedYesterday).length } : r);
    const debt = Math.round(10 * ratchets.reduce((n, r) => n + this.owed(r), 0)) / 10;
    const start = this.start(input.start), acceptance = Acceptance.score(input.acceptance ?? []), w = this.weights;
    const raw = w.cold * cold + w.feature * (feature ?? 0) + w.acceptance * (acceptance.value ?? 0) - cost - debt
      - start.cost, headline = this.clamp(raw);
    const result: HealthScore = { verified: rounds.length === 3 && feature !== null, headline,
      cold: { value: cold, rounds }, feature: { value: feature, aspects }, acceptance, p0: input.p0,
      p1: { cost, defects }, debt: { cost: debt, ratchets }, start, moves: [], largest: [] };
    const all = this.candidates(result, raw);
    result.moves = [...all].sort((a, b) => b.points / b.effort - a.points / a.effort || b.points - a.points
      || a.text.localeCompare(b.text)).slice(0, 5);
    result.largest = [...all].sort((a, b) => b.points - a.points || a.effort - b.effort || a.text.localeCompare(b.text))
      .slice(0, 5);
    return result;
  }
  // A zero-target ratchet owes by its own count, absolutely: 0.7 × log10(1 + count), so that halving any analyzer's
  // count is worth the same (about 0.2) wherever it stands, and a count at zero owes nothing (the owner, 28 November:
  // "favor absolute measurements … summing the outputs of static analyzers").
  static owed(r: Ratchet): number { return r.count <= 0 ? 0 : 0.7 * Math.log10(1 + r.count); }
  static move(said: Pick<Move, 'text' | 'why' | 'basis'>, points: number, effort: number,
    at: { raw: number; headline: number }): Move {
    return { ...said, points, effort, net: this.clamp(at.raw + points) - at.headline };
  }
  static candidates(score: HealthScore, raw: number): Move[] {
    const moves: Move[] = [], at = { raw, headline: score.headline };
    if (!score.verified) {
      const rounds = score.cold.rounds;
      const potential = (rounds.reduce((sum, r) => sum + r.total, 0) + 100) / (rounds.length + 1);
      moves.push(this.move({ text: 'Run a cold-play round', why: 'the meter is unverified without three recent rounds',
        basis: 'one round' }, Math.max(0, (potential - score.cold.value) * this.weights.cold), 1, at));
    }
    for (const r of score.debt.ratchets.filter(r => r.count > 0)) {
      moves.push(this.move({ text: `Bring "${r.name}" to zero`, why: r.why, basis: `${r.count} left` },
        this.owed(r), r.count, at));
    }
    for (const d of score.p1.defects.filter(d => d.cost > 0)) {
      moves.push(this.move({ text: `Close or split ${d.id}`, basis: 'one row, re-checked',
        why: `a P1 ${d.days === null ? 'undated' : `${d.days} days open`}` }, d.cost, 1, at));
    }
    const asked = score.feature.aspects.filter(a => a.eligible > 0).length;
    for (const a of score.feature.aspects) {
      const each = 100 * this.weights.feature / asked / a.eligible;
      for (const c of a.missing) { moves.push(this.capability(a, c, each, at)); }
    }
    return [...moves, ...this.accepted(score.acceptance.instruments, at)];
  }
  // A measure an acceptance instrument holds that does not hold tonight: brought back within its band or contract.
  private static accepted(instruments: InstrumentScore[], at: { raw: number; headline: number }): Move[] {
    const read = instruments.filter(i => i.value !== null);
    return read.flatMap(i => i.measures.filter(m => !m.holds).map(m => this.move({
      text: `${i.id === 'censuses' ? 'Meet' : 'Bring within its band'} "${m.label}"`, basis: `one measure: ${m.said}`,
      why: `${i.name}: ${i.held} of ${i.measures.length} held` },
    100 * this.weights.acceptance / read.length / i.measures.length, m.effort ?? 1, at)));
  }
  private static capability(a: AspectScore, c: Capability, points: number,
    at: { raw: number; headline: number }): Move {
    const unmet = c.unmet ?? [], open = c.open ?? [], more = open.length > 3 ? ', …' : '';
    const rows = open.length ? `${open.length} open row${open.length > 1 ? 's' : ''} on it (${open.slice(0, 3).join(', ')}${more})`
      : 'no open rows on it';
    const text = c.named ? `Meet "${c.title}": ${unmet.length} of its ${c.named} pins not met`
      : `Prove "${c.title}" with a feature pin`;
    const basis = c.named ? `${unmet.slice(0, 2).join('; ')}${unmet.length > 2 ? '; …' : ''} · ${rows}`
      : `no pin names it · ${rows}`;
    return this.move({ text, why: `${a.id} ${a.name}: ${a.met} of ${a.eligible} capabilities proved`, basis }, points,
      Math.max(1, unmet.length + open.length), at);
  }
}
