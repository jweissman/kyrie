#!/usr/bin/env bun
import { join } from 'node:path';
import { EngineWordReads } from '../engine-word-reads';
import { FeatureCoverage } from '../features/coverage';
import { PlanningViews } from '../planning-views';
import { PlayerContract } from '../player-contract';
import type { Row } from '../register-tickets';
import { MissionGates, type Declarations, type Probe } from './gates';
import { HealthPage, type Gate, type Track } from './page';

// The language, expressivity and maturity tracks (OR-10484; DR-356), read each night into the health page: three
// short parts, each figure with its source, and what moved since the page's last reading. Nothing is kept or judged
// here. The gates, the properties, the extraction gate's conditions and the probes are declared in gates.json, each by
// the rows it waits on or the spec that proves it; the rows are the registers'; the word reads and the player's
// imports are their own censuses'. What nothing measures is said "not measured". A report, never a gate.
//   bun scripts/health/tracks.ts     the reading now, against the page's last
export interface TracksRead {
  rows: Map<string, Row>;
  // Each capability's aspect (V the language, VI the platform).
  aspects: Map<string, string>;
  language: Gate[]; properties: Gate[]; extraction: Gate; probes: Probe[];
  // The probes whose spec is no proof, by name, each with why.
  broken: Map<string, string>;
  words: { semantic: number; folders: readonly string[] };
  player: { importing: number; files: number };
}
interface Ripeness { p: Probe; state: string; why: string; open: string[] }
type Part = Pick<Track, 'id' | 'name' | 'lines' | 'marks'>;

export class Tracks {
  // What the word reads' census is to cover before "near zero" is said (DR-359, 4).
  static readonly runtime = ['src/campaign', 'src/rules'];
  static readonly registers = 'the registers';
  static gather(): TracksRead {
    const d = MissionGates.read<Declarations>(MissionGates.file), rows = PlanningViews.rows();
    const files = PlayerContract.files().length, importing = Object.keys(PlayerContract.census()).length;
    return { rows, aspects: new Map(FeatureCoverage.map(MissionGates.root).map(c => [c.id, c.aspect])),
      language: MissionGates.declared('language', d.language, rows),
      properties: MissionGates.declared('maturity', d.maturity, rows),
      extraction: MissionGates.declared('maturity', d.extraction, rows)[0]!, probes: d.expressivity,
      broken: new Map(d.expressivity.map(p => [p.name, MissionGates.broken(p.spec, p.test) ?? ''] as const)
        .filter(([, why]) => why)),
      words: { semantic: EngineWordReads.count(MissionGates.root).semantic, folders: EngineWordReads.folders },
      player: { importing, files } };
  }
  static all(at: string, was: Track[] = [], read: TracksRead = this.gather()): Track[] {
    return [this.language(read), this.expressivity(read), this.maturity(read)].map(p => ({ ...p, at,
      moved: this.moved(p.marks, was.find(t => t.id === p.id)) }));
  }
  static language(read: TracksRead): Part {
    const gates = read.language, open = this.open(read, 'V');
    return { id: 'language', name: 'Language', lines: [
      `${gates.filter(g => g.met).length} of ${gates.length} gates met${this.unmet(gates)} (gates.json, ${this.registers}).`,
      `Open rows: ${this.counted(open)} in the language aspect (${this.registers}).`],
    marks: { ...Object.fromEntries(gates.map(g => [this.short(g.name), this.stands(g)])), 'open rows': open.length } };
  }
  static expressivity(read: TracksRead): Part {
    const probes = read.probes.map(p => ({ p, ...this.ripeness(p, read) }));
    const ripe = probes.filter(x => x.state === 'ripe').map(x => x.p.name);
    const waits = [...new Set(probes.flatMap(x => x.open))].map(id => read.rows.get(id)).filter((r): r is Row => !!r);
    return { id: 'expressivity', name: 'Expressivity', lines: [
      `${ripe.length} of ${probes.length} probes ripe${ripe.length ? `: ${ripe.join('; ')}` : ''} `
        + `(gates.json, ${this.registers}).`,
      ...this.listed(probes, 'one row open', 'One row from ripe'),
      ...this.listed(probes, 'more rows open', 'More than one row from it'),
      ...this.listed(probes, 'lacks what no row names', 'Lacking what no row names'),
      ...this.listed(probes, 'not measured', 'Not measured'),
      `Open rows: ${this.counted(waits)} that they wait on (${this.registers}).`],
    marks: { ...Object.fromEntries(probes.map(x => [x.p.name, x.state])), 'open rows': waits.length } };
  }
  static listed(probes: Ripeness[], state: string, says: string): string[] {
    const of = probes.filter(x => x.state === state).map(x => `${x.p.name} (${x.why})`);
    return of.length ? [`${says}, ${of.length}: ${of.join('; ')} (gates.json, ${this.registers}).`] : [];
  }
  // A probe's ripeness, by its rows: ripe when each is done and nothing it lacks is unnamed.
  static ripeness(p: Probe, read: TracksRead): Omit<Ripeness, 'p'> {
    const open = p.waits.filter(id => !MissionGates.done(read.rows.get(id))), broken = read.broken.get(p.name);
    if (broken) { return { state: 'not measured', why: broken, open }; }
    if (p.unnamed || !p.waits.length) {
      return { state: 'lacks what no row names', why: [p.unnamed ?? 'nothing said', ...open].join('; '), open };
    }
    return { state: !open.length ? 'ripe' : open.length === 1 ? 'one row open' : 'more rows open', why: open.join(', '),
      open };
  }
  static maturity(read: TracksRead): Part {
    const { properties, extraction, words, player } = read, open = this.open(read, 'VI');
    const conditions = extraction.criteria.map(c => MissionGates.gate({ id: '', name: c.name, track: '', source: '' }, [c]));
    const unread = this.runtime.filter(f => !words.folders.includes(f));
    return { id: 'maturity', name: 'Maturity', lines: [
      `${properties.filter(g => this.stands(g) === 'met').length} of ${properties.length} properties hold`
        + `${this.unmet(properties)} (gates.json, ${this.registers}).`,
      `The extraction gate: ${conditions.filter(g => this.stands(g) === 'met').length} of ${conditions.length} `
        + `conditions met${this.unmet(conditions)} (gates.json, ${this.registers}).`,
      `Words read for meaning: ${words.semantic}, in ${words.folders.join(', ')}`
        + `${unread.length ? `; ${unread.join(' and ')} not measured` : ''} (scripts/engine-word-reads.ts).`,
      `The player's imports of the runtime: ${player.importing} of ${player.files} files import src/campaign `
        + '(scripts/player-contract.ts).',
      `Open rows: ${this.counted(open)} in the platform aspect (${this.registers}).`],
    marks: { ...Object.fromEntries([...properties, ...conditions].map(g => [this.short(g.name), this.stands(g)])),
      'words read for meaning': words.semantic, 'folders read for them': words.folders.length,
      'player files that import the campaign': player.importing, 'open rows': open.length } };
  }
  // Met, not met, or not measured: a criterion nothing could read leaves the whole unmeasured, never met by the rest.
  static stands(g: Gate): string {
    return !g.criteria.length || g.criteria.some(c => c.met === null) ? 'not measured' : g.met ? 'met' : 'not met';
  }
  static unmet(gates: Gate[]): string {
    const not = gates.filter(g => this.stands(g) === 'not met'), none = gates.filter(g => this.stands(g) === 'not measured');
    return (not.length ? `; not yet: ${not.map(g => `${g.name} (waits on ${this.waits(g)})`).join('; ')}` : '')
      + (none.length ? `; not measured: ${none.map(g => `${g.name} (${g.criteria.filter(c => c.met === null)
        .map(c => c.reading.replace(/^not measured: /, '')).join(', ') || 'nothing reads it'})`).join('; ')}` : '');
  }
  // The rows a gate waits on, or the readings that fall short where no row is named.
  static waits(g: Gate): string {
    return HealthPage.blockers(g).join(', ') || g.criteria.filter(c => !c.met).map(c => c.reading).join(', ');
  }
  // "Gate 2: references bound …" as its number, for what moved.
  static short(name: string): string { return /^(?:Gate|Property) \d+/.exec(name)?.[0].toLowerCase() ?? name; }
  static open(read: TracksRead, aspect: string): Row[] {
    return [...read.rows.values()].filter(r => PlanningViews.live(r) && read.aspects.get(r.capability ?? '') === aspect);
  }
  static counted(rows: Row[]): string {
    return `${rows.length} (${rows.filter(r => PlanningViews.gate.includes(r.pri)).length} at P0 or P1)`;
  }
  // What moved since the page's last reading, mark by mark.
  static moved(now: Track['marks'], was: Track | undefined): string {
    if (!was) { return 'Moved: no earlier reading to tell it from.'; }
    const names = [...new Set([...Object.keys(was.marks), ...Object.keys(now)])];
    const out = names.filter(n => was.marks[n] !== now[n])
      .map(n => `${n}, ${was.marks[n] ?? 'unread'} to ${now[n] ?? 'no longer read'}`);
    return `Since ${HealthPage.when(was.at)}: ${out.length ? out.join('; ') : 'nothing moved'}.`;
  }
  static main(): void {
    const at = new Date(), tracks = this.all(at.toISOString(), HealthPage.read(join(import.meta.dir, '../..'))?.tracks);
    console.log(tracks.flatMap(t => [t.name, ...HealthPage.track(t, at).map(l => `  ${l}`), '']).join('\n').trimEnd());
  }
}

if (import.meta.main) { Tracks.main(); }
