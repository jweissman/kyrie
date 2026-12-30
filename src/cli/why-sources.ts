import { relative } from 'node:path';
import type { BundleSource } from '../campaign/bundle-source';
import { ModuleBundle, type CampaignManifest } from '../campaign/module-bundle';
import { BundleManifests } from '../campaign/bundle-manifests';
import { Diagnostics, ModuleSource, type SymbolNamespace } from 'kyr-lang';
import { InstalledPlaces } from './installed-places';
import { NodeBundleSource } from '../campaign/node-bundle-source';
import { CanonVocabulary } from '../canon/canon-vocabulary';

// A line of an author's (or a generator's) Kyr: the file, as the repository or the world's overlay names it, its
// number, and its words.
export interface SourceLine { file: string; line: number; text: string }

// The Kyr a campaign was made of, read again as it was loaded (`kyrie inspect --why`): its manifest, with its kits
// composed by the campaign's seed as the load composed them (the same seed gives the same ledger and trace), and the
// files of each module it installs, generated ones too (a drawn world's region, read from its overlay). Read once.
export class WhySources {
  private files?: Map<string, SourceLine[][]>;
  private manifested?: Promise<CampaignManifest>;
  readonly vocabulary = CanonVocabulary.context();
  readonly places = new InstalledPlaces(this);
  constructor(readonly scenario: string, readonly source: BundleSource, readonly seed: string) {}
  manifest(): Promise<CampaignManifest> {
    return this.manifested ??= ModuleBundle.campaign(this.scenario, this.source, this.vocabulary, this.seed);
  }
  // What each keyword's declaration is, in the language's own namespaces.
  private static readonly namespaces: Record<string, readonly SymbolNamespace[]> = { Action: ['act'], Topic: ['act'],
    Rule: ['rule'], Event: ['rule'], Observe: ['observation'], Objective: ['objective'], Pursuit: ['pursuit'],
    Route: ['pursuit'], Person: ['person', 'entity'] };
  // Where a module's own id is declared (Person s1_merchant …, Rule lowes_comes …), by the keywords given, else any:
  // where its author wrote it (InstalledPlaces), else the line of the module's own Kyr, generated or not, that
  // declares it.
  async declared(id: string, keywords = Diagnostics.declares): Promise<SourceLine | undefined> {
    const { module, local } = WhySources.split(id);
    const authored = module && await this.places.of(module, local,
      keywords === Diagnostics.declares ? [] : keywords.split('|').flatMap(k => WhySources.namespaces[k] ?? []));
    if (authored) { return authored; }
    const re = new RegExp(`\\b(${keywords})\\s+${local}\\b`);
    return (await this.lines(module)).find(l => re.test(l.text));
  }
  // The lines of a module that say a fact holds at the outset (Initially Assert keyholder(…)), its arguments written
  // as the module writes them.
  async initially(name: string, args: (string | undefined)[]): Promise<SourceLine[]> {
    const owner = args.find(a => a?.includes('__')), module = owner ? WhySources.split(owner).module : undefined;
    const words = args.flatMap(a => a ? [WhySources.split(a).local] : []);
    const call = new RegExp(`\\bInitially\\b.*\\b${name}\\(`);
    return (await this.lines(module)).filter(l => call.test(l.text)
      && words.every(w => new RegExp(`\\b${w}\\b`).test(l.text)));
  }
  // Every line of a module's files; of all the campaign's modules where the id names none (a shared rule's).
  private async lines(module: string | undefined): Promise<SourceLine[]> {
    const files = await this.read();
    return (module && files.get(module) ? [files.get(module)!] : [...files.values()]).flat(2);
  }
  private async read(): Promise<Map<string, SourceLine[][]>> {
    if (this.files) { return this.files; }
    const files = new Map<string, SourceLine[][]>(), seen = new Set<string>();
    for (const request of (await this.manifest()).modules) {
      const bundle = await BundleManifests.read(request.bundle, this.source);
      const own: SourceLine[][] = [], values = await ModuleSource.sources(bundle, request.bundle, this.source);
      for (const [n, file] of [bundle.source].flat().map(f => this.source.resolve(f, request.bundle)).entries()) {
        if (seen.has(`${request.id} ${file}`)) { continue; }
        seen.add(`${request.id} ${file}`);
        const name = relative(NodeBundleSource.root, file);
        // With what was declared beside it as values put back where its lines were (ModuleSource.whole): since the
        // generated declarations went to the bundle as values, the file's text held none of them (OR-8676).
        own.push(ModuleSource.whole(await this.source.read(file), values[n]).split('\n')
          .map((text, i) => ({ file: name, line: i + 1, text })));
      }
      // A part of a module (ModuleExtension) is read as its host's, whose ids it has.
      const id = request.under ?? request.id;
      files.set(id, [...files.get(id) ?? [], ...own]);
    }
    return this.files = files;
  }
  // A namespaced id's module and its own name in it (region__s1_merchant: region, s1_merchant).
  static split(id: string): { module?: string; local: string } {
    const at = id.indexOf('__');
    return at < 0 ? { local: id } : { module: id.slice(0, at), local: id.slice(at + 2).split('@')[0]! };
  }
  static said(l: SourceLine, width = 110): string {
    const text = l.text.trim();
    return `${l.file}:${l.line}: ${text.length > width ? `${text.slice(0, width - 1)}…` : text}`;
  }
}
