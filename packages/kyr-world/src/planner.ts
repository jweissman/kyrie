import { EntityIndex, World, type Entity, type PlaceKind, type Predicate, type WorldSchema } from 'kyr-lang';
import { Binder } from '../../../src/world/compose/binder';
import type { Ledger } from '../../../src/world/compose/ledger';
import type { SlotSpec } from '../../../src/world/compose/kit';
import { Trace } from '../../../src/world/compose/trace';
import { Structure } from './structure';
import { WorldOps, type WorldOp, type WorldStep } from './world-ops';

// SPIKE. A structure as templates with slots, filled from weighted tables: a building of levels, a level of rooms, a
// room of closets, as deep as its templates go and its budget allows.
export interface Row { template: string; weight: number }
export interface Slot {
  id: string; of: string | Row[]; required?: true;
  // How many times it may be filled: each filling named by its number, each beyond the least on its own keyed chance.
  least?: number; most?: number; chance?: number;
  // How what fills it is joined: through an opening in a wall shared with a room bound by `host` (the place it is a slot
  // of, where none is said); by a stair to one.
  join?: { by: 'opening' | 'stair'; host?: SlotSpec; way: string };
}
export interface Template { kind: PlaceKind; names: string[]; ways?: number; storey?: number; slots?: Slot[] }
export interface Budget { places: number; depth: number }
export interface Plan {
  id: string; seed: string; root: string; templates: Record<string, Template>; budget: Budget;
  // Where it stands: the place it lies within, and the place its entrance opens on, where the world has them.
  within?: string; from?: string;
}
// One more filling of a slot of something built already.
export interface Addition { at: string; slot: string; named: string }
export interface Unresolved { slot: string; why: string }
export interface Built { world: World; ops: WorldOp[]; step?: WorldStep; trace: Trace; unresolved: Unresolved[]; ok: boolean }

interface Draft { world: World; ops: WorldOp[]; places: number }

export class Planner {
  private readonly trace = new Trace();
  private readonly unresolved: Unresolved[] = [];
  private draft: Draft;
  private constructor(private readonly plan: Plan, world: World) { this.draft = { world, ops: [], places: 0 }; }

  static assemble(schema: WorldSchema, plan: Plan): Built {
    return this.within(new World(Structure.among(schema) as World['module']), plan);
  }
  // The same, in a world that stands already.
  static within(world: World, plan: Plan): Built {
    const p = new Planner(plan, this.structured(world)), start = p.draft.world;
    const root = p.realise(plan.root, plan.id, { depth: 0, ...plan.within ? { parent: plan.within } : {} });
    if (typeof root === 'string') { return p.failed(world, plan.id, root); }
    p.enter(plan.id, plan.from);
    return p.built(start);
  }
  // One more thing in a structure built: the same templates, keys, binder and trace; an ordinary step of its world.
  static elaborate(world: World, plan: Plan, add: Addition): Built {
    const p = new Planner(plan, this.structured(world)), start = p.draft.world, made = start.one('made_of', add.at)?.slice('template_'.length);
    const slot = made && plan.templates[made]?.slots?.find(s => s.id === add.slot);
    if (!slot) { return p.failed(world, add.at, `${add.at} has no slot ${add.slot}`); }
    const why = p.fill(slot, add.named, { parent: add.at, depth: add.at.split('__').length });
    return why ? p.failed(world, `${add.at}__${add.named}`, why) : p.built(start);
  }
  private static structured(world: World): World {
    const schema = Structure.among(world.module);
    return schema === world.module ? world : world.withModule(schema as World['module']);
  }
  private built(start: World): Built {
    // The facts were made as they were chosen (each choice reads them); its things join the world once, together.
    const { world, step } = WorldOps.apply(start, this.draft.ops);
    return { world, step, ops: this.draft.ops, trace: this.trace, unresolved: this.unresolved, ok: true };
  }
  private failed(world: World, step: string, reason: string): Built {
    this.trace.add({ step, kind: 'refused', reason });
    return { world, ops: [], trace: this.trace, unresolved: [...this.unresolved, { slot: step, why: reason }], ok: false };
  }

  // A template made into a place, and every slot of it filled; or why it cannot be.
  private realise(template: string, id: string, at: { parent?: string; depth: number }): Entity | string {
    const t = this.plan.templates[template], { budget } = this.plan;
    if (!t) { return `no template ${template}`; }
    if (at.depth > budget.depth) { return `deeper than ${budget.depth}`; }
    if (this.draft.places >= budget.places) { return `past its budget of ${budget.places} places`; }
    this.draft.places++;
    this.trace.add({ step: id, kind: 'request', kit: template, fixed: {} });
    const name = this.first(t.names.map(n => ({ value: n, weight: 1 })), id, 'name')[0]!;
    const entity: Entity = { id, type: 'place', name, space: { kind: t.kind, ...at.parent ? { parent: at.parent } : {} } };
    this.draft.ops.push({ op: 'introduce', entity });
    this.assert(id, 'made_of', id, this.word('template', template));
    if (t.ways) { this.set(id, 'spare', id, t.ways); }
    if (t.storey !== undefined) { this.set(id, 'storey', id, t.storey); }
    for (const slot of t.slots ?? []) {
      const least = slot.least ?? (slot.required ? 1 : 0), most = slot.most ?? 1;
      for (let n = 1; n <= most; n++) {
        const named = most === 1 ? slot.id : `${slot.id}${n}`;
        if (n > least && Planner.chance(this.plan.seed, id, named) >= (slot.chance ?? 0.5)) { continue; }
        const why = this.fill(slot, named, { parent: id, depth: at.depth + 1 });
        if (why && n <= least) { return `${named}: ${why}`; }
        if (why) { this.unresolved.push({ slot: `${id}__${named}`, why }); }
      }
    }
    return entity;
  }
  // A slot filled once: each template its table offers tried in its keyed order, its place joined to what stands; or
  // the last reason none would do, the draft left as it was.
  private fill(slot: Slot, named: string, at: { parent: string; depth: number }): string | undefined {
    const id = `${at.parent}__${named}`;
    if (this.draft.world.related('fills').some(f => f.args[1] === at.parent && f.args[2] === `slot_${named}`)) { return 'filled already'; }
    const rows = typeof slot.of === 'string' ? [{ template: slot.of, weight: 1 }] : slot.of;
    let why = 'nothing to fill it with';
    for (const template of this.first(rows.map(r => ({ value: r.template, weight: r.weight })), id, 'of')) {
      const before = { ...this.draft, ops: [...this.draft.ops] };
      // Bound before it is made: what hosts it is chosen among what stands without it.
      const host = slot.join && (slot.join.host ? this.host(slot.join.host, id, at.parent) : { bound: at.parent });
      const made = host && 'refused' in host ? host.refused : this.realise(template, id, at);
      this.trace.add({ step: id, kind: 'proposal', dimension: slot.id, key: template, fixed: rows.length === 1,
        ...typeof made === 'string' ? { failed: made } : {} });
      if (typeof made !== 'string') {
        this.assert(id, 'fills', id, at.parent, this.word('slot', named));
        if (host && 'bound' in host) { this.join(id, host.bound, slot.join!); }
        return undefined;
      }
      why = made; this.draft = before;
    }
    return why;
  }
  // The room a new one is joined to: the composer's own binder, asked of the world as built so far.
  private host(spec: SlotSpec, step: string, parent: string): { bound: string } | { refused: string } {
    const world = this.draft.world, asked = { solve: (p: Predicate, b: Record<string, string>) => [...world.solve(p, b)],
      test: (p: Predicate, b: Record<string, string>) => world.test(p, b) } as unknown as Ledger;
    const found = new Binder(asked, this.trace).bind({ host: spec }, { fixed: {}, step, seed: this.plan.seed,
      given: { '?parent': parent } });
    return 'refused' in found ? found : { bound: found.bindings.host! };
  }
  // Two places joined: through an opening in the wall they share, or by a stair between storeys.
  private join(id: string, host: string, { by, way }: NonNullable<Slot['join']>) {
    // A stair joins the level's own landing, where what was made is a level.
    const end = by === 'stair' ? this.landing(id) : id, passage = `${id}__way`;
    if (by === 'stair') {
      this.draft.ops.push({ op: 'introduce', entity: { id: passage, type: 'passage', name: way } });
      this.assert(id, 'connects', passage, host, end); this.assert(id, 'connects', passage, end, host);
      this.assert(id, 'stair', passage);
    } else { this.opened(id, passage, way, host, end); }
    for (const side of [host, end]) { this.set(id, 'spare', side, this.draft.world.number(Structure.call('spare', side)) - 1); }
  }
  private landing(level: string): string {
    return this.draft.world.related('fills').find(f => f.args[1] === level)!.args[0]!;
  }
  // Its entrance, the first room made; and the front door, in its outer wall, where something stands outside.
  private enter(root: string, from?: string) {
    const inside = this.draft.ops.flatMap(o => o.op === 'introduce' && o.entity.space?.kind === 'room' ? [o.entity.id] : [])[0]!;
    this.assert(root, 'entrance', root, inside);
    if (from) { this.opened(root, `${root}__door`, 'the front door', from, inside); }
  }
  // A way through an opening in the wall two places share.
  private opened(step: string, passage: string, name: string, a: string, b: string) {
    const wall = `${passage}__wall`;
    this.draft.ops.push({ op: 'introduce', entity: { id: passage, type: 'passage', name } },
      { op: 'introduce', entity: { id: wall, type: 'boundary', name: 'a wall' } });
    this.assert(step, 'connects', passage, a, b); this.assert(step, 'connects', passage, b, a);
    this.assert(step, 'wall', wall, a, b); this.assert(step, 'opening', passage, wall);
  }

  // A template's or a slot's name as the thing a fact can name, introduced the first time the world hears of it.
  private word(type: 'template' | 'slot', name: string): string {
    const id = `${type}_${name}`, had = EntityIndex.of(this.draft.world.module.entities).byId.has(id)
      || this.draft.ops.some(o => o.op === 'introduce' && o.entity.id === id);
    if (!had) { this.draft.ops.push({ op: 'introduce', entity: { id, type, name } }); }
    return id;
  }
  private assert(step: string, name: string, ...args: string[]) {
    this.trace.add({ step, kind: 'commit', fact: `${name}(${args.join(', ')})` });
    this.change({ kind: 'assert', call: Structure.call(name, ...args) });
  }
  private set(step: string, name: string, of: string, value: number) {
    this.trace.add({ step, kind: 'commit', fact: `${name}(${of}) = ${value}` });
    this.change({ kind: 'set', call: Structure.call(name, of), value: { kind: 'number', value } });
  }
  private change(change: Extract<WorldOp, { op: 'change' }>['change']) {
    this.draft.ops.push({ op: 'change', change }); this.draft.world = this.draft.world.apply([change]);
  }
  // The values in a keyed weighted order: each value's place its own key's, so that a row added to a table moves only
  // what it wins (OR-10361).
  private first(rows: { value: string; weight: number }[], id: string, domain: string): string[] {
    return rows.map(r => ({ v: r.value, at: -Math.log(Planner.chance(this.plan.seed, id, domain, r.value)) / r.weight }))
      .sort((a, b) => a.at - b.at || (a.v < b.v ? -1 : 1)).map(r => r.v);
  }
  static chance(...key: string[]): number { return (World.hash(JSON.stringify(key)) + 1) / 4294967297; }
}
