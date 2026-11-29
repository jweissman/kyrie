import type { BundleRequest, BundleManifest } from './module-bundle';
import type { BundleSource } from './bundle-source';
import type { Entity, Module, SourceFile, StagingSpec } from '../lang';
import { ModuleExports } from './module-exports';

// A staging read with the manifest of the situation it stages, and where that manifest is.
export interface Staged { spec: StagingSpec; path: string; manifest: BundleManifest }

// The situations a module stages (Stagings), installed as a scenario installs its modules (OR-2152): each a request
// for the situation's bundle, its imports bound to what the staging binds, its tables given what the staging gives,
// installed after the module that stages it. The module checks each against the situation's manifest as it is
// compiled, so that `bin/kyrie lint` finds what a play would: a role left unbound, a role the situation has not, a
// binding to a name the module does not declare, or to one of another type than the role's (a person where a place
// is asked), and a value given that the situation's tables do not draw; each said at the staging's line. Its draws are
// keyed by the installation and the staging's id (randomIdentity), never by the order of installing.
// The company is bound for it: the module's own `party`, as every situation imports the company.
export class StagedSituations {
  // Where a situation of the library is: data/situations/<id>/module.json.
  static path(id: string): string { return `data/situations/${id}/module.json`; }
  // Each of a module's stagings with its situation's manifest; a situation not in the library is said at its line.
  static async read(module: Module, source: BundleSource, files: SourceFile[]): Promise<Staged[]> {
    const staged: Staged[] = [];
    for (const spec of module.stagings ?? []) {
      const path = source.resolve(this.path(spec.of));
      let text: string;
      try { text = await source.read(path); } catch {
        throw new Error(this.at(files, spec, `Stage ${spec.id} stages ${spec.of}, which is no situation of the library `
          + `(${this.path(spec.of)})`));
      }
      staged.push({ spec, path, manifest: JSON.parse(text) as BundleManifest });
    }
    return staged;
  }
  // The role the place a staging is at binds: the situation's own `at`, or its one place-typed role besides.
  static atRole(manifest: BundleManifest & { at?: string }): string | undefined {
    if (manifest.at) { return manifest.at; }
    const places = Object.entries(manifest.roles ?? {}).filter(([, r]) => r.type === 'place').map(([n]) => n);
    return places.length === 1 ? places[0] : undefined;
  }
  // Every role bound, to one of the module's own of the role's type, and every value given one its tables draw.
  static check(staged: Staged[], module: Module, files: SourceFile[]) {
    const entities = new Map(module.entities.map(e => [e.id, e]));
    for (const { spec, manifest } of staged) {
      const bound = this.bindings(spec, manifest), say = this.fail.bind(this, files, spec);
      const roles = manifest.roles ?? {}, imports = manifest.imports ?? [];
      for (const role of Object.keys(bound)) {
        if (!imports.includes(role)) { throw say(`Stage ${spec.id} binds ${role}, which ${spec.of} has no role for`); }
      }
      for (const role of imports) {
        const to = bound[role];
        if (!to) { throw say(`Stage ${spec.id} leaves ${spec.of}'s role ${role} unbound: say ${role} bound to …`); }
        this.typed(entities.get(to) ?? this.word(to, module), { id: spec.id, role, to, type: roles[role]?.type }, say);
      }
      const drawn = [...Object.keys(manifest.generation?.context ?? {}), ...manifest.generation?.given ?? []];
      for (const key of Object.keys(spec.given)) {
        if (!drawn.includes(key)) {
          throw say(`Stage ${spec.id} gives ${key}, which ${spec.of}'s tables do not draw (${drawn.join(', ') || 'none'})`);
        }
      }
    }
  }
  // A relation or a measure of the module's own, bound as a role is (KX-03): the place's own way of saying it has dealt
  // with what the situation brings (settled bound to sklDangerSettled), which its own acts assert too.
  private static word(name: string, module: Module): Pick<Entity, 'type'> | undefined {
    const type = ModuleExports.vocabulary(name, module);
    return type ? { type } : undefined;
  }
  private static fail(files: SourceFile[], spec: StagingSpec, message: string): Error {
    return new Error(this.at(files, spec, message));
  }
  private static typed(entity: Pick<Entity, 'type'> | undefined, r: { id: string; role: string; to: string; type?: string },
    say: (m: string) => Error) {
    if (!entity) { throw say(`Stage ${r.id} binds ${r.role} to ${r.to}, which this module does not declare`); }
    if (r.type && entity.type !== r.type) {
      throw say(`Stage ${r.id} binds ${r.role} to ${r.to}, a ${entity.type}, where ${r.role} is a ${r.type}`);
    }
  }
  // What a staging binds: its own bindings, its place, and the company.
  private static bindings(spec: StagingSpec, manifest: BundleManifest): Record<string, string> {
    const at = this.atRole(manifest);
    return { ...(manifest.imports ?? []).includes('party') ? { party: 'party' } : {},
      ...at ? { [at]: spec.at } : {}, ...spec.bindings };
  }
  // What the module exports for its stagings: each entity bound, under the staging's and the role's name.
  // Beside its own (exports: its manifest's, by local name).
  static exports(exports: Record<string, string>, staged: Staged[]): Record<string, string> {
    return { ...exports, ...Object.fromEntries(staged.flatMap(({ spec, manifest }) =>
      Object.entries(this.bindings(spec, manifest)).map(([role, entity]) => [this.export(spec, role), entity]))) };
  }
  private static export(spec: StagingSpec, role: string): string { return `${spec.id}__${role}`; }
  // The requests that install them, after the module that stages them (request: its own).
  static requests(staged: Staged[], request: BundleRequest): BundleRequest[] {
    return staged.map(({ spec, path, manifest }) => ({ id: this.install(request.id, spec.id), bundle: path,
      imports: Object.fromEntries(Object.keys(this.bindings(spec, manifest))
        .map(role => [role, `${request.id}.${this.export(spec, role)}`])),
      ...Object.keys(spec.given).length ? { context: { ...spec.given } } : {},
      randomIdentity: `${request.randomIdentity ?? request.id}/${spec.id}`, stagedBy: request.stagedBy ?? request.id,
      ...request.chapter ? { chapter: true } : {}, ...request.begun !== undefined ? { begun: request.begun } : {} }));
  }
  // Its installation's id, as a scenario's modules are named (letters and figures only): the module's and the
  // staging's, run together (eelbell's bell_night, eelbellbellnight).
  static install(module: string, staging: string): string {
    return `${module}${staging}`.replace(/[^A-Za-z0-9]/g, '');
  }
  // A message said at the staging's line, in the file that holds it.
  private static at(files: SourceFile[], spec: StagingSpec, message: string): string {
    const pattern = new RegExp(`\\bStage\\s+${spec.id}\\b`);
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
