import type * as ohm from 'ohm-js';
import type { Module, Predicate } from './module';
import type { World } from './world';
import { ObservationText } from './observation-text';
import { Chapters } from './chapters';
import { Promises } from './promises';
import { Occasions } from './occasions';
import { Situations } from './situations';
import { Stagings } from './stagings';
import { Durings } from './during';
import { MacroUses } from './macro-uses';
import { EndingOrder } from './ending-order';

type Node = ohm.Node;
// over: the endings this one is reached before, where both hold (see EndingOrder).
// also: what it tells besides, each where more holds as it is reached (see lowerAlso).
export interface EndingAlso { when: Predicate; text: string }
export interface EndingSpec { id: string; title: string; when: Predicate; text: string; over?: string[];
  also?: EndingAlso[] }

// An ending closes the book: `Ending sealed "The Re-Sealing" when sealed(heart) "epilogue".` The first whose condition
// holds is reached, its epilogue told as it happens, and play stops, the page closing on its title and epilogue
// (Thrume F12, The Patient Star's 28, the Road's F19 and F23: four endings each, written as relations and an epilogue
// observation, with play carrying on after). It is an entity of the kind `ending` and a rule that reaches it once: the
// first of its module's endings to hold, for each installation has its own `concluded`. A module installed into a world
// already under way (a country beyond a march: InstalledModule.chapter) closes only its own chapter: its epilogue is
// told as it happens, and the world goes on (What Tessary Owes, the authoring-friction report). Of two that hold at
// once, the one written first is reached, unless the other is said to be over it (see EndingOrder).
export class Endings {
  // A chapter is written as an ending is, and opens as an ending closes (see Chapters); a promise is kept or broken as
  // one does (see Promises).
  static readonly actions = { Ending: Endings.parse, EndingTail: Endings.tail, EndingOver: Endings.over,
    EndingWords: Endings.words, EndingAlso: Endings.besides, EndingWhen: Endings.when,
    ...Chapters.actions, ...Promises.actions, ...Occasions.actions,
    ...Situations.actions, ...Stagings.actions, ...Durings.actions, ...MacroUses.actions };
  static parse(_ending: Node, id: Node, title: Node, tail: Node) {
    return { field: 'ending', value: { id: id.sourceString, title: Endings.ast(title) as string,
      ...Endings.ast(tail) as Omit<EndingSpec, 'id' | 'title'> } };
  }
  // `over a, b` before its condition: the endings this one is reached before, where both hold.
  static tail(over: Node, _when: Node, when: Node, words: Node) {
    return { ...over.children.length ? { over: Endings.ast(over.children[0]!) as string[] } : {},
      when: Endings.ast(when) as Predicate, ...Endings.ast(words) as { text: string; also?: EndingAlso[] } };
  }
  static words(text: Node, also: Node, _dot: Node) {
    const besides = also.children.map(a => Endings.ast(a) as EndingAlso);
    return { text: Endings.ast(text) as string, ...besides.length ? { also: besides } : {} };
  }
  static besides(_also: Node, _when: Node, when: Node, text: Node): EndingAlso {
    return { when: Endings.ast(when) as Predicate, text: Endings.ast(text) as string };
  }
  static over(_over: Node, ids: Node): string[] { return ids.asIteration().children.map(c => c.sourceString); }
  // Once a file's endings are all written, each said to be over others holds them back (see EndingOrder.rank).
  static rank(module: Module, fields: readonly { field: string; value: unknown }[]) {
    EndingOrder.rank(module, fields.filter(f => f.field === 'ending').map(f => f.value as EndingSpec));
  }
  static when(_when: Node, when: Node, text: Node, _dot: Node) {
    return { when: Endings.ast(when) as Predicate, text: Endings.ast(text) as string };
  }
  private static ast(node: Node): unknown { return (node as unknown as { ast(): unknown }).ast(); }
  static readonly concluded = 'concluded';
  static readonly concludedAt = 'concludedAt';
  static lower(module: Module, e: EndingSpec) {
    module.entities.push({ id: e.id, type: 'ending', name: e.title });
    if (!module.relations.some(r => r.name === Endings.concluded)) {
      module.relations.push({ name: Endings.concluded, types: [], exclusive: false });
    }
    const concluded = { kind: 'call' as const, name: Endings.concluded, args: [] };
    // It settles: it reads the world as its watch leaves it, wherever its file stands among the module's (the Light on
    // Scarth Holm's crossing, raised to a scene and so written after its endings, came a watch after them: OR-8614).
    (module.rules ??= []).push({ id: e.id, say: e.text, settles: true, when: { kind: 'and', left: e.when,
      right: { kind: 'not', value: concluded } },
    effects: [{ kind: 'assert', call: { kind: 'call', name: 'reached', args: [e.id] } },
      { kind: 'assert', call: concluded }] });
    if (e.also?.length) { this.lowerAlso(module, e, e.also); }
  }
  // What an ending tells besides (`also when barnPaid(party) "…"`): how a life came to it, told after its own words in
  // the order written, each where it holds in the watch the ending is reached in and never after (five adventures'
  // authors wrote an ending of its own for each, or a ladder of rules before it: OR-405, OR-421, OR-1115, OR-12860).
  private static lowerAlso(module: Module, e: EndingSpec, also: readonly EndingAlso[]) {
    const now = this.call('watch', 'clock'), at = this.call(Endings.concludedAt);
    if (!module.measures.some(m => m.name === Endings.concludedAt)) {
      module.measures.push({ name: Endings.concludedAt, types: [], exclusive: false });
    }
    module.rules!.find(r => r.id === e.id)!.effects.push({ kind: 'set', call: at, value: now });
    for (const [i, a] of also.entries()) {
      const id = Endings.also(e.id, i), told = this.call(`${id}_once`);
      module.relations.push({ name: told.name, types: [], exclusive: false, private: true });
      const asked: Predicate[] = [this.call('reached', e.id), { kind: 'compare', operator: '==', left: at, right: now },
        a.when, { kind: 'not', value: told }];
      module.rules!.push({ id, say: a.text, settles: true, effects: [{ kind: 'assert', call: told }],
        when: asked.reduce((left, right) => ({ kind: 'and', left, right })) });
    }
  }
  private static call(name: string, ...args: string[]) { return { kind: 'call' as const, name, args }; }
  // What an ending tells besides is a rule of its own, by the ending's id and its place among them.
  static also(id: string, at: number): string { return `${id}_also_${at + 1}`; }
  static tellsBesides(rule: { id: string; settles?: boolean }): boolean {
    return !!rule.settles && /_also_\d+$/.test(rule.id);
  }
  static besidesOf(id: string, endings: ReadonlySet<string>): boolean {
    const of = /^(.*)_also_\d+$/.exec(id)?.[1];
    return of !== undefined && endings.has(of);
  }
  // The ending the world has come to, as the page closes on it: one of a module the campaign was made of, not of a
  // chapter installed into it as it went on (each installation by its id, and whether it was one: the runtime's
  // InstalledModule).
  static reached(world: World, installations: readonly { id: string; chapter?: boolean }[] = []):
    { title: string; lines: string[] } | undefined {
    const come = world.relates('reached') ? world.related('reached') : [];
    const id = come.map(r => r.args[0]!).find(e => !installations.some(m => m.chapter && e.startsWith(`${m.id}__`)));
    if (!id) { return undefined; }
    const rule = world.module.rules?.find(r => r.id === id), say = rule?.say;
    const title = world.module.entities.find(e => e.id === id)?.name ?? id;
    // Said of whom it was reached by, where its condition names them ("?g leaves rich" was printed: the
    // architecture review's A17).
    const asked = rule?.when.kind === 'and' ? rule.when.left : undefined;
    const binding = asked && say && ObservationText.variables(say).length
      ? world.solve(asked, {}).next().value ?? {} : {};
    // And what it told besides, as it was reached.
    const besides = (world.module.rules ?? []).filter(r => r.say && Endings.besidesOf(r.id, new Set([id]))
      && world.test({ kind: 'call', name: `${r.id}_once`, args: [] })).map(r => ObservationText.render(r.say!, world, true));
    return { title, lines: [...say ? [ObservationText.render(say, world, true, binding)] : [], ...besides] };
  }
}
