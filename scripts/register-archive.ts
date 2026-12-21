#!/usr/bin/env bun
// The record (the owner, 20 November: "We could also archive out old items once they're verified or have a proof
// spec"; and 28 December: "1m sloc markdown is excessive"). A row no longer live leaves the buglist
// (doc/architecture/bugs.md) for the record (doc/architecture/record.md), where it is one line: its id, its words to
// twelve, its state and date with its proof spec or where it went, its priority and its capability, sorted by id. Its
// full text stays in git's history, at the commit before it moved (the rows moved on 28 December, at
// docs-compact-2026-12-28). A closed row moves only when all of these hold: its status cites a spec that exists; the
// closure lint (scripts/closure-lint.ts) finds nothing wrong with its evidence (a path, a spec or a size); and its
// status names a second reading (verified, the tribunal's, a second reader's) or its closure is older than fourteen
// days. A row closed "for a second reading" waits for it; a row met only in part waits for its split. A duplicate, a
// row closed with no spec and a bankrupt row move once older than the fortnight. Open and deferred rows never move.
//   bun scripts/register-archive.ts                     what would move, and why
//   bun scripts/register-archive.ts --apply             moved
//   bun scripts/register-archive.ts --today 2026-11-20  the day a closure's age is counted from
import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ClosureLint } from './closure-lint';
import { DocArchive } from './doc-archive';
import { ColdPlay } from './health/cold-play';
import { HealthPace } from './health/pace';
import { HealthScoreModel } from './health/score';
import { RegisterTickets, type Row } from './register-tickets';

// A row's place in a register: the section it stands in and the table layout it is read by.
export interface Place { heading: string; header: string; rule: string }
export interface Move { id: string; line: string; why: string; row?: Row }
type Said = Pick<Row, 'id' | 'what' | 'status' | 'state' | 'pri' | 'feature' | 'how' | 'capability'>;

export class RegisterArchive {
  static readonly record = RegisterTickets.record;
  static readonly header = '| id | what | status | pri | capability |';
  static readonly rule = '|---|---|---|---|---|';
  static readonly days = 14;
  static readonly words = 12;
  private static readonly months: Record<string, number> = { Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
  private static readonly month = 'Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec';
  // A second reading the status names, in its lead (its first parenthesis): not one it still waits for.
  static secondReading(status: string): boolean {
    const lead = status.replaceAll('*', '').slice(0, 160);
    return /\bverified\b|\btribunal\b|second reader|second reading of/.test(lead) && !/for a second reading/.test(lead);
  }
  // The day a closure was made, from the first date its status gives ("fixed (5 Nov): …"), in 2026.
  static closedOn(status: string): Date | undefined {
    const m = /\b(\d{1,2}) (Sep|Oct|Nov|Dec)/.exec(status);
    return m ? new Date(Date.UTC(2026, this.months[m[2]!]!, Number(m[1]))) : undefined;
  }
  // Why a row may move, or why it may not (a reason that begins "stays").
  // Old and settled (the owner, 20 November: "archive old/solved defects"): a duplicate, and a row closed before a
  // proof spec was asked for, once older than the fortnight (an undated one is of the register's first compiling, 11
  // November or before); a recent one waits.
  static why(row: Pick<Row, 'id' | 'what' | 'status' | 'state' | 'loose'>, today: Date): string {
    if (row.state === 'duplicate' && !row.loose) {
      return this.old(row.status, today) ? RegisterArchive.duplicate : 'stays: duplicate, lately';
    }
    if (row.state !== 'closed' || row.loose) { return `stays: ${row.state}`; }
    if (ClosureLint.bankrupt(row.status)) { return RegisterArchive.bankrupt; }
    if (/^\W*\w+ in part/i.test(row.status)) { return 'stays: met in part'; }
    const specs = ClosureLint.cites(row.status).filter(c => c.spec && c.files.some(f => f.endsWith('.test.ts')));
    if (!specs.length) { return this.old(row.status, today) ? RegisterArchive.unproved : 'stays: no spec that exists'; }
    const found = ClosureLint.findings(row).filter(f => ClosureLint.evidence.includes(f.kind));
    if (found.length) { return `stays: ${found.map(f => ClosureLint.key(f)).join('; ')}`; }
    const on = this.closedOn(row.status), age = on ? (today.getTime() - on.getTime()) / 86_400_000 : 0;
    const read = this.secondReading(row.status) ? 'a second reading' : age > this.days ? `closed ${age} days ago` : '';
    return read ? `${read}; held by ${specs.map(c => c.said).join(', ')}` : 'stays: no second reading, closed lately';
  }
  // Each row's section and table layout, by walking a register as its readers do.
  static places(text: string): Map<string, Place & { line: string }> {
    const out = new Map<string, Place & { line: string }>(), lines = text.split('\n');
    let heading = '', header = '', rule = '';
    lines.forEach((line, i) => {
      if (line.startsWith('## ')) { heading = line; return; }
      if (/^\| ?(id|review) ?\|/i.test(line)) { [header, rule] = [line, lines[i + 1] ?? '']; return; }
      const id = /^\| ([A-Z][A-Z0-9-]+[a-z]?) \|/.exec(line)?.[1];
      if (id && !out.has(id)) { out.set(id, { heading, header, rule, line }); }
    });
    return out;
  }
  // The kinds of row that move apart from those proved, each said as its reason.
  static readonly duplicate = 'a duplicate, older than the fortnight';
  static readonly unproved = 'closed before a proof spec was asked for, older than the fortnight';
  // The bankrupt batch of 29 November (doc/architecture/registers.md): closed with its reason.
  static readonly bankrupt = 'bankrupt: a requirement or direction no capability holds and no one champions';
  private static old(status: string, today: Date): boolean {
    const on = this.closedOn(status);
    return !on || (today.getTime() - on.getTime()) / 86_400_000 > this.days;
  }
  // A cell's words, plain: no bold, no bar, one line.
  static plain(text: string): string {
    return text.replaceAll('**', '').replaceAll('\\|', '/').replaceAll('|', '/').replace(/\s+/g, ' ').trim();
  }
  // A row's words to twelve, longer only where its feature is placed by its words (RegisterTickets.place) and twelve
  // would place it elsewhere; a row whose source was a cold round says so (ColdPlay.coldly, the exit's §11.7). An
  // archived document's note is one word with its path.
  static title(row: Pick<Row, 'id' | 'what' | 'feature' | 'how'>, map = RegisterTickets.map()): string {
    const words = this.noted(this.plain(row.what)).replace(/ \(archived: (docs-[\w-]+\))/g, '\u00a0(archived:\u00a0$1')
      .split(' '), cold = ColdPlay.coldly.test(row.what);
    for (let n = this.words; n < words.length; n++) {
      const said = this.titled(words, n, cold), placed = RegisterTickets.place(row.id, said, map);
      const same = placed.feature === row.feature && placed.how === row.how;
      if (same && ColdPlay.coldly.test(said) === cold) { return said; }
    }
    return words.join(' ').replaceAll('\u00a0', ' ');
  }
  static titled(words: string[], n: number, cold: boolean): string {
    const said = `${words.slice(0, n).join(' ')}…`.replaceAll('\u00a0', ' ');
    return cold && !ColdPlay.coldly.test(said) ? `${said} (cold play)` : said;
  }
  // What the readers take from a status today: its state, whether bankrupt, its closing day (the pace) and its first
  // date (a row's filing where git does not say it).
  static said(status: string, today = new Date().toISOString().slice(0, 10)): string {
    return JSON.stringify([RegisterTickets.state(status), ClosureLint.bankrupt(status),
      HealthPace.closedOn(status, today), HealthScoreModel.statusDate(status, today)]);
  }
  // A status's lead: its state's words and their parenthesis, to its first comma where it is long ("closed (29
  // Nov)"), or its words to the first colon or stop.
  static lead(status: string): string {
    const s = this.plain(status), paren = /^([^(:;]{0,60}?)\s*\(([^)]*)/.exec(s);
    const inside = paren && (paren[2]!.length <= 24 ? paren[2]! : paren[2]!.split(/[,;:]/)[0]!).trim();
    const lead = paren ? `${paren[1]} (${inside})` : s.split(/[:;]|[.,] /)[0]!.split(' ').slice(0, 8).join(' ');
    return this.trimmed(lead);
  }
  static trimmed(lead: string): string { return lead.replace(/[\s:;,.·]+$/, ''); }
  // The dates a status says, in its order: the forms its first date is read in (HealthScoreModel.statusDate).
  static readonly dates = new RegExp(['\\b\\d{4}-\\d{2}-\\d{2}\\b', `\\b\\d{1,2}\\s+(?:${this.month})[a-z]*\\.?(?:\\s+\\d{4})?\\b`,
    `\\b(?:${this.month})[a-z]*\\.?\\s+\\d{1,2}(?:,?\\s+\\d{4})?\\b`].join('|'), 'gi');
  // The proof a closed row names: its first spec that exists, else the first path that does (where it went).
  static proof(row: Pick<Row, 'status' | 'state'>): string {
    if (row.state !== 'closed' || ClosureLint.bankrupt(row.status)) { return ''; }
    const cites = ClosureLint.cites(row.status);
    const spec = cites.find(c => c.spec && c.files.length === 1 && c.files[0]!.endsWith('.test.ts'));
    return spec ? spec.files[0]!.replace(/\.test\.ts$/, '') : cites.find(c => c.meant && c.files.some(f => this.there(f)))
      ?.files.find(f => this.there(f)) ?? '';
  }
  static there(path: string): boolean { return existsSync(join(RegisterTickets.root, path)); }
  // A document a status names that is kept at a tag, cited as archived (scripts/doc-archive.ts): its note, where the
  // lead cut it off.
  static readonly docPath = /(?<![\w/.-])((?:packages\/[\w-]+\/)?doc\/[\w./-]*[\w/])(?! \(archived:)/g;
  static noted(status: string): string {
    return status.replace(this.docPath, (path: string) => {
      const tag = this.there(path) ? undefined : DocArchive.tags.find(t => DocArchive.has(path, t));
      return tag ? `${path} ${DocArchive.note(tag)}` : path;
    });
  }
  static proved(lead: string, proof: string): string {
    return proof && !lead.includes(proof) ? `${lead}: ${proof}` : lead;
  }
  // The status compacted: its lead and proof; where the readers would take otherwise, the lead with the date they
  // read, else lengthened word by word.
  static compact(row: Pick<Row, 'status' | 'state'>): string {
    if (row.state === 'reference') { return 'reference'; }
    const s = this.plain(row.status), proof = this.proof(row), want = this.said(row.status), words = s.split(' ');
    const lead = this.lead(s), dated = [...s.matchAll(this.dates)].map(m => `${lead} · ${m[0]}`);
    const leads = [lead, ...dated, ...words.map((_, i) => this.trimmed(words.slice(0, i + 1).join(' ')))];
    const found = leads.find(l => this.said(this.noted(this.proved(l, proof))) === want) ?? s;
    return this.noted(this.proved(found, proof));
  }
  // A row as one line of the record.
  static line(row: Said, status = this.compact(row)): string {
    return `| ${[row.id, this.title(row), this.plain(status), row.pri, row.capability ?? ''].join(' | ')} |`;
  }
  static id(line: string): string { return line.split('|')[1]!.trim(); }
  // A register without the rows moved.
  static lift(text: string, moves: Pick<Move, 'line'>[]): string {
    const gone = new Set(moves.map(m => m.line));
    return text.split('\n').filter(l => !gone.has(l)).join('\n');
  }
  // The record with the lines added (an id already there kept as it is), sorted by id, after its header.
  static place(record: string, lines: string[]): string {
    const all = record.split('\n'), at = all.indexOf(this.header), from = at < 0 ? all.length : at;
    const intro = all.slice(0, from).join('\n').trimEnd();
    const rows = new Map(all.slice(from).filter(l => /^\| [A-Z]/.test(l)).map(l => [this.id(l), l]));
    for (const l of lines) { if (!rows.has(this.id(l))) { rows.set(this.id(l), l); } }
    const sorted = [...rows.values()].sort((a, b) => this.id(a).localeCompare(this.id(b), 'en', { numeric: true }));
    return `${intro}\n\n${[this.header, this.rule, ...sorted].join('\n')}\n`;
  }
  static moves(text: string, today: Date): { moves: Move[]; kept: number } {
    const places = this.places(text), moves: Move[] = [], rows = RegisterTickets.rows(text);
    for (const row of rows) {
      const why = this.why(row, today), place = places.get(row.id);
      if (!why.startsWith('stays') && place) { moves.push({ id: row.id, line: place.line, why, row }); }
    }
    return { moves, kept: rows.length - moves.length };
  }
  // The buglist's rows that qualify, each moved to the record as its line.
  static main(argv: string[]): number {
    const at = argv.indexOf('--today'), today = at < 0 ? new Date() : new Date(`${argv[at + 1]}T00:00:00Z`);
    const bugs = RegisterTickets.read(RegisterTickets.bugs), { moves, kept } = this.moves(bugs, today);
    for (const m of moves) { console.log(`${m.id.padEnd(8)}${m.why}`); }
    console.log(`${RegisterTickets.bugs}: ${moves.length} rows would move; ${kept} stay`);
    if (argv.includes('--apply') && moves.length) {
      const record = this.place(RegisterTickets.read(this.record), moves.map(m => this.line(m.row!)));
      writeFileSync(join(RegisterTickets.root, this.record), record);
      writeFileSync(join(RegisterTickets.root, RegisterTickets.bugs), this.lift(bugs, moves));
      console.log(`moved ${moves.length} to ${this.record}`);
    }
    return 0;
  }
}

if (import.meta.main) { process.exit(RegisterArchive.main(process.argv.slice(2))); }
