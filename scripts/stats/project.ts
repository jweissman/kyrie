import { execSync } from 'node:child_process';
import { Features } from '../features';
import { FeatureCoverage } from '../features/coverage';
import { PlanningInstruments } from '../planning-instruments';
import { PlanningViews } from '../planning-views';
import { RegisterKinds } from '../register-kinds';
import { RegisterTickets, type Row } from '../register-tickets';
import { StatsCounts } from './counts';
import { Recorded } from './recorded';

// The project as counts (the owner, 29 November: "a human window into the size of the different register buckets"):
// the register's rows by state, and its live rows by kind, priority and milestone; the slice's live P0/P1 and the
// active queue; the rows filed and closed this past week; the feature map's aspects; the specs by tier; the corpus in a
// line. Read from the record and its views, never written; each a count that a bar sizes beside the others.
export interface Count { label: string; value: number; note?: string }
export interface CountGroup { title: string; counts: Count[]; about?: string }
export class ProjectStats {
  static readonly states = ['open', 'partly', 'unverified', 'other', 'deferred', 'closed', 'duplicate', 'reference'];
  static groups(): CountGroup[] {
    const rows = RegisterTickets.every(), live = rows.filter(r => this.live(r));
    return [
      Recorded.safely('the register by state', () => this.byState(rows), this.none('The register, by state')),
      Recorded.safely('the live rows by kind', () => this.byKind(live), this.none('Live rows, by kind')),
      Recorded.safely('the live rows by priority', () => this.byPriority(live), this.none('Live rows, by priority')),
      Recorded.safely('the live rows by milestone', () => this.byMilestone(live), this.none('Live rows, by milestone')),
      Recorded.safely('the gate and the queue', () => this.gate(), this.none('The slice\'s gate and the active queue')),
      Recorded.safely('the past week', () => this.week(rows), this.none('The past week')),
      Recorded.safely('the feature map', () => this.features(), this.none('The feature map\'s aspects')),
      Recorded.safely('the two registers', () => this.registers(live), this.none('The two registers')),
      Recorded.safely('the specs', () => this.specs(), this.none('Specs, by tier')),
      Recorded.safely('the corpus', () => this.corpus(), this.none('The corpus'))];
  }
  static none(title: string): CountGroup { return { title, counts: [], about: 'not read' }; }
  static byState(rows: Row[]): CountGroup {
    return { title: `The register, ${rows.length} rows by state`, counts: this.states.map(s => ({ label: s,
      value: rows.filter(r => r.state === s).length })).filter(c => c.value || ['open', 'closed'].includes(c.label)) };
  }
  static byKind(live: Row[]): CountGroup {
    const kinds = RegisterKinds.read();
    return { title: `Live rows, ${live.length} by kind (a feature file's tag, else register-kinds.json)`, counts:
      (['defect', 'requirement', 'direction'] as const).map(k => ({ label: k,
        value: live.filter(r => (r.kind ?? RegisterKinds.kind(r.id, kinds)) === k).length })) };
  }
  static byPriority(live: Row[]): CountGroup {
    const counts = PlanningInstruments.pris.map(p => ({ label: p, value: live.filter(r => r.pri === p).length }));
    const other = live.length - counts.reduce((n, c) => n + c.value, 0);
    return { title: 'Live rows, by priority', counts: [...counts, ...other ? [{ label: 'none said', value: other }] : []] };
  }
  // Each row's milestone, the first word of its last column (M22-beta, M22-gamma, M23 …).
  static milestones(): Map<string, string> {
    const out = new Map<string, string>();
    for (const line of RegisterTickets.text().split('\n')) {
      const cells = line.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      if (cells.length < 4 || !/^[A-Z][A-Z0-9-]+[a-z]?$/.test(cells[0]!)) { continue; }
      out.set(cells[0]!, (cells.at(-1) ?? '').split(/[,;(\s]/)[0] || 'none said');
    }
    return out;
  }
  static byMilestone(live: Row[]): CountGroup {
    const when = this.milestones(), by = PlanningInstruments.count(live, r => (r.wanted ? r.when?.split(/[,;(\s]/)[0]
      : when.get(r.id)) || 'none said');
    const top = by.slice(0, 7), rest = by.slice(7).reduce((n, [, v]) => n + v, 0);
    return { title: 'Live rows, by milestone (the register\'s last column)', counts: [...top.map(([label, value]) =>
      ({ label, value })), ...rest ? [{ label: `${by.length - 7} others`, value: rest }] : []] };
  }
  static gate(): CountGroup {
    const placed = PlanningInstruments.placed(), p = PlanningViews.planning();
    const slice = placed.filter(r => r.slice), high = slice.filter(r => r.instrument === 'defects'
      && PlanningInstruments.high(r));
    return { title: 'The slice\'s gate and the active queue', counts: [
      { label: 'slice live P0/P1 defects', value: high.length, note: `of ${slice.length} live in the slice` },
      { label: 'queued blockers', value: p.active.blockers.length, note: `of at most ${p.active.limits.blockers}` },
      { label: 'queued platform rows', value: p.active.platform.length, note: `of at most ${p.active.limits.platform}` },
      { label: 'urgent', value: p.active.urgent.length }] };
  }
  // Rows filed since a week ago (ids not then in the record) and closed since (live then, not now).
  static week(rows: Row[]): CountGroup {
    const day = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
    const sha = execSync(`git rev-list -1 --before=${day}T23:59:59Z HEAD`, { cwd: Recorded.root,
      stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    if (!sha) { return { title: 'The past week', counts: [], about: 'no history a week back (a shallow clone?)' }; }
    const then = new Map(RegisterTickets.rows(RegisterTickets.text(sha)).map(r => [r.id, r]));
    const filed = rows.filter(r => !then.has(r.id));
    const closed = rows.filter(r => this.live(then.get(r.id)) && !this.live(r));
    return { title: `The past week, since ${day}`, counts: [
      { label: 'filed', value: filed.length, note: `${filed.filter(r => this.live(r)).length} still live` },
      { label: 'closed', value: closed.length, note: `and ${filed.filter(r => !this.live(r)).length} filed and closed` }] };
  }
  static live(r: Row | undefined): boolean { return !!r && RegisterTickets.live.includes(r.state); }
  // Each aspect's capabilities, from the feature files (doc/architecture/registers.md): how many, and of them those
  // with a representative; its met, wanted and failing scenarios, and its bugs.
  static features(): CountGroup {
    const by = FeatureCoverage.aspects(Features.covered()), all = by.reduce((n, a) => n + a.capabilities, 0);
    return { title: `The feature map's aspects: ${by.reduce((n, a) => n + a.represented, 0)} of ${all} capabilities `
      + 'with a representative', counts: by.map(a => ({ label: `${a.n} ${a.name}`, value: a.capabilities,
      note: FeatureCoverage.said(a) })) };
  }
  // The two registers: the buglist's live defects by priority, the feature files' wanted scenarios by kind.
  static registers(live: Row[]): CountGroup {
    const bugs = live.filter(r => !r.wanted), wanted = live.filter(r => r.wanted);
    return { title: 'The two registers (doc/architecture/registers.md)', counts: [
      { label: 'the buglist', value: bugs.length, note: PlanningInstruments.pris.map(p =>
        `${p} ${bugs.filter(r => r.pri === p).length}`).join(' · ') },
      { label: 'wanted scenarios', value: wanted.length, note: (['requirement', 'direction'] as const).map(k =>
        `${wanted.filter(r => r.kind === k).length} ${k}s`).join(' · ') }] };
  }
  // The adventures: the folders the campaigns play (as bin/kyrie stats counts them, CorpusWorks.folders).
  static folders(): number {
    const folders = new Set<string>();
    for (const f of new Bun.Glob('data/campaigns/*.campaign.json').scanSync(Recorded.root)) {
      const bundle = Recorded.json<{ modules?: { bundle?: string }[] }>(f)?.modules?.find(m => m.bundle)?.bundle;
      if (bundle) { folders.add(bundle.split('/').slice(1, 3).join('/')); }
    }
    return folders.size;
  }
  // The words bin/kyrie stats last counted, from its cache; nothing where it has not been run.
  static words(): number {
    type Kept = { counts: { prose: { words: number }; dialogue: { words: number } } };
    let n = 0;
    for (const f of new Bun.Glob('node_modules/.cache/kyrie-stats/works/*.json').scanSync(Recorded.root)) {
      const c = Recorded.json<Kept>(f)?.counts;
      n += c ? c.prose.words + c.dialogue.words : 0;
    }
    return n;
  }
  static specs(): CountGroup {
    const specs = StatsCounts.specs();
    return { title: `Specs, ${specs.length} by tier`, counts: StatsCounts.tiers.map(name => ({ label: name,
      value: specs.filter(s => StatsCounts.tier(s) === name).length })) };
  }
  // The corpus in a line: its adventures and Kyr; `bin/kyrie stats` for the rest.
  static corpus(): CountGroup {
    const files = [...new Bun.Glob('data/**/*.kyr').scanSync(Recorded.root)];
    const adventures = this.folders();
    const lines = files.reduce((n, f) => n + Recorded.text(f).split('\n').length, 0);
    const words = this.words();
    return { title: 'The corpus (bin/kyrie stats for the rest)', counts: [
      { label: 'adventures', value: adventures }, { label: '.kyr files under data/', value: files.length },
      { label: 'lines of Kyr', value: lines },
      ...words ? [{ label: 'words of prose and dialogue', value: words, note: 'bin/kyrie stats\' last count' }] : []] };
  }
}
