#!/usr/bin/env bun
// The corpus's ledger, a row a scenario (OR-9585; gamma-prep.md's step 2, OR-9509): each adventure, going-on and
// opening under data/, with its words (the one count, scripts/corpus-words.ts), how a life reaches it, its open rows,
// its friction and its last cold play where one is recorded. It says where pruning pays (OR-9211): which stories are
// bloated, and which are reached and still dull. Generated, never hand-kept:
//   bun scripts/corpus-ledger.ts [--write] [--readings <the world gate's readings, JSON>]
// Reached is read two ways. The first town's leads (the adventure census's: RegionGates.led on each census seed, a
// world drawn, no life begun) give each province its place in the order a led life is given them; the world gate's
// five-expedition lives follow the first three (QuantityProvinces.leads). Entered is the gate's own reading, by name,
// where a reading is at hand (its kept reading, node_modules/.cache/kyrie-quantity/last.json, or the nightly's
// quantity-readings.json named by --readings); otherwise said unread.
// Open rows are the live rows of the two registers and the record (RegisterTickets.every) whose words name it: its
// folder, its title or its province's name. Friction is doc/adventures/<its doc folder>/friction.md, the doc folder the
// one whose README or friction links to its data folder, or named as it is. A cold play is a record under a cold-play
// folder of doc/ (a path with `cold` in it) that names it; the last is the latest, dated by its path or its last
// commit.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Glob } from 'bun';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { Countries } from '../src/world/countries';
import { RegionGates } from '../src/world/region-gates';
import { WorldDrawings } from '../src/world/world-drawings';
import { AdventureCensus } from './adventure-census';
import { CorpusWords } from './corpus-words';
import { RegisterTickets } from './register-tickets';

export interface Scenario {
  id: string; area: string; title: string; province?: { id: string; name: string };
  words: number; leads: Record<string, number | null>; entered: string[] | null;
  rows: string[]; friction: { doc: string; sections: number } | null; cold: { date: string; path: string } | null;
}
export class CorpusLedger {
  static readonly root = join(import.meta.dir, '..');
  static readonly out = 'doc/architecture/mission-22/beta/corpus-ledger.md';
  static readonly areas = ['adventures', 'goings-on', 'openings'];
  static readonly kept = 'node_modules/.cache/kyrie-quantity/last.json';
  static async scenarios(readings?: string): Promise<Scenario[]> {
    const counted = await CorpusWords.count(this.root), leads = await this.leads(), entered = this.entered(readings);
    const live = RegisterTickets.every().filter(r => RegisterTickets.live.includes(r.state));
    const docs = this.docs(), colds = this.colds();
    return this.folders().map(({ area, id }) => {
      const title = this.title(area, id), province = this.province(id), names = this.names(area, id, title, province);
      return { id, area, title, ...province ? { province } : {}, words: counted.areas[`${area}/${id}`] ?? 0,
        leads: Object.fromEntries(Object.entries(leads).map(([seed, order]) => [seed,
          province ? order.includes(province.id) ? order.indexOf(province.id) + 1 : null : null])),
        entered: entered && province ? Object.entries(entered).filter(([, ids]) => ids.includes(province.id))
          .map(([seed]) => seed) : null,
        rows: live.filter(r => names.some(n => n.test(r.what))).map(r => r.id),
        friction: this.friction(docs.get(id)), cold: this.cold(colds, names) };
    }).sort((a, b) => b.words - a.words);
  }
  static folders(): { area: string; id: string }[] {
    return this.areas.flatMap(area => readdirSync(join(this.root, 'data', area)).sort()
      .filter(id => statSync(join(this.root, 'data', area, id)).isDirectory()).map(id => ({ area, id })));
  }
  // Its title: the first Module header's of its Kyr, or its scripts' front matter.
  static title(area: string, id: string): string {
    for (const f of [...new Glob('**/*.{kyr,scene}').scanSync(join(this.root, 'data', area, id))].sort()) {
      const text = readFileSync(join(this.root, 'data', area, id, f), 'utf8');
      const said = /^Module\s+[\w.]+\s+"([^"]+)"/m.exec(text)?.[1] ?? /^title:\s*(.+)$/m.exec(text)?.[1];
      if (said) { return said.trim(); }
    }
    return id;
  }
  static province(id: string): { id: string; name: string } | undefined {
    const c = Countries.provinces.find(p => p.bundle?.split('/')[0] === id);
    return c ? { id: c.id, name: c.name ?? c.id } : undefined;
  }
  // What names it in a row or a record: its folder, its title, its province's name (proper names, as written).
  static names(area: string, id: string, title: string, province?: { name: string }): RegExp[] {
    const esc = this.escaped.bind(this);
    return [new RegExp(`${esc(area)}/${esc(id)}\\b`), ...id.includes('-') ? [new RegExp(`\\b${esc(id)}\\b`)] : [],
      ...title !== id && /\s/.test(title) ? [new RegExp(esc(title))] : [],
      ...province && /^[A-Z]/.test(province.name) ? [new RegExp(`\\b${esc(province.name)}\\b`)] : []];
  }
  static escaped(text: string): string { return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  // The first town's leads on each census seed, in the order a life is given them.
  static async leads(): Promise<Record<string, string[]>> {
    const out: Record<string, string[]> = {};
    for (const seed of AdventureCensus.seeds) {
      const { region } = await WorldDrawings.of(seed, NodeBundleSource.shared);
      out[seed] = RegionGates.led(region, region.settlements[0]!).map(p => p.country);
    }
    return out;
  }
  // The provinces the gate's lives entered, by seed, from its entered row's note (`s0 3 [lull eelbell tessary]`).
  static entered(readings?: string): Record<string, string[]> | null {
    const path = resolve(this.root, readings ?? this.kept);
    if (!existsSync(path)) { return null; }
    const rows = (JSON.parse(readFileSync(path, 'utf8')) as { rows?: { id: string; note?: string }[] }).rows ?? [];
    const note = rows.find(r => r.id === 'entered')?.note;
    if (!note?.includes('[')) { return null; }
    return Object.fromEntries([...note.matchAll(/(\w+) \d+ \[([^\]]*)\]/g)].map(m => [m[1]!, m[2]!.split(' ')]));
  }
  // Each data folder's doc folder: the doc folder whose README or friction links to it, or one named as it is.
  static docs(): Map<string, string> {
    const out = new Map<string, string>(), dir = join(this.root, 'doc/adventures');
    for (const d of readdirSync(dir).filter(n => statSync(join(dir, n)).isDirectory()).sort()) {
      const text = ['README.md', 'friction.md'].map(f => join(dir, d, f)).filter(existsSync)
        .map(f => readFileSync(f, 'utf8')).join('\n');
      const linked = [...text.matchAll(/data\/(?:adventures|goings-on|openings)\/([\w-]+)/g)].map(m => m[1]!);
      const most = [...new Set(linked)].sort((a, b) => linked.filter(x => x === b).length
        - linked.filter(x => x === a).length)[0];
      const id = this.areas.some(a => existsSync(join(this.root, 'data', a, d))) ? d : most;
      if (id && !out.has(id)) { out.set(id, d); }
    }
    return out;
  }
  static friction(doc?: string): Scenario['friction'] {
    const path = doc ? join(this.root, 'doc/adventures', doc, 'friction.md') : '';
    if (!doc || !existsSync(path)) { return null; }
    return { doc, sections: readFileSync(path, 'utf8').split('\n').filter(l => /^#{2,3} /.test(l)).length };
  }
  // The cold-play records: text files under a path with `cold` in it, each dated by its path, or else by the last
  // commit that touched it.
  static colds(): { path: string; date: string; text: string }[] {
    return [...new Glob('doc/**/*.{md,txt}').scanSync(this.root)].filter(p => /cold/i.test(p)).sort()
      .map(path => ({ path, date: /(\d{4}-\d{2}-\d{2})/.exec(path)?.[1] ?? '',
        text: readFileSync(join(this.root, path), 'utf8') }));
  }
  static cold(colds: { path: string; date: string; text: string }[], names: RegExp[]): Scenario['cold'] {
    const named = colds.filter(c => names.some(n => n.test(c.text)))
      .map(c => ({ ...c, date: c.date || this.dated(c.path) })).sort((a, b) => a.date.localeCompare(b.date));
    const last = named.at(-1);
    return last ? { date: last.date, path: last.path } : null;
  }
  static dated(path: string): string {
    const git = Bun.spawnSync(['git', '-C', this.root, 'log', '-1', '--format=%cs', '--', path]);
    return git.stdout.toString().trim() || '?';
  }
  static figure(x: number): string { return x.toLocaleString('en-GB'); }
  static markdown(all: Scenario[], readings: string): string {
    const seeds = AdventureCensus.seeds, total = all.reduce((n, s) => n + s.words, 0);
    const n = this.figure.bind(this);
    return [`# The corpus ledger`, '',
      `Generated by \`bun scripts/corpus-ledger.ts --write\` (OR-9585, gamma-prep.md's step 2); never edited by hand.`,
      `A row a scenario: ${all.length} (adventures, goings-on, openings), ${n(total)} of the corpus's words (the one`,
      'count, scripts/corpus-words.ts). The rest of the corpus is situations, kits, generation and the shared rules.', '',
      `- **Words**: what a player reads, the scene scripts lowered by the compiler (OR-9584).`,
      `- **Leads ${seeds.join('/')}**: its place in the first town's leads on each census seed (RegionGates.led); a`,
      '  five-expedition life of the world gate follows the first three. — where it is no province.',
      `- **Entered**: the seeds whose gate life entered it, ${readings}.`,
      '- **Rows**: the live rows of the registers whose words name it (its folder, title or province).',
      '- **Friction**: doc/adventures/<doc>/friction.md, by its sections. **Cold**: the last cold-play record naming it.',
      '', '| scenario | words | leads | entered | rows | friction | cold |', '|---|--:|---|---|---|---|---|',
      ...all.map(s => `| ${s.area === 'adventures' ? '' : `${s.area}/`}${s.id}${s.title !== s.id ? ` (${s.title})` : ''}`
        + ` | ${n(s.words)} | ${s.province ? seeds.map(x => s.leads[x] ?? '—').join('/') : '—'}`
        + ` | ${s.entered === null ? '—' : s.entered.join(' ') || 'none'} | ${s.rows.length ? `${s.rows.length}: `
          + `${s.rows.slice(0, 4).join(' ')}${s.rows.length > 4 ? ' …' : ''}` : ''}`
        + ` | ${s.friction ? `${s.friction.doc} (${s.friction.sections})` : ''}`
        + ` | ${s.cold ? `${s.cold.date} ${s.cold.path.split('/').slice(-2).join('/')}` : ''} |`), ''].join('\n');
  }
  static async main(args: string[]): Promise<number> {
    const at = args.indexOf('--readings'), readings = at >= 0 ? args[at + 1] : undefined;
    const all = await this.scenarios(readings), read = this.entered(readings);
    const said = read ? `as the gate last read it (${readings ?? this.kept})` : 'not read by name: no reading of the '
      + 'world gate at hand that names them (bun run quantity -- --only expeditions keeps one)';
    const text = this.markdown(all, said);
    if (args.includes('--write')) { writeFileSync(join(this.root, this.out), text); } else { console.log(text); }
    return 0;
  }
}
if (import.meta.main) { process.exit(await CorpusLedger.main(process.argv.slice(2))); }
