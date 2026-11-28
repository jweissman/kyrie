import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RegisterTickets } from '../register-tickets';
import { Acceptance } from './acceptance';
import { ColdPlay, type ColdRound } from './cold-play';

// The hypotheses ledger (doc/architecture/hypotheses.json): each bet names its work (rows, a branch), a measure (a
// cold-play criterion, a gate's measure, the owner's next play), the change predicted and the day it was made, so
// that the meter says whether the work did what it was done for. A bet waits to land (its rows not all closed, and no
// landing written), then waits on its rounds (two cold-play rounds after it landed; a night's reading written back
// for a gate's measure; the owner's play, written into the ledger by hand), then is held, missed or unclear: held
// where the change reached the prediction, missed where it did not move or moved the wrong way, unclear between, or
// where the measure could not show it (a criterion already at its ceiling).
export interface Bet {
  id: string; made: string; why?: string;
  work: { rows: string[]; branch?: string };
  measure: { kind: 'cold-play'; criterion: string } | { kind: 'quality' | 'quantity'; measure: string }
    | { kind: 'owner-play'; said: string };
  // The change predicted: criterion points (cold play), a fraction of its reading when made (a gate's, with from),
  // the count said (the owner's play).
  predicted: number; from?: number;
  landed?: { date: string; sha?: string };
  outcome?: { date: string; value: number; note: string };
}
export type Standing = 'waiting to land' | 'waiting on rounds' | 'held' | 'missed' | 'unclear';
export interface Judged { bet: Bet; standing: Standing; said: string }
// What a bet is judged by: each row's state, the rounds, each gate's readings by measure, and where git is (for a
// round's descent from a landing; none, and the dates say).
export interface World { states: Map<string, string>; rounds: ColdRound[]; quality: Record<string, number | null>;
  quantity: Record<string, number | null>; root?: string }

export class Hypotheses {
  static readonly file = 'doc/architecture/hypotheses.json';
  static readonly needed = 2;
  static read(root: string): Bet[] {
    const path = join(root, this.file);
    if (!existsSync(path)) { return []; }
    const bets = (JSON.parse(readFileSync(path, 'utf8')) as { bets: Bet[] }).bets;
    for (const b of bets) {
      if (!b.id || !/^\d{4}-\d{2}-\d{2}$/.test(b.made) || !b.work?.rows?.length || !Number.isFinite(b.predicted)) {
        throw new Error(`Incomplete hypothesis ${b.id || '(no id)'} in ${this.file}`);
      }
    }
    if (new Set(bets.map(b => b.id)).size !== bets.length) { throw new Error(`Duplicate hypothesis in ${this.file}`); }
    return bets;
  }
  static judge(bet: Bet, world: World): Judged {
    const room = this.room(bet, world);
    if (room) { return room; }
    const landed = !!bet.landed || bet.work.rows.every(id => this.closed(world, id));
    if (!landed) {
      return { bet, standing: 'waiting to land', said: `${bet.work.rows.filter(id => !this.closed(world, id)).join(', ')} open` };
    }
    const m = bet.measure;
    if (m.kind === 'cold-play') { return this.cold(bet, m.criterion, world); }
    if (m.kind === 'owner-play') {
      if (!bet.outcome) { return { bet, standing: 'waiting on rounds', said: '0 of 1: the owner\'s next play' }; }
      return this.verdict(bet, bet.outcome.value, `${bet.outcome.value} (${bet.outcome.note})`, true);
    }
    const now = world[m.kind][m.measure] ?? null;
    if (now === null || bet.from === undefined || now === bet.from) {
      return { bet, standing: 'waiting on rounds', said: `0 of 1: a night's ${m.measure} after landing` };
    }
    return this.verdict(bet, (now - bet.from) / bet.from, `${bet.from} → ${now}`, false);
  }
  private static score(r: ColdRound, criterion: string): number | undefined { return r.criteria[criterion]?.score; }
  private static mean(rounds: ColdRound[], criterion: string): number {
    return rounds.reduce((n, r) => n + (this.score(r, criterion) ?? 0), 0) / rounds.length;
  }
  // A cold-play bet its criterion cannot show (already at its ceiling, or floor) is unclear from the day it is made.
  private static room(bet: Bet, world: World): Judged | null {
    if (bet.measure.kind !== 'cold-play') { return null; }
    const criterion = bet.measure.criterion;
    const before = world.rounds.filter(r => r.date <= bet.made && this.score(r, criterion) !== undefined);
    if (!before.length) { return null; }
    const was = this.mean(before, criterion), max = before[0]!.criteria[criterion]!.max, to = was + bet.predicted;
    return to > max || to < 0 ? { bet, standing: 'unclear', said: `${criterion} already ${this.n(was)} of ${max}: `
      + `no room for ${bet.predicted > 0 ? '+' : ''}${bet.predicted}` } : null;
  }
  private static cold(bet: Bet, criterion: string, world: World): Judged {
    const scored = world.rounds.filter(r => this.score(r, criterion) !== undefined);
    const before = scored.filter(r => r.date <= bet.made);
    const after = scored.filter(r => this.after(world.root, r, bet.landed, bet.made)).slice(-this.needed);
    const was = before.length ? this.mean(before, criterion) : null;
    if (after.length < this.needed) {
      return { bet, standing: 'waiting on rounds', said: `${after.length} of ${this.needed}` };
    }
    if (was === null) { return { bet, standing: 'unclear', said: 'no round before the bet to compare' }; }
    const now = this.mean(after, criterion);
    return this.verdict(bet, now - was, `${criterion} ${this.n(was)} → ${this.n(now)}`, false);
  }
  // Held where the change reached the prediction; missed where it did not move or went the other way; unclear between.
  // exact: a count said (the owner's play), held only where it is what was predicted.
  private static verdict(bet: Bet, change: number, said: string, exact: boolean): Judged {
    if (exact) { return { bet, standing: change === bet.predicted ? 'held' : 'missed', said }; }
    const toward = bet.predicted >= 0 ? change : -change, wanted = Math.abs(bet.predicted);
    const standing: Standing = toward >= wanted ? 'held' : toward <= 0 ? 'missed' : 'unclear';
    return { bet, standing, said };
  }
  // What the ledger is judged by here: the register's states, the cold-play rounds, the gates' readings tonight (else
  // the experience gate's CI baseline, and the world gate's last verdicts kept), and git for the rounds' descent.
  static world(root: string, env = process.env): World {
    const states = new Map(RegisterTickets.rows(RegisterTickets.text()).map(r => [r.id, r.state as string]));
    const tonight = Acceptance.json(env.QUALITY_READINGS) as Record<string, number | null> | null;
    const base = (Acceptance.json(join(root, Acceptance.quality)) as Record<string, Record<string, number>> | null)?.ci;
    const files = env.QUANTITY_READINGS ? env.QUANTITY_READINGS.split(',') : [join(root, Acceptance.kept)];
    const rows = files.flatMap(f => (Acceptance.json(f) as { rows?: { id: string; value: number | null }[] } | null)
      ?.rows ?? []);
    const read = Object.fromEntries(Object.entries(tonight ?? {}).filter(([, v]) => v !== null));
    return { states, rounds: ColdPlay.read(root), quality: { ...base, ...read }, root,
      quantity: Object.fromEntries(rows.map(r => [r.id, r.value])) };
  }
  static closed(world: World, id: string): boolean {
    return world.states.get(id) === 'closed' || world.states.get(id) === 'duplicate';
  }
  static judged(root: string, env = process.env): Judged[] {
    const world = this.world(root, env);
    return this.read(root).map(b => this.judge(b, world));
  }
  // A bet as the meter says it: its measure and prediction, its work, where it stands.
  static said(j: Judged): string {
    const b = j.bet, m = b.measure, sign = b.predicted > 0 ? '+' : '';
    const what = m.kind === 'cold-play' ? `cold play's ${m.criterion} ${sign}${b.predicted}`
      : m.kind === 'owner-play' ? `${m.said}: ${b.predicted}`
      : `the ${m.kind === 'quality' ? 'experience' : 'world'} gate's ${m.measure} ${sign}${Math.round(100 * b.predicted)}%`;
    return `${b.id} ${what} (${[...b.work.rows, ...b.work.branch ? [b.work.branch] : []].join(', ')}; ${b.made}): `
      + `${j.standing}, ${j.said}`;
  }
  static n(x: number): string { return String(Math.round(x * 100) / 100); }
  // Held among those judged held or missed; none judged, no rate.
  static rate(judged: Judged[]): string {
    const held = judged.filter(j => j.standing === 'held').length, missed = judged.filter(j => j.standing === 'missed').length;
    return held + missed ? `${held} of ${held + missed} held (${Math.round(100 * held / (held + missed))}%)`
      : 'none judged yet';
  }
  // A round after the bet's landing: descended from its sha where both commits are known here, else played on a
  // later day than it landed (or was made).
  static after(root: string | undefined, round: ColdRound, landed: Bet['landed'], made: string): boolean {
    if (landed?.sha && root) {
      try {
        execFileSync('git', ['merge-base', '--is-ancestor', landed.sha, round.sha], { cwd: root, stdio: 'ignore' });
        return true;
      } catch (e) {
        if ((e as { status?: number }).status === 1) { return false; }
      }
    }
    return round.date > (landed?.date ?? made);
  }
}
