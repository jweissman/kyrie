import { type Instance, ModuleWriter } from 'kyr-lang';

// What is read of something's being looked at, or of a place's being searched: which, and whether of any at all.
interface Read { of: Set<string>; any: boolean }
// What a close look can find (the owner, 6 November: "Look closely" offered where it could only say a thing is what
// it seems, on a page of its own, broke the scene for nothing). A thing answers a look when anything in the world reads
// its being looked at (`tried(it, looking)` in a rule, an observation, an act or a query); where something reads any
// thing's being looked at, every thing does. A thing's states and what it holds no longer answer a look of themselves
// (the owner's own play, 7 November: Look… had "never shown anything but 'it is what it seems'"; a ditched cart, a
// barred lockup door and a playbill each offered a close look that found nothing, since what a state is is told with
// the place, and nothing in a hold is seen by looking at it shut).
export class LookAnswers {
  // A module says it of the things it reads the looking of, its own or another's (the relation has two places, so an
  // imported thing may be given it).
  static declare(draft: { instance: Instance }) {
    const { module } = draft.instance;
    if (!module.relations.some(r => r.name === 'answers')) { return; }
    const looked: Read = { of: new Set(), any: false }, searched: Read = { of: new Set(), any: false };
    for (const { node, own } of LookAnswers.definitions(module)) { LookAnswers.reads(node, own, { looked, searched }); }
    LookAnswers.searches(module, searched);
    const suits = module.initial.filter(c => c.kind === 'assert' && LookAnswers.is(c.call.name, 'suits')
      && LookAnswers.is(c.call.args[1] ?? '', 'looking')).map(c => c.call.args[0]!);
    for (const thing of new Set([...suits, ...looked.of])) {
      if (looked.any || looked.of.has(thing)) {
        module.initial.push({ kind: 'assert', call: ModuleWriter.call('answers', thing, LookAnswers.verb(module, 'looking')) });
      }
    }
  }
  // Where a search can find something (the owner, 6 November: offered everywhere, it found nothing out of doors):
  // a place something reads the searching of; anywhere, where something reads a search of any place. Indoors a search
  // is offered as before.
  private static searches(module: Instance['module'], read: Read) {
    if (read.any) { module.initial.push({ kind: 'assert', call: ModuleWriter.call('searchedAnywhere') }); }
    for (const place of read.of) {
      module.initial.push({ kind: 'assert', call: ModuleWriter.call('answers', place, LookAnswers.verb(module, 'rummaging')) });
    }
  }
  // Every definition that may read a fact, each with the names it binds as parameters (an act's `site` is no place).
  private static definitions(module: Instance['module']): { node: unknown; own: Set<string> }[] {
    return [...[...module.rules ?? [], ...module.observations ?? []].map(node => ({ node, own: new Set<string>() })),
      ...module.actions.map(a => ({ node: a, own: new Set((a.parameters ?? []).map(p => p.name)) })),
      ...module.queries.map(q => ({ node: q, own: new Set(q.parameters.map(p => p.name)) }))];
  }
  // A verb by whatever name the rules were installed under (rules__looking).
  private static verb(module: Instance['module'], bare: string): string {
    return module.entities.find(e => e.type === 'verb' && LookAnswers.is(e.id, bare))?.id ?? bare;
  }
  private static is(name: string, bare: string): boolean { return name === bare || name.endsWith(`__${bare}`); }
  // Every `tried(x, looking)` anywhere in a definition, and every `searched(_, x)`: its thing or place, or that any is
  // read where x is a variable. Both in one going over: a world's every definition had been gone through twice, with a
  // copy made at each node, a fiftieth of a new world's start.
  private static reads(node: unknown, own: ReadonlySet<string>, read: { looked: Read; searched: Read }) {
    if (!node || typeof node !== 'object') { return; }
    if (Array.isArray(node)) {
      for (const n of node) { LookAnswers.reads(n, own, read); }
      return;
    }
    const call = node as { kind?: string; name?: string; args?: string[] };
    if (call.kind === 'call' && call.name && call.args?.length === 2) {
      const [x, y] = call.args as [string, string];
      if (LookAnswers.is(call.name, 'tried') && (LookAnswers.is(y, 'looking') || y.startsWith('?'))) {
        LookAnswers.note(x, own, read.looked);
      } else if (LookAnswers.is(call.name, 'searched')) { LookAnswers.note(y, own, read.searched); }
    }
    for (const key in node) { LookAnswers.reads((node as Record<string, unknown>)[key], own, read); }
  }
  private static note(name: string, own: ReadonlySet<string>, read: Read) {
    if (!name || own.has(name)) { return; }
    if (name.startsWith('?')) { read.any = true; } else { read.of.add(name); }
  }
}
