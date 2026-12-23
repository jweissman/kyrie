import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PlanningViews } from '../planning-views';
import { RegisterTickets, type Row } from '../register-tickets';
import { FeatureCoverage } from '../features/coverage';
import { Reports } from '../reports';
import { MissionExit, type Condition, type Criterion } from './exit';
import { HealthRead } from './read';
import type { Gate } from './page';

// The gates the health page reports (the owner, 6 December: readiness for a named gate, not one blended number; how
// each track stands): the language track's gates 0 to 6 and the platform's, as doc/architecture/mission-22/beta/
// gates.json declares them; the content's standing against the SRD, with no target (BRIEF.md §8: SRD completeness is
// not beta's exit condition); and M22-beta's seven exit conditions (MissionExit). Each criterion's reading is read
// where it is already kept: the register's rows, the ratchets' baselines, the handbooks' and Orsino's coverage, the
// SRD fidelity census. A gate's readiness is the share of its criteria with a target that are met.
interface Declared {
  name: string; rows?: string[]; path?: string; field?: string; most?: number; kept?: boolean; packages?: string[];
  spec?: string; test?: string;
}
export interface Declaration { id: string; name: string; criteria: Declared[] }
// An expressivity probe: the spec that plays it, the rows it waits on, and what it lacks that no row names.
export interface Probe { name: string; spec: string; test: string; waits: string[]; unnamed?: string }
export interface Declarations {
  language: Declaration[]; platform: Declaration[]; maturity: Declaration[]; extraction: Declaration[];
  expressivity: Probe[];
}
type Rows = Map<string, Row>;
interface Family { total: number; executable: number; 'play-validated': number }
interface Coverage {
  orsino: { families: Family[] }; books: Record<string, { title: string; counts: Record<string, number> }>;
}

export class MissionGates {
  static readonly file = 'doc/architecture/mission-22/beta/gates.json';
  static readonly coverage = 'doc/handbook/coverage.json';
  static readonly fidelity = 'doc/architecture/mission-21/rules/srd-fidelity.md';
  static root = RegisterTickets.root;
  // The fidelity census's spells: those with an SRD counterpart, of the catalog's, passing in structure and resolution.
  static readonly spells = new RegExp('Spells with an SRD counterpart \\((\\d+) of (\\d+) catalog spells\\): (\\d+) pass '
    + 'in structure\\s+\\([^)]*\\), (\\d+) in resolution');
  static read<T>(path: string): T { return JSON.parse(readFileSync(join(this.root, path), 'utf8')) as T; }
  static gate(named: Pick<Gate, 'id' | 'name' | 'track' | 'source'>, criteria: Criterion[]): Gate {
    const aimed = criteria.filter(c => c.met !== null), met = aimed.filter(c => c.met).length;
    return { ...named, criteria, met: aimed.length > 0 && met === aimed.length,
      readiness: aimed.length ? Math.round(100 * met / aimed.length) : null };
  }
  // A declared criterion read: rows closed, a proof that stands, a field kept, a count at most its
  // target, packages made.
  static criterion(d: Declared, rows?: Rows): Criterion {
    if (d.rows) { return this.rows(d.name, d.rows, rows); }
    if (d.spec) {
      const why = this.broken(d.spec, d.test!);
      return MissionExit.criterion(d.name, why ? `not measured: ${why}` : d.spec, 'its proof stands', why ? null : true);
    }
    if (d.packages) {
      const made = d.packages.filter(p => existsSync(join(this.root, 'packages', p, 'package.json')));
      return MissionExit.criterion(d.name, `${made.length} (${made.join(', ') || 'none'})`, String(d.packages.length),
        made.length === d.packages.length);
    }
    const value = existsSync(join(this.root, d.path!)) ? this.field(d.path!, d.field!) : undefined;
    const count = Array.isArray(value) ? value.length : typeof value === 'number' ? value : null;
    if (d.kept) {
      return MissionExit.criterion(d.name, count === null ? 'not kept' : `${count} (${d.path})`, 'kept', count !== null);
    }
    return MissionExit.criterion(d.name, count ?? 'not read', `at most ${d.most}`, count !== null && count <= d.most!);
  }
  // The ratchet ledger (ratchets.json): a field names one entry, or a prefix counting its live entries.
  static field(path: string, field: string): unknown {
    try {
      if (path !== 'ratchets.json') { return HealthRead.field(this.read(path), field); }
      const ledger = this.read<Record<string, { value: number }>>(path);
      if (ledger[field]) { return ledger[field].value; }
      return Object.entries(ledger).filter(([key, e]) => key.startsWith(`${field}.`) && e.value > 0).length;
    } catch { return undefined; }
  }
  // Why a spec is no proof of what it is named for (gone, quarantined, its test not declared as a plain one), or
  // undefined where it stands. CI runs it; this reads that there is something to run.
  static broken(spec: string, test: string): string | undefined {
    return FeatureCoverage.broken(this.root, { title: test, tags: [], line: 0, deferred: false, spec, test, within: [],
      fields: {} }, { quarantine: FeatureCoverage.quarantined(this.root), runs: new Map() });
  }
  // A row done: closed on what it asked for, never one let go (bankrupt, dropped, superseded) or a duplicate.
  static done(r: Row | undefined): boolean {
    return r?.state === 'closed' && !/^\W*(bankrupt|dropped|superseded)/i.test(r.status);
  }
  // Rows closed: none filed is said so and unmet; each row not done blocks it.
  static rows(name: string, ids: string[], rows: Rows = PlanningViews.rows()): Criterion {
    if (!ids.length) { return MissionExit.criterion(name, 'no row filed', 'a row filed and closed', false); }
    const open = ids.filter(id => !this.done(rows.get(id)));
    return MissionExit.blocked(MissionExit.criterion(name, `${ids.length - open.length} of ${ids.length} rows closed`,
      `${ids.join(', ')} closed`, open.length === 0), open);
  }
  static declared(track: string, ds: Declaration[], rows?: Rows): Gate[] {
    return ds.map(d => this.gate({ id: d.id, name: d.name, track, source: this.file },
      d.criteria.map(c => this.criterion(c, rows))));
  }
  // The content's standing against the SRD, with no target: the handbooks' entries the game plays faithfully or
  // adapted, Orsino's entries executable or better, and the fidelity census's spells passing in resolution.
  static content(): Gate {
    const c = JSON.parse(Reports.read(this.root, this.coverage, 'handbook')) as Coverage, criteria: Criterion[] = [];
    for (const book of Object.values(c.books)) {
      const n = book.counts, srd = Object.entries(n).filter(([k]) => k !== 'kyr').reduce((t, [, v]) => t + v, 0);
      const active = (n.faithful ?? 0) + (n.adapted ?? 0);
      criteria.push(MissionExit.criterion(`${book.title}: entries played faithfully or adapted`,
        `${active} of ${srd} (${Math.round(100 * active / srd)}%)`, 'none set', null));
    }
    const fs = c.orsino.families, all = fs.reduce((t, f) => t + f.total, 0);
    const run = fs.reduce((t, f) => t + f.executable + f['play-validated'], 0);
    criteria.push(MissionExit.criterion('Orsino\'s entries executable or better', `${run} of ${all} `
      + `(${Math.round(100 * run / all)}%)`, 'none set', null));
    const spells = this.spells.exec(Reports.read(this.root, this.fidelity, 'srdFidelity'));
    if (spells) {
      criteria.push(MissionExit.criterion('catalog spells passing the SRD in resolution', `${spells[4]} of `
        + `${spells[2]} (${spells[1]} with an SRD counterpart)`, 'none set', null));
    }
    return this.gate({ id: 'content', name: 'The SRD, active', track: 'content',
      source: `${this.coverage}, ${this.fidelity}` }, criteria);
  }
  static exit(c: Condition): Gate {
    return { ...this.gate({ id: `exit-${c.n}`, name: `Exit ${c.n}: ${c.name}`, track: 'mission',
      source: 'doc/architecture/mission-22/beta/BRIEF.md §11' }, c.criteria), proved: c.proved };
  }
  // Every gate, in the page's order: the mission's exit first, then the language track, the platform, the content.
  static all(today?: string): Gate[] {
    const d = this.read<Declarations>(this.file);
    return [...MissionExit.conditions(today).map(c => this.exit(c)), ...this.declared('language', d.language),
      ...this.declared('platform', d.platform), this.content()];
  }
}
