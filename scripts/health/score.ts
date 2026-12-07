import { Acceptance, type AcceptanceScore, type Instrument, type InstrumentScore } from './acceptance';
import { ColdPlay, type ColdRound } from './cold-play';
import { HealthTrees, type TreeDef, type TreeId, type Verdict } from './trees';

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
// aspect: the position (0 to 5) of the aspect its capability is in, which says its tree; none, and it is Game's.
export interface DefectInput { id: string; status: string; existedYesterday: boolean; aspect?: number }
// tree: whose cost it is (Game where unsaid); engine: shown in Game's line for the engine.
export interface Ratchet { id: string; name: string; why: string; count: number; recorded?: number; tree?: TreeId;
  engine?: boolean }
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
  // The acceptance instruments as read tonight (scripts/health/acceptance.ts); none, and each tree's tenth is nothing.
  acceptance?: Instrument[];
  // The owner's last verdict of play (HealthTrees' Verdict); none, and Experience's half for it is nothing.
  verdict?: Verdict | null;
  // Each performance measure with a target, as read tonight (PerformanceSynthesis.rows); none, and Game's share for
  // it is nothing.
  performance?: Performed[];
}
export interface Performed { id: string; label: string; target: number | null; reading: number | null }
export interface Age { id: string; date: string | null; days: number | null; cost: number; newToday: boolean;
  tree: TreeId }
export interface AspectScore {
  // value: the share met of what is due, or null where nothing is asked (never a vacuous 100: the owner, 28 November).
  id: string; name: string; value: number | null; eligible: number; met: number; missing: Capability[];
}
// A move: what to do (text), why it counts (why), the headline points it would bring (points; net after its tree's
// clamp), its effort counted from the work it names (basis), and the tree it moves.
export interface Move { text: string; why: string; basis: string; points: number; net: number; effort: number;
  tree: TreeId }
export interface TreeScore {
  id: TreeId; name: string; value: number; raw: number;
  cold: number | null; feature: number | null; aspects: AspectScore[]; performance: number | null;
  // Game's line for the engine: aspects V and VI, and the engine's ratchets.
  engine: { feature: number | null; cost: number } | null;
  acceptance: AcceptanceScore; p1: number; debt: number; start: number;
  // The owner's verdict as read (ten points a point of fun; null, none) and what its cap took from the tree's gains.
  owner: number | null; capped: number;
  moves: Move[]; largest: Move[];
}
export interface HealthScore {
  verified: boolean;
  headline: number;
  // value: judged above the baseline (HealthTrees.harsh), each round's; mean: the rounds' totals as scored.
  cold: { value: number; mean: number; rounds: ColdRound[] };
  feature: { value: number | null; aspects: AspectScore[] };
  acceptance: AcceptanceScore;
  trees: TreeScore[];
  p0: string[];
  p1: { cost: number; defects: Age[] };
  debt: { cost: number; ratchets: Ratchet[] };
  start: { ms: number | null; source: string; cost: number };
  moves: Move[];
  largest: Move[];
}
interface Parts { verdict?: Verdict | null; cold: number; rounds: ColdRound[]; aspects: AspectScore[]; defects: Age[];
  ratchets: Ratchet[];
  start: HealthScore['start']; instruments: Instrument[]; performed: Performed[] }

export class HealthScoreModel {
  static readonly months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  static clamp(n: number): number { return Math.max(0, Math.min(100, n)); }
  static mean(xs: (number | null)[]): number | null {
    const read = xs.filter((x): x is number => x !== null);
    return read.length ? read.reduce((a, b) => a + b, 0) / read.length : null;
  }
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
    return { id: input.id, date, days, cost, newToday: !input.existedYesterday, tree: HealthTrees.of(input.aspect) };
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
  // The slice's P1 count (a ratchet recorded in CI) read live and paid by each tree for its own P1s that existed
  // yesterday (P0s and today's filings aside).
  static ratchets(input: HealthInput, defects: Age[]): Ratchet[] {
    return input.ratchets.flatMap(r => r.id !== 'slice' ? [{ ...r, tree: r.tree ?? 'game' }]
      : HealthTrees.all.map(t => ({ ...r, id: `slice:${t.id}`, name: `${r.name}, ${t.name}`, tree: t.id,
        recorded: r.count,
        count: input.p1.filter((d, i) => d.existedYesterday && defects[i]!.tree === t.id).length })));
  }
  static compute(input: HealthInput): HealthScore {
    if (input.aspects.length !== 6) { throw new Error('Health requires six aspects'); }
    const rounds = ColdPlay.qualifying(input.rounds, input.date);
    const mean = this.mean(rounds.map(r => r.total)) ?? 0;
    const cold = this.mean(rounds.map(r => HealthTrees.harsh(r.total))) ?? 0;
    const aspects = input.aspects.map(a => this.aspect(a)), feature = this.mean(aspects.map(a => a.value));
    const defects = input.p1.map(d => this.defect(d, input.date)), ratchets = this.ratchets(input, defects);
    const parts: Parts = { cold, rounds, aspects, defects, ratchets, start: this.start(input.start),
      instruments: input.acceptance ?? [], verdict: input.verdict,
      performed: (input.performance ?? []).filter(p => p.target !== null && p.reading !== null) };
    const trees = HealthTrees.all.map(t => this.tree(t, parts));
    const result: HealthScore = { verified: rounds.length === 3 && feature !== null,
      headline: this.clamp(trees.reduce((n, t) => n + t.value, 0) / trees.length),
      cold: { value: cold, mean, rounds }, feature: { value: feature, aspects },
      acceptance: Acceptance.score(parts.instruments), trees, p0: input.p0,
      p1: { cost: defects.reduce((n, d) => n + d.cost, 0), defects },
      debt: { cost: Math.round(10 * trees.reduce((n, t) => n + t.debt, 0)) / 10, ratchets }, start: parts.start,
      moves: [], largest: [] };
    const all = trees.flatMap(t => this.candidates(t, parts, rounds.length === 3));
    result.moves = this.quickest(all, 5);
    result.largest = this.biggest(all, 5);
    for (const t of trees) {
      const own = all.filter(m => m.tree === t.id);
      t.moves = this.quickest(own, 3);
      t.largest = this.biggest(own, 3);
    }
    return result;
  }
  static quickest(moves: Move[], n: number): Move[] {
    return [...moves].sort((a, b) => b.points / b.effort - a.points / a.effort || b.points - a.points
      || a.text.localeCompare(b.text)).slice(0, n);
  }
  static biggest(moves: Move[], n: number): Move[] {
    return [...moves].sort((a, b) => b.points - a.points || a.effort - b.effort || a.text.localeCompare(b.text))
      .slice(0, n);
  }
  // A tree's reading: its parts weighed (HealthTrees.weights), less what it pays, held between 0 and 100.
  static tree(t: TreeDef, parts: Parts): TreeScore {
    const aspects = t.aspects.map(i => parts.aspects[i]!), feature = this.mean(aspects.map(a => a.value));
    const mine = parts.ratchets.filter(r => r.tree === t.id);
    const acceptance = Acceptance.score(parts.instruments.filter(i => HealthTrees.instrument(i) === t.id));
    const p1 = parts.defects.filter(d => d.tree === t.id).reduce((n, d) => n + d.cost, 0);
    const debt = Math.round(10 * mine.reduce((n, r) => n + this.owed(r), 0)) / 10;
    const start = t.cold ? parts.start.cost : 0, w = HealthTrees.weights(t);
    // The owner's verdict is read and shown, never weighed nor capping (the owner, 7 December: humans are never the
    // gate; cold play carries Experience).
    const owner = t.cold && parts.verdict ? 10 * parts.verdict.fun : null;
    const performance = w.performance ? this.mean(parts.performed.map(p => this.performs(p))) : null;
    const gains = (w.owner + w.cold) * (t.cold ? parts.cold : 0) + w.feature * (feature ?? 0)
      + w.performance * (performance ?? 0) + w.acceptance * (acceptance.value ?? 0);
    const capped = 0;
    const raw = gains - capped - p1 - debt - start;
    const engine = t.engine ? { feature: this.mean(t.engine.map(i => parts.aspects[i]!.value)),
      cost: Math.round(10 * mine.filter(r => r.engine).reduce((n, r) => n + this.owed(r), 0)) / 10 } : null;
    return { id: t.id, name: t.name, value: this.clamp(raw), raw, cold: t.cold ? parts.cold : null, feature, aspects,
      performance,
      engine, acceptance, p1, debt, start, owner, capped, moves: [], largest: [] };
  }
  // A measure against its target, out of 100: met is 100, twice the target 50, ten times 10.
  static performs(p: Performed): number { return 100 * Math.min(1, p.target! / Math.max(p.reading!, 1e-9)); }
  // A zero-target ratchet owes by its own count, absolutely: 0.7 × log10(1 + count), so that halving any analyzer's
  // count is worth the same (about 0.2) wherever it stands, and a count at zero owes nothing (the owner, 28 November:
  // "favor absolute measurements … summing the outputs of static analyzers").
  static owed(r: Ratchet): number { return r.count <= 0 ? 0 : 0.7 * Math.log10(1 + r.count); }
  // A move's points in the headline: a third of what it brings its tree, and net of the tree's clamp.
  static move(said: Pick<Move, 'text' | 'why' | 'basis'>, points: number, effort: number, tree: TreeScore): Move {
    const share = HealthTrees.all.length;
    return { ...said, points: points / share, effort, tree: tree.id,
      net: (this.clamp(tree.raw + points) - tree.value) / share };
  }
  static candidates(t: TreeScore, parts: Parts, verified: boolean): Move[] {
    const moves: Move[] = [], w = HealthTrees.weights(HealthTrees.all.find(d => d.id === t.id)!);
    if (t.cold !== null && !verified) {
      const potential = this.mean([...parts.rounds.map(r => HealthTrees.harsh(r.total)), 100]) ?? 0;
      moves.push(this.move({ text: 'Run a cold-play round', why: 'the meter is unverified without three recent rounds',
        basis: 'one round' }, Math.max(0, (potential - parts.cold) * w.cold), 1, t));
    }
    for (const r of parts.ratchets.filter(r => r.tree === t.id && r.count > 0)) {
      moves.push(this.move({ text: `Bring "${r.name}" to zero`, why: r.why, basis: `${r.count} left` },
        this.owed(r), r.count, t));
    }
    for (const d of parts.defects.filter(d => d.tree === t.id && d.cost > 0)) {
      moves.push(this.move({ text: `Close or split ${d.id}`, basis: 'one row, re-checked',
        why: `a P1 ${d.days === null ? 'undated' : `${d.days} days open`}` }, d.cost, 1, t));
    }
    if (w.performance) {
      for (const p of parts.performed.filter(p => this.performs(p) < 100)) {
        moves.push(this.move({ text: `Bring "${p.label}" to its target`, why: 'BRIEF.md §4\'s target, unmet',
          basis: `${p.reading} against ${p.target}` }, w.performance * (100 - this.performs(p)) / parts.performed.length,
        3, t));
      }
    }
    const asked = w.feature ? t.aspects.filter(a => a.eligible > 0).length : 0;
    for (const a of asked ? t.aspects : []) {
      const each = 100 * w.feature / asked / a.eligible;
      for (const c of a.missing) { moves.push(this.capability(a, c, each, t)); }
    }
    return [...moves, ...this.accepted(t.acceptance.instruments, 100 * w.acceptance, t)];
  }
  // A measure an acceptance instrument holds that does not hold tonight: brought back within its band or contract.
  private static accepted(instruments: InstrumentScore[], weight: number, t: TreeScore): Move[] {
    const read = instruments.filter(i => i.value !== null);
    return read.flatMap(i => i.measures.filter(m => !m.holds).map(m => this.move({
      text: `${i.id === 'quality' || i.id === 'quantity' ? 'Bring within its band' : 'Meet'} "${m.label}"`,
      basis: `one measure: ${m.said}`, why: `${i.name}: ${i.held} of ${i.measures.length} held` },
    weight / read.length / i.measures.length, m.effort ?? 1, t)));
  }
  private static capability(a: AspectScore, c: Capability, points: number, t: TreeScore): Move {
    const unmet = c.unmet ?? [], open = c.open ?? [], more = open.length > 3 ? ', …' : '';
    const rows = open.length ? open.slice(0, 3).join(', ') + more : 'nothing wanted or broken on it';
    const text = c.named ? `Mend "${c.title}"'s proof: ${unmet.length} of its ${c.named} met scenarios do not hold`
      : `Find or write a representative for "${c.title}"`;
    const basis = c.named ? `${unmet.slice(0, 2).join('; ')}${unmet.length > 2 ? '; …' : ''} · ${rows}`
      : `no met scenario in its feature file · ${rows}`;
    return this.move({ text, why: `${a.id} ${a.name}: ${a.met} of ${a.eligible} capabilities represented`, basis },
      points, Math.max(1, unmet.length || 1), t);
  }
}
