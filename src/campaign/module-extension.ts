import type { Module, Predicate } from 'kyr-lang';
import type { ModuleDraft } from './module-namespace';
import type { BundleRequest } from './module-bundle';
import type { InstalledModule } from './definition';
import { HostNames } from './host-names';
import { LentNames } from './lent-names';

// A module installed as a part of another already installed (a request `under` it): compiled against its host's
// declarations, named under the host's namespace and drawn on the host's random identity, so that every id it
// declares and every draw it makes is what it would have been had its files been the host's own (a region's
// company.kyr, written for whoever comes, installed after a country written for no one: OR-4544). Its dice settled as
// it is instantiated begin the host's stream afresh: the same as the host's own only where the host settles none
// before them, as no drawn country does (test/small/module-extension).
// What the host declares is given to it as a header, its names as the host's own files wrote them. Nothing of the
// header is the extension's: what compiling it with the header derived of the header's own (a passage's escort, a
// place's facts, the worth the engine declares of a kind) is the host's already, and is taken out again.
export class ModuleExtension {
  // The installed module a part is installed under (request.under), and the campaign's module it joins; none for a
  // module installed as its own.
  static of(request: BundleRequest, options: { installed?: InstalledModule[]; host?: Module }) {
    if (!request.under) { return undefined; }
    const record = options.installed?.find(m => m.id === request.under);
    if (!record || !options.host) { throw new Error(`${request.id} is a part of ${request.under}, installed after it`); }
    return { record, module: options.host };
  }
  // A draft as compiled: the dice its lines settled, and, for a part, what it declares itself, each by the name the
  // installation gave it (the namespace maps the compiled entities one for one, in order); its header is taken out as
  // it joins its host (strip). A part whose dice would follow its host's, as one module's would have, is refused.
  static drafted(draft: ModuleDraft, at: { host?: { record: InstalledModule }; rolled: number; compiled: Module;
    own: Module; request: BundleRequest }) {
    if (at.rolled) { draft.rolled = at.rolled; }
    if (!at.host) { return; }
    if (at.host.record.rolled && at.rolled) {
      throw new Error(`${at.request.id} settles dice after ${draft.id} has: as one of its files it would draw otherwise`);
    }
    const local = new Set(at.own.entities.map(e => e.id)), named = draft.instance.module.entities;
    draft.own = new Set(at.compiled.entities.flatMap((e, i) => local.has(e.id) ? [named[i]!.id] : []));
    draft.part = at.request.id;
    if (at.request.whole) { draft.whole = true; }
  }
  // Whose gold a draft's own first facts set (Initially Set quantity(x, gold)): of a whole, the head's people it gives
  // a purse (ModuleInstallations.populate).
  static purses(draft: ModuleDraft): Set<string> {
    return new Set(draft.instance.module.initial.filter(c => c.call.name === 'quantity' && c.call.args[1] === 'gold')
      .map(c => c.call.args[0]!));
  }
  // The header an extension is compiled against: the host's own entities, kinds, relations, measures and queries,
  // named as its files named them. Never what the extension declares itself (a global it completes: the company the
  // country stood in for; what two files of one module may both declare, alike), nor the host's copy of what the shared
  // rules declare, which the extension has of its own (named as the host's is); nor anyone else's (another
  // installation's, the canon's), which the host's own files did not have to be compiled with.
  // globals: what the extension names by the world's own names (party), which it is given where it declares none.
  // lean: only what it names, and what that needs, the world's among it (LentNames).
  static header(host: Module, scope: string, own: Module, at: { rules: Module; globals: readonly string[];
    lean?: true }): { module: Module; declared: string[]; lent?: ReadonlySet<string> } {
    if (at.lean) {
      const { lists, lent } = LentNames.header(host, scope, own, at);
      return { module: this.under(lists, own), declared: lists.entities.map(e => e.id), lent };
    }
    // An entity may share a name with a relation. Merrow's galleries are "inside", also the
    // belongings relation. Dropping that place from the header left every room without its parent.
    const local = new HostNames(scope), apart = new Set([...this.names(at.rules), ...this.names(own)]);
    const taken = { local, apart, global: new Set(at.globals) };
    const entities = { ...taken, apart: new Set([...at.rules.entities, ...own.entities].map(e => e.id)) };
    const header = local.of({ kinds: this.ours(host.kinds, taken, k => k),
      entities: this.ours(host.entities, entities, e => e.id), relations: this.ours(host.relations, taken, f => f.name),
      measures: this.ours(host.measures, taken, f => f.name), queries: this.ours(host.queries, taken, q => q.name) });
    return { module: this.under(header, own), declared: header.entities.map(e => e.id) };
  }
  private static under(header: Pick<Module, 'kinds' | 'entities' | 'relations' | 'measures' | 'queries'>, own: Module): Module {
    return { ...own, kinds: [...header.kinds, ...own.kinds], entities: [...header.entities, ...own.entities],
      relations: [...header.relations, ...own.relations], measures: [...header.measures, ...own.measures],
      queries: [...header.queries, ...own.queries] };
  }
  private static names(m: Module): string[] {
    return [...m.kinds, ...[...m.relations, ...m.measures, ...m.queries].map(f => f.name)];
  }
  // The host's own of a list (or a global the extension names), but for what the extension has apart.
  private static ours<T>(list: T[], at: { local: HostNames; apart: Set<string>; global: Set<string> },
    name: (x: T) => string): T[] {
    return list.filter(x => (at.local.owns(name(x)) || at.global.has(name(x)))
      && !at.apart.has(at.local.name(name(x))));
  }
  // The extension's own, its header taken out again as it joins its host: what it declares, and what was made of that;
  // nothing the host has already (named alike as installed). A change is the host's when the host makes the same one
  // and it names nothing the extension declares (what the engine declared of the host's kinds, again: Overlays). Its
  // kinds, relations, measures and queries are joined as any installation's are, once each.
  static strip(draft: ModuleDraft, host: Module, own: ReadonlySet<string>): void {
    const m = draft.instance.module, entities = this.ids(host.entities, e => e.id);
    const actions = this.ids(host.actions, a => a.id), rules = this.ids(host.rules, r => r.id);
    const observations = this.ids(host.observations, o => o.id), objectives = this.ids(host.objectives, o => o.id);
    const pursuits = this.ids(host.pursuits, p => `${p.actor}\u0000${p.id}`);
    const semantic = this.ids(host.semantic, r => r.id), initial = this.ids(host.initial, c => JSON.stringify(c));
    // What both declare alike (a thing's state, declared by each file that names it) is declared once, as it was.
    const declared = new Map(host.entities.map(e => [e.id, JSON.stringify(e)]));
    m.entities = m.entities.filter(e => !entities.has(e.id)
      || (own.has(e.id) && declared.get(e.id) !== JSON.stringify(e)));
    // A whole's, all its own: what its head made alike is the head's already, and the world since may have moved it.
    m.initial = m.initial.filter(c => !initial.has(JSON.stringify(c))
      || (!draft.whole && c.call.args.some(a => own.has(a))));
    m.actions = m.actions.filter(a => !actions.has(a.id));
    if (m.rules) { m.rules = m.rules.filter(r => !rules.has(r.id)); }
    if (m.observations) { m.observations = m.observations.filter(o => !observations.has(o.id)); }
    if (m.objectives) { m.objectives = m.objectives.filter(o => !objectives.has(o.id)); }
    if (m.pursuits) { m.pursuits = m.pursuits.filter(p => !pursuits.has(`${p.actor}\u0000${p.id}`)); }
    if (m.semantic) { m.semantic = m.semantic.filter(r => !semantic.has(r.id)); }
    if (m.seen) {
      m.seen = Object.fromEntries(Object.entries(m.seen).filter(([id]) => own.has(id) || !entities.has(id)));
    }
    draft.instance.campaign!.schemas = m.actions;
  }
  // Lines told instead of others (Superseded) where those are its host's, lowered as the host's files' were: the other
  // waits on its not holding. One instead of no line is refused, as within a module.
  static superseding<T extends { id: string; when: Predicate; instead?: string }>(base: T[], incoming: T[]): T[] {
    if (!incoming.some(o => o.instead)) { return [...base, ...incoming]; }
    const at = new Map(base.map((o, i) => [o.id, i])), out = [...base];
    for (const o of incoming.filter(x => x.instead)) {
      const i = at.get(o.instead!);
      if (i === undefined) { throw new Error(`Observe ${o.id} is instead of ${o.instead}, which is no observation`); }
      out[i] = { ...out[i]!, when: { kind: 'and', left: out[i]!.when, right: { kind: 'not', value: o.when } } };
    }
    return [...out, ...incoming.map(({ instead: _, ...o }) => o as T)];
  }
  private static ids<T>(list: T[] | undefined, id: (x: T) => string): Set<string> { return new Set(list?.map(id)); }
}
