import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { ModuleParser, type AdventureSpec, type SpecOpening } from 'kyr-lang';
import type { Finding } from './kyr-lint';

// An adventure's specs, as its folder holds them
// (doc/design/direction-2026-12-01-authoring.md (archived: docs-prune-2026-12-28), "Specs that belong to
// their adventure"): every data/adventures/<id>/specs/*.kyr, a Kyr module of Spec declarations, its walk fixtures in
// specs/walks.json, and the campaign it is played in (the adventure's own, data/campaigns/<id>.campaign.json, or one
// the spec names `in` its folder). Its openings (Opening …, OR-5760) are the folder's, whichever file declares them.
export interface SpecFile { file: string; specs: AdventureSpec[]; openings: SpecOpening[] }
export interface AdventureSpecSet {
  id: string; dir: string; campaign?: string; walks: Record<string, string[]>; files: SpecFile[];
  openings: Record<string, SpecOpening>;
}
export class AdventureSpecLint {
  static readonly root = resolve(import.meta.dir, '../..');
  static readonly adventures = 'data/adventures';
  // Every adventure with specs of its own, in name order.
  static sets(root = this.root): AdventureSpecSet[] {
    const base = join(root, this.adventures);
    return readdirSync(base, { withFileTypes: true }).filter(d => d.isDirectory() && existsSync(join(base, d.name, 'specs')))
      .map(d => d.name).sort().flatMap(id => {
        const set = this.set(id, root);
        return set.files.length ? [set] : [];
      });
  }
  static set(id: string, root = this.root): AdventureSpecSet {
    const dir = join(this.adventures, id, 'specs'), at = join(root, dir);
    const walksFile = join(at, 'walks.json');
    const walks = existsSync(walksFile) ? JSON.parse(readFileSync(walksFile, 'utf8')) as Record<string, string[]> : {};
    const files = readdirSync(at).filter(f => f.endsWith('.kyr')).sort().map(f => {
      const text = readFileSync(join(at, f), 'utf8'), lines = text.split('\n');
      const module = ModuleParser.parse(text);
      const specs = (module.specs ?? []).map(s => ({ ...s,
        line: lines.findIndex(l => new RegExp(`^\\s*Spec\\s+${s.id}\\b`).test(l)) + 1 }));
      return { file: join(dir, f), specs, openings: module.openings ?? [] };
    });
    const openings = Object.fromEntries(files.flatMap(f => f.openings.map(o => [o.id, o] as const)));
    return { id, dir, walks, files, openings, ...this.campaignOf(id, root) };
  }
  // The campaign a spec is played in: one its folder holds, named `in`, or else the adventure's own.
  static campaign(set: AdventureSpecSet, spec: AdventureSpec): string | undefined {
    return spec.campaign ? join(set.dir, spec.campaign) : set.campaign;
  }
  static campaignOf(id: string, root = this.root): { campaign?: string } {
    const own = join('data/campaigns', `${id}.campaign.json`);
    if (existsSync(join(root, own))) { return { campaign: own }; }
    const bundle = `../adventures/${id}/module.json`;
    const found = readdirSync(join(root, 'data/campaigns')).filter(f => f.endsWith('.campaign.json')).sort()
      .find(f => readFileSync(join(root, 'data/campaigns', f), 'utf8').includes(bundle));
    return found ? { campaign: join('data/campaigns', found) } : {};
  }
  // The doctrine, as far as a reading can hold it: one property to a spec (its words one claim, and at least one
  // Expect), a seed, at most one check of the page's words, every walk among the adventure's fixtures and any campaign
  // within its folder, and no two specs of one adventure by one id or in the same words.
  static findings(set: AdventureSpecSet): Finding[] {
    const out: Finding[] = [], seen = new Set<string>();
    if (!set.campaign) { out.push(this.finding(set.dir, `no campaign plays ${set.id} (data/campaigns/${set.id}.campaign.json)`)); }
    for (const { file, openings } of set.files) {
      for (const o of openings) {
        out.push(...this.openingFaults(set, o, seen).map(m => this.finding(`${file} Opening ${o.id}`, m)));
        seen.add(`opening ${o.id}`);
      }
    }
    for (const { file, specs } of set.files) {
      for (const spec of specs) {
        out.push(...this.faults(set, spec, seen).map(m => this.finding(`${file}:${spec.line} ${spec.id}`, m)));
        seen.add(spec.id).add(`"${spec.words}"`);
      }
    }
    return out;
  }
  private static faults(set: AdventureSpecSet, spec: AdventureSpec, seen: Set<string>): string[] {
    const out: string[] = [], claims = spec.steps.flatMap(s => s.kind === 'expect' ? [s.claim] : []);
    if (seen.has(spec.id)) { out.push('a second spec of this id'); }
    if (seen.has(`"${spec.words}"`)) { out.push('a second spec of these words'); }
    if (!spec.seed.trim()) { out.push('no seed'); }
    if (spec.words.includes(';')) { out.push('more than one property: its words are two claims (split it)'); }
    if (!claims.length) { out.push('claims nothing: a spec says what the world holds after its plays'); }
    if (claims.filter(c => c.kind === 'told').length > 1) { out.push('more than one Expect told: at most one check of the page\'s words'); }
    const begun = spec.from.filter(f => set.openings[f]);
    if (begun.length > 1 || begun.length && spec.from[0] !== begun[0]) { out.push('one opening, first: it begins the life'); }
    const walks = [...spec.from.filter(f => !set.openings[f]), ...this.walks(spec.steps)];
    out.push(...walks.filter(w => !set.walks[w]).map(w => `no walk or opening is called ${w} in ${set.dir}`));
    if (spec.campaign && relative(set.dir, join(set.dir, spec.campaign)).startsWith('..')) {
      out.push(`its campaign ${spec.campaign} is outside its folder`);
    }
    return out;
  }
  // An opening begins a life and claims nothing; its id is its folder's alone, and its walks are among its fixtures.
  private static openingFaults(set: AdventureSpecSet, o: SpecOpening, seen: Set<string>): string[] {
    const out: string[] = [];
    if (seen.has(`opening ${o.id}`)) { out.push('a second opening of this id'); }
    if (set.walks[o.id]) { out.push('an opening and a walk of one name'); }
    out.push(...this.walks(o.steps).filter(w => !set.walks[w]).map(w => `no walk is called ${w} in ${set.dir}/walks.json`));
    return out;
  }
  private static walks(steps: AdventureSpec['steps']): string[] {
    return steps.flatMap(s => s.kind === 'play' ? s.moves.flatMap(m => 'walk' in m ? [m.walk] : []) : []);
  }
  static run(root = this.root): Finding[] {
    try { return this.sets(root).flatMap(s => this.findings(s)); }
    catch (e) { return [this.finding(this.adventures, e instanceof Error ? e.message : String(e))]; }
  }
  private static finding(where: string, message: string): Finding { return { level: 'error', check: 'specs', where, message }; }
}
