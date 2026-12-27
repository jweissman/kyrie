import { type Module, ModuleLine, type Operator } from 'kyr-lang';
import { ActionSchemas } from './action-schemas';

// What Operators looks up by id (the labels its acts are named by, and its schemas; an entity's type and order are
// EntityIndex's), made over a module; and, for a module joined from the one the tables before were made over (an
// installation's join, which only appends: ModuleLine.added), carried from those with what the join appended read
// alone. A placement taken up made them again over the world's ten thousand entities for every module it joined
// (OR-6681: 15 ms each, three in a1's way to the tower, the catch-up's planner asking each). A placement held back is
// set where the world whole holds it, among what was there and not after it (JoinOrder): its acts are walked in their
// new order, and what it brought is read alone wherever it stands (OR-12075: 20 to 33 ms whole, 14 to 17 carried, as a
// new life's stories are taken up; 18 to 23 and 7 to 11 on a way that takes something up). Made whole wherever the
// lists have lost something the tables were made over, or where a label read before names something the join could add
// (its {ref} unresolved then).
type Lists = readonly [Module['entities'], Module['initial'], Operator[]];

export class OperatorTables {
  readonly labels: Map<string, string>; readonly schemas: Map<string, Operator>;
  private constructor(tables: Pick<OperatorTables, 'labels' | 'schemas'>,
    private readonly over: { lists: Lists; n: number[]; unresolved: boolean }, readonly carried = false) {
    this.labels = tables.labels; this.schemas = tables.schemas;
  }
  // Turned off, every table is made whole (the specs' oracle: test/small/operator-tables).
  static carrying = true;
  static of(module: Module, from?: OperatorTables): OperatorTables {
    return (this.carrying && from && this.carried(module, from)) || this.whole(module);
  }
  private static whole(module: Module): OperatorTables {
    const { labels, unresolved } = ActionSchemas.labelled(module.entities, module.initial);
    for (const action of module.actions) { ActionSchemas.checkLabels(action, labels); }
    return new OperatorTables({ labels, schemas: new Map(module.actions.map(a => [a.id, a])) },
      this.over(module, unresolved));
  }
  // Those before, extended by what the join appended; undefined where they cannot be.
  private static carried(module: Module, from: OperatorTables): OperatorTables | undefined {
    const was = from.over;
    if (was.unresolved) { return undefined; }
    const [entities, initial, actions] = this.lists(module)
      .map((is, i) => was.lists[i]!.length < was.n[i]! ? undefined
        : ModuleLine.brought<unknown>(was.lists[i]!.slice(0, was.n[i]), is)) as
      [Module['entities'] | undefined, Module['initial'] | undefined, Operator[] | undefined];
    if (!entities || !initial || !actions || entities.some(e => from.labels.has(e.id))) { return undefined; }
    const { labels, unresolved } = ActionSchemas.labelled(entities, initial, new Map(from.labels));
    for (const action of actions) { ActionSchemas.checkLabels(action, labels); }
    const schemas = new Map(module.actions.map(a => [a.id, a]));
    return new OperatorTables({ labels, schemas }, this.over(module, unresolved), true);
  }
  private static lists(module: Module): Lists { return [module.entities, module.initial, module.actions]; }
  private static over(module: Module, unresolved: boolean) {
    const lists = this.lists(module);
    return { lists, n: lists.map(l => l.length), unresolved };
  }
}
