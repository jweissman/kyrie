import { existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { ModuleSource, SceneMap, SceneModules, SymbolTable, type Authored, type SymbolDeclaration,
  type SymbolNamespace } from 'kyr-lang';
import { BundleManifests } from '../campaign/bundle-manifests';
import { ModuleBundle, type BundleRequest } from '../campaign/module-bundle';
import { ModuleCanon } from '../campaign/module-canon';
import { NodeBundleSource } from '../campaign/node-bundle-source';
import type { WhySources, SourceLine } from './why-sources';

// Where each installed declaration was written, by its identity: its installation and the name it has there, as an
// act's is (ActionIdentity). A module's own files are read again as its loading read them, with where each name was
// declared (DeclarationSites) and, of a script's lowering, its author's lines (SceneMap); a template's lines are
// there where they were asked for as its world was drawn (TemplatePlaces.during). A map, never a likeness: what it
// does not know it says nothing of. Read an installation at a time, as it is asked.
export class InstalledPlaces {
  private readonly tables = new Map<string, Promise<SymbolTable>>();
  constructor(private readonly sources: WhySources) {}
  // namespaces: of what it is asked for, where one name is of several things (a Topic and what it teaches).
  async of(module: string, local: string, namespaces: readonly SymbolNamespace[] = []):
    Promise<SourceLine | undefined> {
    const table = await (this.tables.get(module) ?? this.read(module));
    const named = table.declarations(module).filter(d => d.name === local);
    const meant = named.find(d => namespaces.includes(d.namespace)) ?? (namespaces.length ? undefined : named[0]);
    return meant && this.line(meant);
  }
  private async line(d: SymbolDeclaration): Promise<SourceLine | undefined> {
    const { source } = this.sources, at = d.authored ?? this.itself(d);
    if (!at) { return undefined; }
    const text = (await source.read(source.resolve(at.file))).split('\n')[at.line - 1] ?? '';
    return { ...at, text };
  }
  // One written as itself. Not a line of a drawn world's own Kyr, on no disk, which is no place to send an author; nor
  // of the Kyr a script lowers to, which is not the script's.
  private itself({ file, span }: SymbolDeclaration): Authored | undefined {
    return span?.line && !SceneModules.is(file) && existsSync(join(NodeBundleSource.root, file))
      ? { file, line: span.line } : undefined;
  }
  private read(module: string): Promise<SymbolTable> {
    const table = this.table(module);
    this.tables.set(module, table);
    return table;
  }
  // A part of a module (ModuleExtension) is read as its host's, whose ids it has.
  private async table(module: string): Promise<SymbolTable> {
    const requests = (await this.sources.manifest()).modules.filter(r => (r.under ?? r.id) === module);
    const files = await Promise.all(requests.map(r => this.files(r)));
    return SymbolTable.of(this.sources.vocabulary, { shared: [], modules: [{ id: module, files: files.flat() }] });
  }
  private async files({ bundle }: BundleRequest) {
    const { source, vocabulary } = this.sources, path = source.resolve(bundle);
    const manifest = await BundleManifests.read(path, source);
    const { own, rules } = await ModuleBundle.files(manifest, path, source);
    // Among the kinds of the canon and of the shared rules it is written against, as its loading reads it
    // (ModuleBundle.loading).
    const among = vocabulary.fork();
    await ModuleCanon.declarations(source, among);
    const ruled = among.withRuleSources(rules.map(f =>
      ({ file: f.path, module: ModuleBundle.parsed(among.fork(), f) })));
    const read = ModuleBundle.own(ruled, own, await ModuleSource.sources(manifest, path, source));
    return read.map((m, i) => {
      const lowered = SceneMap.of(own[i]!.text)?.map;
      return { module: m, file: relative(NodeBundleSource.root, own[i]!.path), ...lowered ? { lowered } : {} };
    });
  }
}
