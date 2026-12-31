import type { BundleRequest, BundleManifest } from './module-bundle';
import type { InstalledModule } from './definition';
import type { BundleSource } from './bundle-source';
import { Bricks, type Candidate } from './bricks';
import { BundleManifests } from './bundle-manifests';
import type { TableRow } from './table-draws';
import { StagingRoles, Stagings, type Module, type SituationRoles, type SourceFile, type StagingSpec } from 'kyr-lang';

// A staging read with the manifest of the situation it stages, and where that manifest is.
// among: of one that asks a table for any situation once something happens, each it may be (TableDraws), itself none.
export interface Staged { spec: StagingSpec; path: string; manifest: BundleManifest; among?: Candidate[] }
// One as the language checks it, with the roles that may be found as it comes in.
interface Checked extends Pick<Staged, 'spec' | 'manifest'> { sought?: string[] }

// The situations a module stages (Stagings), installed as a scenario installs its modules (OR-2152): each a request
// for the situation's bundle, its imports bound to what the staging binds, its tables given what the staging gives,
// installed after the module that stages it. The module checks each against the situation's manifest as it is
// compiled, so that `bin/kyrie lint` finds what a play would: a role left unbound, a role the situation has not, a
// binding to a name the module does not declare, or to one of another type than the role's (a person where a place
// is asked), and a value given that the situation's tables do not draw; each said at the staging's line. Its draws are
// keyed by the installation and the staging's id (randomIdentity), never by the order of installing.
// The company is bound for it: the module's own `party`, as every situation imports the company.
export class StagedSituations {
  // Where a situation of the library is: data/situations/<id>/module.json; or, a brick, the script it is written as.
  static path(id: string): string { return `data/situations/${id}/module.json`; }
  static script(id: string): string { return `data/situations/${id}/situation.scene`; }
  // A situation's manifest, and where it is; none where the library has none of that id.
  static async manifest(id: string, source: BundleSource): Promise<Omit<Staged, 'spec'> | undefined> {
    for (const path of [this.path(id), this.script(id)].map(p => source.resolve(p))) {
      let text: string;
      try { text = await source.read(path); } catch { continue; }
      return { path, manifest: BundleManifests.of(text, path) };
    }
    return undefined;
  }
  // Each of a module's stagings with its situation's manifest; a situation not in the library is said at its line. And
  // the module's own roles first, each checked at the line that declares it (StagingRoles.misdeclared).
  static async read(module: Module, source: BundleSource, files: SourceFile[], own: { manifest: BundleManifest;
    rules: Module; seed: string; id: string }): Promise<Staged[]> {
    const found = StagingRoles.misdeclared(module, this.roles(own.manifest), own.rules);
    if (found) { throw new Error(this.at(files, `(?:Relation|Measure|Query)\\s+${found.role}`, found.wrong)); }
    const staged: Staged[] = [];
    for (const asked of module.stagings ?? []) {
      const one = await this.one(asked, module, source, own);
      if (typeof one === 'string') { throw new Error(this.at(files, `Stage\\s+${asked.id}`, `Stage ${asked.id} ${one}`)); }
      staged.push(one);
    }
    return staged;
  }
  // A staging and the situation it is of, drawn where it asks for any (Bricks); or what is wrong with it.
  private static async one(asked: StagingSpec, module: Module, source: BundleSource, own: { manifest: BundleManifest;
    seed: string; id: string }): Promise<Staged | string> {
    if (this.late(asked)) {
      const spec = { ...asked, any: { ...asked.any!, ...this.ground(asked, module) } };
      const among = await Bricks.among(spec, { module, source });
      return typeof among === 'string' ? among : { spec, path: source.resolve(Bricks.table), among,
        manifest: { version: 1, source: [], rules: [] } };
    }
    const spec = asked.any ? await Bricks.fill(asked, { module, source, seed: own.seed,
      identity: this.identity(own.id, asked) }) : asked;
    if (typeof spec === 'string') { return spec; }
    const situation = await this.manifest(spec.of, source);
    if (!situation) { return `stages ${spec.of}, which is no situation of the library (${this.path(spec.of)})`; }
    return Bricks.above(spec, own.manifest, situation.manifest) ?? { spec, ...situation };
  }
  // Whether which it is is drawn as it comes in, by the world as it stands then, and not as the module that asks is
  // installed: any situation that waits for something (TableDraws). A complication (a favour) is chosen at the start.
  static late(asked: StagingSpec): boolean { return asked.any?.order === 'situation' && !!asked.when; }
  // The ground it asks for, where it says none: what its place is (ground(vault, ground_grave)), as its module says it.
  private static ground({ at, any }: StagingSpec, module: Module): { on?: string } {
    const said = module.initial.find(c => c.kind === 'assert' && c.call.name === 'ground' && c.call.args[0] === at);
    const on = any!.on ?? (said?.kind === 'assert' ? said.call.args[1]!.replace(/^.*ground_/, '') : undefined);
    return on ? { on } : {};
  }
  // What a staging's draws are keyed by: the installation that stages it, and the staging's id.
  private static identity(host: string, spec: StagingSpec): string { return `${host}/${spec.id}`; }
  // The role the place a staging is at binds: the situation's own `at`, or its one place-typed role besides.
  static atRole(manifest: BundleManifest): string | undefined {
    if (manifest.at) { return manifest.at; }
    const places = Object.entries(manifest.roles ?? {}).filter(([, r]) => r.type === 'place').map(([n]) => n);
    return places.length === 1 ? places[0] : undefined;
  }
  // Each checked as the language checks a staging (StagingRoles), its situation's roles its horizon.
  static check(staged: Staged[], module: Module, files: SourceFile[]) {
    for (const { spec, manifest, sought = [] } of staged.flatMap((s): Checked[] => s.among ?? [s])) {
      const roles = this.roles(manifest);
      const wrong = StagingRoles.wrong(module, spec, { ...roles, optional: [...roles.optional ?? [], ...sought] });
      if (wrong) { throw new Error(this.at(files, `Stage\\s+${spec.id}`, wrong)); }
    }
  }
  // What a situation asks of a staging, read from its manifest.
  static roles(manifest: BundleManifest): SituationRoles {
    const at = this.atRole(manifest);
    return { imports: manifest.imports ?? [],
      drawn: [...Object.keys(manifest.generation?.context ?? {}), ...manifest.generation?.given ?? []],
      types: Object.fromEntries(Object.entries(manifest.roles ?? {}).map(([role, r]) => [role, r.type])),
      ...manifest.optional ? { optional: manifest.optional } : {}, ...at ? { at } : {} };
  }
  private static bindings(spec: StagingSpec, manifest: BundleManifest): Record<string, string> {
    return StagingRoles.bindings(spec, this.roles(manifest));
  }
  // What the module exports for its stagings: each entity bound, under the staging's and the role's name.
  // Beside its own (exports: its manifest's, by local name).
  static exports(exports: Record<string, string>, staged: Staged[]): Record<string, string> {
    const each = staged.flatMap((s): Checked[] => s.among ?? [s]);
    return { ...exports, ...Object.fromEntries(each.flatMap(({ spec, manifest }) =>
      Object.entries(this.bindings(spec, manifest)).map(([role, entity]) => [this.export(spec, role), entity]))) };
  }
  // The roles it leaves to be found as it comes in, each of its role's type, and what is asked of whoever fills one
  // (RoleContract.conditions; FoundRoles): a mage was found for a favour that says "I never learned to read"
  // (OR-13152).
  private static found(spec: StagingSpec, manifest: BundleManifest): Pick<BundleRequest, 'found' | 'meets'> {
    const found = Object.keys(StagingRoles.found(spec, this.roles(manifest)));
    const meets = found.flatMap(role => manifest.roles?.[role]?.conditions ?? []);
    return found.length ? { found: Object.fromEntries(found.map(role =>
      [role, manifest.roles?.[role]?.type ?? 'entity'])), ...meets.length ? { meets } : {} } : {};
  }
  private static export(spec: StagingSpec, role: string): string { return `${spec.id}__${role}`; }
  // Whether an installed module exports a global as its own word for it, and not only for what it stages: a story of
  // the country that stages another names the company for it before anybody has come, and declares nobody.
  static owns({ exports }: Pick<InstalledModule, 'exports'>, name: string): boolean {
    return Object.entries(exports).some(([word, id]) => id === name && !word.includes('__'));
  }
  // The requests that install them, after the module that stages them (request: its own).
  static requests(staged: Staged[], request: BundleRequest): BundleRequest[] {
    return staged.map(({ spec, path, manifest, among }) => ({ id: this.install(request.id, spec.id),
      ...among ? { bundle: path, asks: spec.any!, among: among.map(c => this.row(c, request)) }
        : { bundle: path, ...this.own({ spec, manifest }, request) },
      randomIdentity: this.identity(request.randomIdentity ?? request.id, spec),
      stagedBy: request.stagedBy ?? request.id,
      ...request.chapter ? { chapter: true } : {},
      // One that waits for something to happen begins then: its time counts from when it comes.
      ...spec.when ? { awaits: `${request.id}__${Stagings.begins(spec)}` }
        : request.begun !== undefined ? { begun: request.begun } : {} }));
  }
  // What a staging gives the situation it is of: what its roles are bound to, those it leaves to be found, and what its
  // tables are given.
  private static own({ spec, manifest }: Pick<Staged, 'spec' | 'manifest'>, request: BundleRequest) {
    return { imports: Object.fromEntries(Object.keys(this.bindings(spec, manifest))
      .map(role => [role, `${request.id}.${this.export(spec, role)}`])), ...this.found(spec, manifest),
    ...Object.keys(spec.given).length ? { context: { ...spec.given } } : {} };
  }
  // A row it may be: with what is asked of every role, those its own conditions find among them.
  private static row({ spec, path, manifest, weight, sought }: Candidate, request: BundleRequest): TableRow {
    const asks = Object.values(manifest.roles ?? {}).flatMap(r => r.conditions ?? []);
    return { of: spec.of, bundle: path, weight, ...this.own({ spec, manifest }, request),
      ...sought.length ? { sought: Object.fromEntries(sought.map(r => [r, manifest.roles![r]!.type])) } : {},
      ...asks.length ? { asks } : {}, ...manifest.carries ? { carries: manifest.carries } : {} };
  }
  // Its installation's id, as a scenario's modules are named (letters and figures only): the module's and the
  // staging's, run together (eelbell's bell_night, eelbellbellnight).
  static install(module: string, staging: string): string {
    return `${module}${staging}`.replace(/[^A-Za-z0-9]/g, '');
  }
  // A message said at the line of what it is of (a staging, a role declared), in the file that holds it.
  private static at(files: SourceFile[], declared: string, message: string): string {
    const pattern = new RegExp(`\\b${declared}\\b`);
    for (const f of files) {
      const i = f.text.search(pattern);
      if (i >= 0) { return `${this.short(f.path)}:${f.text.slice(0, i).split('\n').length}: ${message}`; }
    }
    return message;
  }
  private static short(path: string): string {
    const root = typeof process !== 'undefined' ? `${process.cwd()}/` : '';
    return root && path.startsWith(root) ? path.slice(root.length) : path;
  }
}
