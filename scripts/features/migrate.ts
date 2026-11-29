import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { FeatureMap } from '../feature-map';
import { HealthScoreModel } from '../health/score';
import { PlanningViews } from '../planning-views';
import { RegisterArchive } from '../register-archive';
import { RegisterKinds } from '../register-kinds';
import { RegisterTickets, type Row } from '../register-tickets';
import { BugList } from './buglist';
import { FeatureFiles } from './file';
import { MigrationManifest } from './manifest';
import { MigrationReconcile } from './reconcile';
import { FeatureSeed } from './seed';
import { RegisterText, type Block, type Cells } from './text';

// The register moved into the two registers (doc/architecture/registers.md), re-runnable: every live row still in
// the record (open-register.md) goes to the buglist (a defect), its capability's feature file (a requirement or a
// direction someone champions or a capability holds, as a wanted scenario) or the archive's bankrupt batch (one no
// capability holds and no one champions), and every capability has a feature file, seeded from its pins. It only adds
// what is not there (a row by its id, a scenario by its id or its title) and removes the lines it moved, so a re-run
// over the register as it stands moves only the rows filed since. Each id moved is kept in the manifest.
export type To = 'bugs' | 'feature' | 'bankrupt';
export interface Moved { id: string; to: To; row: Row; cells: Cells; line: string; cap: string; aspect: string;
  why: string }
type Cap = ReturnType<typeof FeatureMap.capabilities>[number];

export class FeatureMigration {
  static readonly cutoff = '2026-11-22';
  static readonly manifest = 'doc/architecture/registers-migration.json';
  static readonly bankrupt = RegisterArchive.apart(RegisterArchive.bankrupt)!;
  static readonly header = '| id | what | sources | status | pri | when |';
  static root = RegisterTickets.root;
  // The record's live rows, each with where it goes and why.
  static plan(today = new Date().toISOString().slice(0, 10)): Moved[] {
    const text = this.read(RegisterTickets.files[0]!), places = RegisterArchive.places(text);
    const caps = FeatureMap.capabilities(), kinds = RegisterKinds.read(), champions = this.champions();
    const aspectOf = new Map(FeatureMap.tree().flatMap(a => a.sections.flatMap(s => s.capabilities
      .map(c => [c.id, a.n]))));
    return RegisterTickets.rows(text).filter(r => RegisterTickets.live.includes(r.state)).map(r => {
      const place = places.get(r.id)!, cells = RegisterText.cells(place.header, place.line);
      const cap = FeatureMap.placed(r, caps), kind = RegisterKinds.kind(r.id, kinds);
      const base = { id: r.id, row: { ...r, kind }, cells, line: place.line, cap: cap?.id ?? '',
        aspect: aspectOf.get(cap?.id ?? '') ?? '' };
      if (kind === 'defect') { return { ...base, to: 'bugs' as To, why: 'a defect' }; }
      const champion = this.champion(r, cap, champions, today);
      return champion ? { ...base, to: 'feature' as To, why: champion }
        : { ...base, to: 'bankrupt' as To, why: this.reason(r, today) };
    });
  }
  // What champions a row: the views, the rows it blocks, the bets on it.
  static champions(): Map<string, string> {
    const p = PlanningViews.planning(), out = new Map<string, string>();
    for (const id of p.slice.members) { out.set(id, 'in the slice'); }
    for (const q of [...p.active.blockers, ...p.active.platform]) { out.set(q.id, 'in the active queue'); }
    for (const [blocked, by] of Object.entries(RegisterKinds.read().blockedBy)) { out.set(by, `it blocks ${blocked}`); }
    const bets = JSON.parse(this.read('doc/architecture/hypotheses.json') || '{"bets":[]}') as
      { bets: { id: string; work: { rows: string[] } }[] };
    for (const b of bets.bets) { for (const id of b.work.rows) { out.set(id, `bet ${b.id} works on it`); } }
    return out;
  }
  // Why a requirement or a direction is kept (championed, or held by a capability), or nothing: it is bankrupt.
  static champion(r: Row, cap: Cap | undefined, champions: Map<string, string>, today: string): string {
    if (!cap) { return ''; }
    if (champions.has(r.id)) { return champions.get(r.id)!; }
    if (r.pri === 'P0' || r.pri === 'P1') { return `a ${r.pri}`; }
    if (/direction-\d{4}-\d{2}-\d{2}/.test(`${r.what} ${r.status}`)) { return 'a standing direction of the owner\'s'; }
    if ((cap.rows ?? []).includes(r.id)) { return `the capability ${cap.id} names it`; }
    const text = r.what.toLowerCase(), word = (cap.words ?? []).find(w => FeatureMap.says(text, w));
    if (word) { return `it says "${word}", a word of ${cap.id}`; }
    const filed = HealthScoreModel.statusDate(r.status, today);
    return filed && filed >= this.cutoff ? `filed ${filed}, since ${this.cutoff}` : '';
  }
  static reason(r: Row, today: string): string {
    const filed = HealthScoreModel.statusDate(r.status, today);
    return `${r.pri || 'no priority'}, ${filed ? `filed ${filed}` : 'undated'}, before ${this.cutoff}; it fits `
      + `${r.feature} only by its default capability, and nothing champions it`;
  }
  static read(file: string): string {
    const path = join(this.root, file);
    return existsSync(path) ? readFileSync(path, 'utf8') : '';
  }
  static write(file: string, text: string): void {
    mkdirSync(dirname(join(this.root, file)), { recursive: true });
    writeFileSync(join(this.root, file), text);
  }
  // Everything applied: the feature files, the buglist, the bankrupt batch, the record lifted, the manifest.
  static apply(moves: Moved[], today: string): { files: number; scenarios: number } {
    MigrationReconcile.drop(this.root, MigrationReconcile.twice(this.root));
    const written = this.features(moves.filter(m => m.to === 'feature'));
    const bugs = moves.filter(m => m.to === 'bugs');
    if (bugs.length) { this.write(RegisterTickets.bugs, BugList.add(this.read(RegisterTickets.bugs), bugs)); }
    const out = moves.filter(m => m.to === 'bankrupt');
    const register = this.read(RegisterTickets.files[0]!), archive = this.read(RegisterTickets.files[1]!);
    if (out.length) {
      this.write(RegisterTickets.files[1]!, RegisterArchive.place(archive, out.map(m => ({ id: m.id, why: m.why,
        heading: this.bankrupt, header: this.header, rule: '|---|---|---|---|---|---|', line: this.closed(m, today) })),
      register));
    }
    if (moves.length) {
      this.write(RegisterTickets.files[0]!, RegisterArchive.lift(register, moves.map(m => ({ id: m.id, line: m.line,
        why: m.why, heading: '', header: '', rule: '' }))));
    }
    const base = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: this.root, encoding: 'utf8' }).trim();
    this.write(this.manifest, MigrationManifest.add(this.read(this.manifest), moves, today, base));
    return written;
  }
  static closed(m: Moved, today: string): string {
    const day = new Date(`${today}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
    const status = `bankrupt (${day}): ${m.why}. Was: ${m.cells.status}`;
    return `| ${[m.id, m.cells.what, m.cells.sources, status, m.cells.pri, m.cells.when].join(' | ')} |`;
  }
  // Every capability's file, made where there is none and seeded from its pins; the pins' scenarios it lacks, and the
  // wanted scenarios moved to it, added at its end.
  static features(moves: Moved[]): { files: number; scenarios: number } {
    const have = new Set(FeatureFiles.all(this.root).flatMap(f => f.scenarios.flatMap(s => s.id ? [s.id] : [])));
    let files = 0, scenarios = 0;
    for (const a of FeatureMap.tree()) {
      for (const s of a.sections) {
        for (const c of s.capabilities) {
          const path = FeatureFiles.path(a.n, c.id), text = this.read(path);
          const parsed = text ? FeatureFiles.parse(text, path) : undefined, titles = new Set(parsed?.scenarios
            .map(x => x.title) ?? []);
          const seeded = FeatureSeed.blocks(this.root, c.pins ?? []).filter(b => !titles.has(b.title));
          const wanted = moves.filter(m => m.cap === c.id && !have.has(m.id))
            .sort((x, y) => x.row.pri.localeCompare(y.row.pri) || x.id.localeCompare(y.id)).map(m => this.wanted(m));
          if (text && !seeded.length && !wanted.length) { continue; }
          const head = text ? text.trimEnd().split('\n') : RegisterText.head(`${a.n}. ${a.name}`, s.name, c.title, c.about).slice(0, -1);
          const blocks = [...seeded, ...wanted].flatMap(b => ['', ...RegisterText.block(b)]);
          this.write(path, `${[...head, ...blocks].join('\n')}\n`);
          files += text ? 0 : 1;
          scenarios += blocks.filter(l => l.startsWith('  Scenario:')).length;
        }
      }
    }
    return { files, scenarios };
  }
  // A row as a wanted scenario: its tags (id, priority, kind, deferred), what we add, its status split at its lead
  // (the state and its date) from what it says beside, which is how, and its sources and milestone.
  static wanted(m: Moved): Block {
    const lead = /^(\**[a-z][^:]{0,80}?\**):\s*\**\s*(.*)$/i.exec(m.cells.status);
    const [status, how] = lead ? [lead[1]!.replace(/\*/g, ''), lead[2]!] : [m.cells.status, ''];
    return { title: RegisterText.title(m.cells.what),
      tags: [`@${m.id}`, ...m.row.pri ? [`@${m.row.pri}`] : [], `@${m.row.kind}`, ...m.row.state === 'deferred'
        ? ['@deferred'] : []],
      fields: [['Wanted', m.cells.what], ['Status', status], ['How', how], ['Sources', m.cells.sources],
        ['When', m.cells.when]] };
  }
}
