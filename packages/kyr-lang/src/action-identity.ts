import type { Module } from './module';
import type { SiteSpan, Sites } from './declaration-sites';
import type { SymbolOccurrence } from './symbol-references';

// An Action's or a Topic's one identity (OR-7968; asks/2026-12-07-maturity-path.md §1): the installation that holds
// it and the name its declaration gives it. A module made (conformed) holds each of its acts so, its installation its
// own id; installed, its installation's id (ModuleNamespace), the shared rules' acts their rules module's. What an
// installation stores and shows it as (`lull__own_wait`, its words) may be renamed; this is not. Its key is the symbol
// table's id of the declaration (`<installation>:act:<name>`), and a stable string for what is serialized.
export interface ActionIdentity { readonly installation: string; readonly declaration: string }
// Where a reference is written: the Kyr's line and column (span), and, where the Kyr is a scene script's or a
// persona's lowering (SceneMap), the line and column the author wrote; and the file, where its reader knows it.
export interface AuthoredPlace { file: string; line: number; column: number }
// Where a declaration was written: its file's line and column, its file where its reader knows it.
export interface DeclaredPlace { file?: string; line: number; column: number }
// A reference to an act as the module is made: the name written, what it is written in (person:<id>, act:<id>,
// fact 3), where; and what it binds to, where the module's own acts bind it (to), else bound as the module is
// installed, among its installation's acts and then the shared rules' (ActionBinding), or refused there.
export interface ActionReference {
  name: string; within: string; span?: SiteSpan; authored?: AuthoredPlace; file?: string; to?: ActionIdentity;
}
// The references a module made carries, bound where they can be (OR-7968: the act family first; OR-8068 the rest).
export interface BoundReferences { acts: ActionReference[] }
export class ActionIdentities {
  static key(id: ActionIdentity): string { return `${id.installation}:act:${id.declaration}`; }
  static same(a: ActionIdentity | undefined, b: ActionIdentity | undefined): boolean {
    return !!a && !!b && a.installation === b.installation && a.declaration === b.declaration;
  }
  // Each act of a module made given its identity, where the module's making has not (its own id the installation).
  static declare(module: Module): void {
    for (const a of module.actions) { a.identity ??= { installation: module.id, declaration: a.id }; }
  }
  // Where each act of a module made was declared, kept on the act (Operator.declared): what its receipt and its
  // event lead back to (OR-7634). A scene script's or a persona's act, at the line its author wrote.
  static place(module: Module, place: (line: number, column: number) => AuthoredPlace | undefined): void {
    const sites = module.sites;
    if (!sites) { return; }
    for (const a of module.actions) {
      const span = a.declared ? undefined : this.declared(sites, { namespace: 'act', name: a.id });
      if (!span?.line) { continue; }
      a.declared = place(span.line, span.column ?? 1) ?? { line: span.line, column: span.column ?? 1 };
    }
  }
  // Each act reference of a module made (the walker's, SymbolReferences), with its span where the parse kept one (its
  // own identifier's, else the declaration that holds it), bound to the module's own act where it names one.
  // place: the authored line and column of a lowered script's Kyr (SceneMap.at), where there is one.
  static references(module: Module, occurrences: readonly SymbolOccurrence[],
    place: (line: number, column: number) => AuthoredPlace | undefined): BoundReferences {
    const sites = module.sites, own = new Set(module.actions.map(a => a.id)), acts: ActionReference[] = [];
    occurrences.forEach((o, i) => {
      if (o.sought !== 'act' || o.lexical) { return; }
      const within = 'fact' in o.within ? `fact ${o.within.fact}` : `${o.within.namespace}:${o.within.name}`;
      const span = sites?.references?.[i] ?? this.declared(sites, o.within);
      const authored = span?.line ? place(span.line, span.column ?? 1) : undefined;
      acts.push({ name: o.name, within, ...span ? { span } : {}, ...authored ? { authored } : {},
        ...own.has(o.name) ? { to: { installation: module.id, declaration: o.name } } : {} });
    });
    return { acts };
  }
  private static declared(sites: Sites | undefined, within: SymbolOccurrence['within']): SiteSpan | undefined {
    if (!sites || 'fact' in within) { return undefined; }
    const d = sites.declared.find(s => s.namespace === within.namespace && s.name === within.name);
    return d ? sites.spans[d.span] : undefined;
  }
  // Where a reference is written, as an error says it: the script's line, else the file's, else the Kyr's.
  static where(r: ActionReference): string {
    const a = r.authored, s = r.span;
    return a ? `${a.file}:${a.line}:${a.column}` : s?.line ? `${r.file ?? 'Line'}${r.file ? `:${s.line}:${s.column ?? 1}`
      : ` ${s.line}, col ${s.column ?? 1}`}` : r.file ?? r.within;
  }
}
