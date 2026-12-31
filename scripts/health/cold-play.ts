import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';

export interface ColdRound {
  date: string;
  sha: string;
  kind: string;
  session: string;
  rubric: { id: string; version: string };
  criteria: Record<string, { score: number; max: number }>;
  total: number;
  evidence: string[];
}
// A round as the exit conditions read it (scripts/health/exit.ts): its date, kind and session, its total of 100, the
// rubric it was judged on and the client it was played on. Both kinds of record give one: a round kept as JSON under
// doc/cold-play/rounds, and a round judged by scripts/cold-play/judge.sh under the beta's cold results, whose judge.md
// ends "TOTAL: n / 100" and whose about.txt says the rubric and the client.
export interface Judged { date: string; kind: string; session: string; total: number; rubric: string; client: string;
  sources?: string[] }

export class ColdPlay {
  static readonly directory = 'doc/cold-play/rounds';
  static readonly day = 86_400_000;
  static readonly criteria = ['beginning', 'agency', 'trust', 'discovery', 'continuation'];
  // Each version's criteria (doc/cold-play/rubric.md). Version 2 (the owner, 29 November: the first hour read 80 and 85
  // while the owner found it "miserable … not fun to play yet") adds what version 1 never asked: a screen's economy,
  // the anchors a player can count on, and plain pleasure.
  static readonly versions: Readonly<Record<string, readonly string[]>> = {
    1: ColdPlay.criteria, 2: [...ColdPlay.criteria, 'economy', 'anchors', 'pleasure'] };
  // The reference loop (the owner, 3 December: "make the rubric more comprehensive/challenging"; three reports in a
  // row at 100 are when work may spin down, no human the gate): a session of at least three expeditions, scored on the
  // first hour's eight and on what only shows over time. Its version 2 (the owner, 9 December: "How are our cold play
  // scores so decent while the experience is so poor?") keeps the fourteen and is scored by a judge, failures capping.
  static readonly loop = [...ColdPlay.versions[2]!, 'return', 'variety', 'responsiveness', 'danger', 'prose', 'memory'];
  static readonly rubrics: Readonly<Record<string, Readonly<Record<string, readonly string[]>>>> = {
    'first-hour': ColdPlay.versions,
    'reference-loop': { 1: ColdPlay.loop, 2: ColdPlay.loop, 3: ColdPlay.loop },
  };

  static date(value: string): number {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) { return NaN; }
    const time = Date.parse(`${value}T00:00:00Z`);
    return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value ? time : NaN;
  }

  static validate(round: ColdRound, file: string, root: string): void {
    const name = `${round.date}-${round.kind}.json`;
    const scores = Object.values(round.criteria ?? {});
    if (file !== name || !Number.isFinite(this.date(round.date)) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(round.kind)
      || !/^[a-f0-9]{40}$/.test(round.sha) || !round.session?.trim()
      || !round.rubric?.id?.trim() || !round.rubric?.version?.trim() || !scores.length
      || scores.some(s => !Number.isFinite(s.score) || !Number.isFinite(s.max)
        || s.max <= 0 || s.score < 0 || s.score > s.max)) {
      throw new Error(`Invalid cold-play round: ${file}`);
    }
    const criteria = this.rubrics[round.rubric.id]?.[round.rubric.version];
    if (!criteria
      || Object.keys(round.criteria).length !== criteria.length
      || criteria.some(key => !round.criteria[key] || round.criteria[key]!.max !== 4
        || !Number.isInteger(round.criteria[key]!.score))) {
      throw new Error(`Unknown rubric or invalid criteria in cold-play round: ${file}`);
    }
    const total = 100 * scores.reduce((sum, s) => sum + s.score, 0) / scores.reduce((sum, s) => sum + s.max, 0);
    if (!Number.isFinite(round.total) || Math.abs(round.total - total) > 0.01 || !round.evidence?.length
      || round.evidence.some(p => isAbsolute(p) || relative(root, resolve(root, p)).startsWith('..')
        || !existsSync(resolve(root, p)) || !statSync(resolve(root, p)).isFile())) {
      throw new Error(`Invalid total or missing evidence in cold-play round: ${file}`);
    }
  }

  static read(root: string): ColdRound[] {
    const dir = join(root, this.directory);
    if (!existsSync(dir)) { return []; }
    const sessions = new Set<string>();
    return readdirSync(dir).filter(f => f.endsWith('.json')).sort().map(file => {
      const round = JSON.parse(readFileSync(join(dir, file), 'utf8')) as ColdRound;
      this.validate(round, file, root);
      if (sessions.has(round.session)) { throw new Error(`Duplicate cold-play session: ${round.session}`); }
      sessions.add(round.session);
      return round;
    });
  }

  static ready(rounds: Judged[]): boolean { return rounds.length >= 3; }

  // A failed page run carries no score. Surface it beside the scored rounds, never as a zero or a pass.
  static failed(root: string, today: string): number {
    const dir = join(root, this.judgedIn), now = this.date(today);
    return existsSync(dir) ? readdirSync(dir).filter(session => {
      const path = join(dir, session, 'judge.md');
      return (now - this.date(session.slice(0, 10))) / this.day < 21 && existsSync(path)
        && /^# FAILED RUN\s*$/m.test(readFileSync(path, 'utf8'));
    }).length : 0;
  }

  // A register row whose source is a cold round, by its words (the exit's §11.7, MissionExit.found; a row moved to the
  // record keeps the words that say so, scripts/register-archive.ts).
  static readonly coldly = /\bcold[- ](play|round|agent|reader)|cold-\d|\bcold plays?\b/i;
  static readonly judgedIn = 'doc/architecture/mission-22/beta/cold/results';
  static readonly kinds = 'doc/architecture/mission-22/beta/cold/briefs';
  // The reference loop's version a session was judged on: as its about.txt says, or its name ("careful-reader-v3-17").
  static version(session: string, about: string): number | undefined {
    const said = /on the reference loop's version (\d+)/.exec(about)?.[1] ?? /-v(\d+)-\d+$/.exec(session)?.[1];
    return said ? Number(said) : undefined;
  }
  static total(judge: string): number | undefined {
    const said = /^TOTAL: (\d+(?:\.\d+)?) \/ 100\.?\s*$/m.exec(judge)?.[1];
    return said === undefined ? undefined : Number(said);
  }
  // Every round judged to a total (the reference loop's version 2 onward, judge.sh), and every round kept as JSON, as
  // one list, oldest first. A folder without a total (the earliest results, judged in prose) is not a round of this.
  static judged(root: string): Judged[] {
    const kept: Judged[] = this.read(root).map(r => ({ date: r.date, kind: r.kind, session: r.session,
      total: r.total, rubric: `${r.rubric.id} v${r.rubric.version}`, client: 'kept in doc/cold-play/rounds',
      sources: [`${this.directory}/${r.date}-${r.kind}.json`] }));
    const dir = join(root, this.judgedIn);
    const kinds = existsSync(join(root, this.kinds)) ? readdirSync(join(root, this.kinds))
      .map(f => f.replace(/\.md$/, '')).filter(k => k !== 'common' && k !== 'judge') : [];
    const judged = existsSync(dir) ? readdirSync(dir).sort().flatMap(session => {
      const judge = join(dir, session, 'judge.md'), about = join(dir, session, 'about.txt');
      const total = existsSync(judge) ? this.total(readFileSync(judge, 'utf8')) : undefined;
      const said = existsSync(about) ? readFileSync(about, 'utf8') : '';
      const version = this.version(session, said), date = session.slice(0, 10);
      const kind = kinds.find(k => session.slice(11).startsWith(`${k}-`) || session.slice(11) === k);
      if (total === undefined || !version || !kind || !Number.isFinite(this.date(date))) { return []; }
      return [{ date, kind, session, total, rubric: `reference-loop v${version}`,
        sources: [judge, about].map(file => relative(root, file)),
        client: /terminal runner/.test(said) ? 'the terminal runner, headless' : 'the page' }];
    }) : [];
    const sessions = new Set(kept.map(r => r.session));
    for (const r of judged) {
      if (sessions.has(r.session)) { throw new Error(`Duplicate cold-play session: ${r.session}`); }
      if (r.total > 100) { throw new Error(`Invalid total: ${r.session}`); }
    }
    return [...kept, ...judged].sort((a, b) => a.date.localeCompare(b.date) || a.session.localeCompare(b.session));
  }
  // The rounds that count tonight for the exit: those of the last three weeks judged on the rubric of the latest of
  // them (a later rubric is a harder one: version 2 was made because version 1 read 80 and 85 of a first hour the owner
  // found "not fun to play yet", 29 November and 9 December), each and every one, not a chosen three. The repository's
  // dates run ahead of the clock (a round named 19 December was kept on the 15th), so one dated ahead counts as
  // today's.
  static latest(rounds: Judged[], today: string): Judged[] {
    const now = this.date(today);
    if (!Number.isFinite(now)) { throw new Error(`Invalid date: ${today}`); }
    const recent = rounds.filter(r => (now - this.date(r.date)) / this.day < 21)
      .sort((a, b) => a.date.localeCompare(b.date) || a.session.localeCompare(b.session));
    const rubric = recent.at(-1)?.rubric;
    return recent.filter(r => r.rubric === rubric);
  }
}
