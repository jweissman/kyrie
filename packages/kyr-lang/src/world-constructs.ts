import { WorldReceipts } from './world-receipts';
import { ItemNames } from './item-names';
import { Makings } from './makings';
import { PlainCopy } from './plain-copy';
import type { Anchor, Call, Change, Module, Predicate } from './module';
import type { VocabularyContext } from './vocabulary';

// kind: what kind of thing it is while in this state, an item's alone (OR-10601); unsaid, its own.
export interface StateSpec { id: string; flags: string[]; text: string; kind?: string }
export interface ChangeSpec {
  id: string; label: string; from: string; to: string; needs?: string[]; after?: string; consumes?: string;
  // Where the change can be made from, when only one side reaches it (a bar on the cellar side of a door).
  at?: string;
  // Made only while this holds, and what is said beside the thing while it does not (see WorldConstructs.withheld).
  when?: Predicate; why?: string;
}
export interface ThingSpec {
  id: string; name: string; type: string; site?: { anchor: 'at' | 'on' | 'inside'; id: string; from?: string };
  states: StateSpec[]; changes: ChangeSpec[]; hurts?: { ability: string; when: string; then: string };
  guards?: string[];
  // Not perceived or reachable until the company knows this fact; holds: things can be put inside it.
  hidden?: string; holds?: boolean;
  // A marvel of the place, its author's word for the uncanny: drawn violet wherever it can be met (see Affordances).
  marvel?: boolean;
  // A wonder (OR-440): whence it comes, how rare it is, what it matters for, and what meeting it by a light tells.
  wonder?: { from: string; rarity: string; for: string[]; text: string };
  // Ways of trying it its author offers besides those its look suits (Tries pushing: a bell can be rung).
  tries?: string[];
  // What it is called while something holds, in place of its name (Known as "the carved wall" until a trap's
  // mechanism is known: CB-19's UNT-109).
  known?: { name: string; when: Predicate }[];
}
export interface PassageSpec {
  id: string; name: string; sides: [string, string]; oneWay: boolean; hidden?: string; needs?: string[];
  // Needed only going one way: into the place `to`, or out of the place `id` (Anchor's from).
  into?: { needs: string[]; to?: string; kind?: string; id?: string };
  kind?: string; ticks?: number; minutes?: number;
  // Which side its second place lies on from its first, where the way itself says one (Entity.runs).
  runs?: string;
  // Crossed only while this holds, and how the way looks while it does not.
  openings?: { when: Predicate; shut?: string }[];
}
export interface EventSpec {
  id: string; anchor?: { kind: Anchor; id: string }; when: Predicate; text: string; effects: Change[]; teaches?: string;
  by?: string; lines?: import('./module').EventLine[];
}

// First-class world declarations lowered into ordinary entities, facts, observations and rules. The runtime
// keeps one execution model; these constructs only remove bookkeeping the author used to write by hand.
export class WorldConstructs {
  private static assert(module: Module, name: string, ...args: string[]) {
    module.initial.push({ kind: 'assert', call: { kind: 'call', name, args } });
  }
  private static entity(module: Module, id: string, type: string, name: string) {
    if (!module.entities.some(e => e.id === id)) { module.entities.push({ id, type, name }); }
  }
  // A kind of the catalog a module gives or spends (`Give lantern to actor.`) is a kind it names, as an Item of it
  // would name it: given by kind, it had been no entity of the module's, and refused (the owner's town quests,
  // 3 November, paying in lanterns and draughts).
  static given(context: VocabularyContext, module: Module) {
    const changes = [...module.initial, ...module.actions.flatMap(a => [...a.success, ...a.failure]),
      ...(module.rules ?? []).flatMap(r => r.effects)];
    const kinds = changes.filter(x => ['assert', 'increase'].includes(x.kind)
      && ['handed', 'usesUp', 'gifts'].includes(x.call.name)).map(c => c.call.args[c.call.name === 'usesUp' ? 1 : 0]!);
    // And one a condition asks the company to hold (holding(actor, candle)): refused unless the module declared an item
    // of the kind (the Book of Faces' BOF-17).
    const held = new Set<string>();
    this.holding([module.actions, module.rules ?? [], module.queries], held);
    // And one a fact names where its relation takes a kind of thing (a recipe's takes(steeped_willow, willow_bark)).
    const typed = new Map(module.relations.map(r => [r.name, r.types]));
    for (const c of [...module.initial, ...Makings.of(module).flatMap(m => m.changes)].filter(x => x.kind === 'assert')) {
      c.call.args.forEach((arg, i) => { if (typed.get(c.call.name)?.[i] === 'itemkind') { held.add(arg); } });
    }
    for (const kind of [...kinds, ...held]) {
      const known = context.kind(kind)?.name;
      if (known && !module.entities.some(e => e.id === kind)) { this.entity(module, kind, 'itemkind', known); }
    }
  }
  // The kinds named as what is held in every holding(…, kind) a part of a module asks, however deep.
  private static holding(part: unknown, held: Set<string>) {
    if (Array.isArray(part)) { for (const p of part) { this.holding(p, held); } return; }
    if (!part || typeof part !== 'object') { return; }
    const call = part as { kind?: string; name?: string; args?: string[] };
    if (call.kind === 'call' && call.name === 'holding' && call.args?.[1]) { held.add(call.args[1]); }
    for (const value of Object.values(part)) { if (value && typeof value === 'object') { this.holding(value, held); } }
  }
  static readonly quick: Record<string, number> = { door: 1, doorway: 1, arch: 1, gate: 1, stair: 2, steps: 2,
    ladder: 2 };
  // The sides a way may run to.
  private static readonly compass = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  static passage(module: Module, p: PassageSpec) {
    if (p.sides[0] === p.sides[1]) { throw new Error(`Passage ${p.id} must join two different places`); }
    if (p.runs && !this.compass.includes(p.runs)) {
      throw new Error(`Passage ${p.id} runs ${p.runs}: say which side (${this.compass.join(', ')})`);
    }
    module.entities.push({ id: p.id, type: 'passage', name: p.name, ...p.runs ? { runs: p.runs } : {} });
    this.assert(module, 'connects', p.id, p.sides[0], p.sides[1]);
    if (!p.oneWay) { this.assert(module, 'connects', p.id, p.sides[1], p.sides[0]); }
    if (p.hidden) { this.assert(module, 'revealedBy', p.id, p.hidden); }
    for (const need of p.needs ?? []) { this.assert(module, 'needs', p.id, need); }
    if (p.into) { this.into(module, p, p.into); }
    const kind = p.kind ?? 'passage';
    if (!this.wayKinds.includes(kind)) { throw new Error(`Unknown passage kind ${kind} for ${p.id}`); }
    this.entity(module, `way_${kind}`, 'waykind', kind);
    this.assert(module, 'passageKind', p.id, `way_${kind}`);
    if (['door', 'gate'].includes(kind)) { this.assert(module, 'doorway', p.id); }
    if (['road', 'bridge', 'ford'].includes(kind)) { this.assert(module, 'roadway', p.id); }
    module.initial.push({ kind: 'set', call: { kind: 'call', name: 'travelTime', args: [p.id] },
      value: { kind: 'number', value: p.ticks ?? 1 } });
    // A door is stepped through in a minute and a stair climbed in two, unless the author says how long it takes.
    const minutes = p.minutes ?? (p.ticks === undefined ? WorldConstructs.quick[kind] : undefined);
    if (minutes) {
      module.initial.push({ kind: 'set', call: { kind: 'call', name: 'travelMinutes', args: [p.id] },
        value: { kind: 'number', value: minutes } });
    }
    if (p.openings?.length) { this.opening(module, p.id, p.openings, p); }
  }
  // A way that needs something going one way only: the stairs down into the Whelm need breath, and a company whose
  // breath had run out could still climb back up. Each such way had been two one-way passages and a rule to lift a
  // drowning company (the Grand Tour's W2, GTR-X08). The need is asked of a company going to that end (equippedInto).
  private static into(module: Module, p: PassageSpec, into: NonNullable<PassageSpec['into']>) {
    const end = into.to ?? p.sides.find(s => s !== into.id);
    if (!end || !p.sides.includes(into.to ?? into.id!)) {
      throw new Error(`Passage ${p.id} needs something going to or from ${into.to ?? into.id}, which is neither end`);
    }
    for (const need of into.needs) { this.assert(module, 'needsInto', p.id, end, need); }
  }
  // A way that opens only while something holds is unopened until the world's rules find that it does, and again
  // whenever it stops holding; while unopened, it is not passable, and looks as the author says, to a company that
  // knows of it (a way hidden until a fact is known is not described shut to one that has never heard of it). Its
  // opening is read again once the rules of the moment have run, wherever they are declared (upkeep).
  // A way open while every one of its clauses holds; shut, it is said in the words of the first that fails (the
  // circus's flap, laced for the show, said the circus had gone on: WPC-05).
  private static opening(module: Module, id: string, openings: { when: Predicate; shut?: string }[],
    { hidden }: { hidden?: string }) {
    this.opens(module, id, openings.map(o => o.when).reduce((left, right) => ({ kind: 'and', left, right })), true);
    this.shut(module, id, openings, { hidden });
  }
  // Its rules, open and shut; asked: that it starts unopened is still to be said (WayLaws gives a way another opening).
  static opens(module: Module, id: string, when: Predicate, asked: boolean) {
    const unopened: Predicate = { kind: 'call', name: 'unopened', args: [id] };
    // Nor does it shut under whoever is crossing it: the sea over the sands had sent a company half across them back
    // onto the flooding sand (Fair Weather's 2, FWR-02). It shuts once they are off it, at either end.
    const crossing: Predicate = { kind: 'not', value: { kind: 'call', name: 'enRoute', args: ['?crosser', id] } };
    if (asked) { this.assert(module, 'unopened', id); }
    (module.rules ??= []).push(
      { id: `${id}__opens`, when: { kind: 'and', left: when, right: unopened },
        effects: [{ kind: 'retract', call: unopened }], upkeep: true },
      { id: `${id}__shuts`, when: { kind: 'and', left: { kind: 'not', value: when },
        right: { kind: 'and', left: { kind: 'not', value: unopened }, right: crossing } },
        effects: [{ kind: 'assert', call: unopened }], upkeep: true });
  }
  // How it looks shut, by the first clause that fails. law: a law's clauses (WayLaws), named apart from the way's own.
  static shut(module: Module, id: string, openings: { when: Predicate; shut?: string }[],
    { hidden, law }: { hidden?: string; law?: boolean }) {
    const unopened: Predicate = { kind: 'call', name: 'unopened', args: [id] };
    const known: Predicate = { kind: 'call', name: 'knows', args: ['party', hidden ?? ''] };
    openings.forEach((o, i) => {
      if (!o.shut) { return; }
      const first = [unopened, { kind: 'not' as const, value: o.when }, ...openings.slice(0, i).map(p => p.when),
        ...hidden ? [known] : []].reduce((left, right) => ({ kind: 'and', left, right }));
      (module.observations ??= []).push({ id: `${id}__shut${law ? '0' : ''}${i ? i + 1 : ''}`, place: id, anchor: 'beside',
        when: openings.length > 1 || law ? first : hidden ? { kind: 'and', left: unopened, right: known } : unopened,
        text: o.shut, aspect: 'feature' });
    });
  }
  // overland: from one stretch of a country's open country into the next (see RegionTracts).
  static readonly wayKinds = ['passage', 'door', 'doorway', 'arch', 'gate', 'stair', 'steps', 'ladder', 'shaft', 'path',
    'track', 'road', 'causeway', 'bridge', 'ford', 'tunnel', 'crawl', 'culvert', 'drift', 'incline', 'ferry', 'climb',
    'portal', 'overland'];
  // An item instance with one name: the authored one, or its catalog kind's name.
  static item(context: VocabularyContext, module: Module,
    i: { id: string; name?: string; kind: string; place?: string; inside?: boolean; hidden?: string; owner?: string }
      & Partial<Pick<ThingSpec, 'states' | 'changes'>>, kindName?: string) {
    if (!kindName) { throw new Error(`Item ${i.id} names a kind missing from the item catalog: ${i.kind}`); }
    module.entities.push({ id: i.id, type: 'item', name: i.name ?? ItemNames.called(kindName) });
    // Its states are seen near it, lying somewhere or carried, and its changes made by whoever reaches it (QTC-A23).
    if (i.states?.length) {
      this.states(context, module, { id: i.id, name: i.name ?? kindName, type: 'item', states: i.states, changes: i.changes ?? [] },
        { kind: 'near', id: i.id });
    }
    this.entity(module, i.kind, 'itemkind', kindName);
    this.assert(module, 'itemKind', i.id, i.states?.[0]?.kind ?? i.kind);
    this.stateKinds(context, module, i);
    if (i.place) { this.assert(module, i.inside ? 'inside' : 'at', i.id, i.place); }
    if (i.hidden) { this.assert(module, 'revealedBy', i.id, i.hidden); }
    // Whose it is: an owner who sees it in the company's hands, not lent, objects (belongings.kyr).
    if (i.owner) { this.assert(module, 'owns', i.owner, i.id); }
  }
  // What kind of thing an item is in each of its states, where any of them names one: a state that names none is of the
  // item's own kind, so that a blade dulled is again the blade it was. The kind it is follows its state (StateKinds).
  private static stateKinds(context: VocabularyContext, module: Module,
    i: { id: string; kind: string; states?: StateSpec[] }) {
    if (!i.states?.some(s => s.kind)) { return; }
    for (const s of i.states) {
      const kind = s.kind ?? i.kind, name = context.kind(kind)?.name;
      if (!name) { throw new Error(`State ${i.id}.${s.id} names a kind missing from the item catalog: ${kind}`); }
      this.entity(module, kind, 'itemkind', name);
      this.assert(module, 'stateKind', i.id, s.id, kind);
    }
  }
  // A person's offers and wares: services with fees, counted goods, or item instances of catalog kinds for sale.
  static offers(module: Module, p: { id: string; place?: string; offers?: { kind: string; text: string; fee: number }[];
    sells?: { what: string; fee: number; stock: number }[]; buys?: { what: string; fee: number }[] },
  catalog: (kind: string) => { name: string; use?: unknown } | undefined) {
    // What a person will pay for a kind of thing the company brings them, and coin to pay with: ten times the most they
    // pay, unless the module gives them their own (Low Water's 14: Halm bought finds and held nothing, and the page
    // never offered him one).
    const most = Math.max(0, ...(p.buys ?? []).map(b => b.fee));
    if (most) {
      module.initial.unshift({ kind: 'set', call: { kind: 'call', name: 'quantity', args: [p.id, 'gold'] },
        value: { kind: 'number', value: most * 10 } });
    }
    for (const b of p.buys ?? []) {
      const kind = catalog(b.what);
      if (!kind) { throw new Error(`${p.id} buys ${b.what}, which is no kind of item`); }
      this.entity(module, b.what, 'itemkind', kind.name);
      module.initial.push({ kind: 'set', call: { kind: 'call', name: 'pays', args: [p.id, b.what] }, value: { kind: 'number', value: b.fee } });
    }
    for (const o of p.offers ?? []) {
      const id = `${p.id}_${o.kind}`;
      module.entities.push({ id, type: 'service', name: o.text });
      this.assert(module, 'offers', p.id, id);
      this.assert(module, 'serviceOf', id, o.kind);
      module.initial.push({ kind: 'set', call: { kind: 'call', name: 'fee', args: [id] }, value: { kind: 'number', value: o.fee } });
    }
    for (const s of p.sells ?? []) {
      const kind = catalog(s.what);
      if (!kind) {
        this.assert(module, 'sells', p.id, s.what);
        for (const [name, value] of [['goodsPrice', s.fee], ['quantity', s.stock]] as const) {
          module.initial.push({ kind: 'set', call: { kind: 'call', name, args: [p.id, s.what] }, value: { kind: 'number', value } });
        }
        continue;
      }
      this.entity(module, s.what, 'itemkind', kind.name);
      module.initial.push({ kind: 'set', call: { kind: 'call', name: 'shelf', args: [p.id, s.what] }, value: { kind: 'number', value: s.stock } });
      if (kind.use && p.place) {
        this.restock(module, { id: p.id, place: p.place }, s.what, s.stock);
      }
      for (let n = 1; n <= s.stock; n++) {
        const id = `${p.id}_${s.what}_${n}`;
        module.entities.push({ id, type: 'item', name: ItemNames.called(kind.name) });
        // The stock of one who is nowhere is nowhere with them (WPC-04).
        this.assert(module, 'itemKind', id, s.what); if (p.place) { this.assert(module, 'at', id, p.place); }
        this.assert(module, 'forSale', id); this.assert(module, 'soldBy', id, p.id);
        module.initial.push({ kind: 'set', call: { kind: 'call', name: 'price', args: [id] }, value: { kind: 'number', value: s.fee } });
      }
    }
  }
  // What is used up comes back to the shelf: each dawn, any of a seller's own stock of the kind that has been bought
  // and spent (owned by no one, lying nowhere) is set out for sale again, while fewer than they began with are out.
  private static restock(module: Module, p: { id: string; place: string }, kind: string, stock: number) {
    const shelf = this.call('shelf', p.id, kind), one = { kind: 'number' as const, value: 1 };
    (module.rules ??= []).push({ id: `${p.id}_${kind}_restock`, when: this.all([
      { kind: 'compare', operator: '==', left: this.call('untilLight', 'clock'), right: one },
      { kind: 'compare', operator: '<', left: shelf, right: { kind: 'number', value: stock } },
      this.call('soldBy', '?r', p.id), this.call('itemKind', '?r', kind), this.none('forSale', '?r'),
      this.none('at', '?r', '?w'), this.none('ownedItem', '?r', '?o'), this.none('inside', '?r', '?b')]),
    effects: [{ kind: 'assert', call: this.call('at', '?r', p.place) }, { kind: 'assert', call: this.call('forSale', '?r') },
      { kind: 'increase', call: shelf, value: one }] });
  }
  private static call(name: string, ...args: string[]): Call { return { kind: 'call', name, args }; }
  private static none(name: string, ...args: string[]): Predicate { return { kind: 'not', value: this.call(name, ...args) }; }
  private static all(ps: Predicate[]): Predicate { return ps.reduce((left, right) => ({ kind: 'and', left, right })); }
  // States and changes of a thing or person. A thing's descriptions follow the thing: they are perceived where it
  // stands, or from either side of the passage it occupies, and only while it is in that state.
  static states(context: VocabularyContext, module: Module, t: ThingSpec,
    anchor: { kind: Anchor; id: string; from?: string }) {
    const names = new Set(t.states.map(s => s.id));
    if (names.size !== t.states.length) { throw new Error(`Duplicate state in ${t.id}`); }
    for (const c of t.changes) {
      if (!names.has(c.from) || !names.has(c.to)) { throw new Error(`Change ${t.id}.${c.id} names an undeclared state`); }
    }
    if (t.hurts && (!names.has(t.hurts.when) || !names.has(t.hurts.then))) {
      throw new Error(`Hurts in ${t.id} names an undeclared state`);
    }
    if (!t.states.length) { return; }
    const kinded = t.type === 'item' ? undefined : t.states.find(s => s.kind);
    if (kinded) { throw new Error(`State ${t.id}.${kinded.id} names a kind of thing, which only an Item is of`); }
    for (const s of t.states) {
      this.entity(module, s.id, 'condition', s.id);
      if (s.flags.includes('blocking')) { this.assert(module, 'blocksWhen', t.id, s.id); }
      if (s.flags.includes('dangerous')) { this.assert(module, 'harmsWhen', t.id, s.id); }
      if (s.flags.includes('closed')) { this.assert(module, 'closesWhen', t.id, s.id); }
      if (s.text) {
        (module.observations ??= []).push({ id: `${t.id}__${s.id}`, place: anchor.id, anchor: anchor.kind, about: t.id,
          ...anchor.from ? { from: anchor.from } : {},
          when: t.type === 'group' ? { kind: 'and',
            left: { kind: 'call', name: 'able', args: [t.id] },
            right: { kind: 'call', name: 'state', args: [t.id, s.id] } }
            : { kind: 'call', name: 'state', args: [t.id, s.id] }, text: s.text });
      }
    }
    this.assert(module, 'state', t.id, t.states[0]!.id);
    for (const c of t.changes) {
      const id = `${t.id}_${c.id}`;
      module.entities.push({ id, type: 'change', name: c.label.replaceAll('{self}', `{${t.id}}`) });
      this.assert(module, 'changeOf', id, t.id);
      this.assert(module, 'changeFrom', id, c.from);
      this.assert(module, 'changeTo', id, c.to);
      for (const need of c.needs ?? []) { this.assert(module, 'needs', id, need); }
      if (c.after) { this.assert(module, 'changeKnows', id, c.after); }
      if (c.at) { this.assert(module, 'changeAt', id, c.at); }
      if (c.when) { this.withheld(module, t, id, c); }
      // Consuming a good spends some of the company's stock; consuming a kind of item uses one up.
      const spent = c.consumes ? context.kind(c.consumes)?.name : undefined;
      if (spent) { this.entity(module, c.consumes!, 'itemkind', spent); this.assert(module, 'spends', id, c.consumes!); }
      else if (c.consumes) { this.assert(module, 'consumes', id, c.consumes); }
    }
    if (t.hurts) {
      this.assert(module, 'harmsWhen', t.id, t.hurts.when);
      this.assert(module, 'hurtsWith', t.id, t.hurts.ability);
      this.assert(module, 'hurtsInto', t.id, t.hurts.then);
    }
    for (const way of t.guards ?? []) { this.assert(module, 'guards', t.id, way); }
  }
  // A change made only while something holds is withheld until the world's rules find that it does, and again
  // whenever it stops, read once the rules of the moment have run (as a way's opening is); while withheld, the shared
  // changes are not offered, and what its author says of it is told beside the thing, in the state it would be changed
  // from. The escritoire's lock was offered with the footman standing over it (the Grand Tour's friction 7, GTR-07).
  private static withheld(module: Module, t: ThingSpec, id: string, c: ChangeSpec) {
    const withheld = this.call('withheld', id), when = c.when!, allowed: Predicate = { kind: 'not', value: withheld };
    this.assert(module, 'withheld', id);
    (module.rules ??= []).push(
      { id: `${id}__allowed`, when: { kind: 'and', left: when, right: withheld },
        effects: [{ kind: 'retract', call: withheld }], upkeep: true },
      { id: `${id}__withheld`, when: { kind: 'and', left: { kind: 'not', value: when }, right: allowed },
        effects: [{ kind: 'assert', call: withheld }], upkeep: true });
    if (c.why) {
      (module.observations ??= []).push({ id: `${id}__why`, place: t.id, anchor: 'near', about: t.id, aspect: 'feature',
        when: { kind: 'and', left: withheld, right: this.call('state', t.id, c.from) }, text: c.why });
    }
  }
  // A wonder (OR-440, the owner's direction of 24 November, §8): the thing itself, kept apart from its discovery and
  // its opportunity. The thing is the Thing, with its states, and a marvel (violet where it can be met). Whence it
  // comes, how rare it is and what it matters for are facts of it, each its own, never one score (wonderFrom,
  // wonderRarity, wonderFor). Its discovery is a fact of its own, known by whoever meets it by a light, once (what
  // meeting it tells, an event that teaches it), and kept as any knowing is, the
  // same on a return and in a replay. Its opportunity is its acts, its changes or the ways it may be tried, done by the
  // ordinary rules: a wonder affords at least one. No quest leads to it, nor is needed.
  static readonly wonders = {
    from: ['natural', 'historical', 'technological', 'magical', 'planar', 'unknown'],
    rarity: ['ordinary', 'rare', 'unique', 'impossible'],
    for: ['aesthetic', 'cultural', 'material', 'scientific', 'spiritual', 'dangerous'] } as const;
  private static wonder(context: VocabularyContext, module: Module, t: ThingSpec, w: NonNullable<ThingSpec['wonder']>) {
    const { from, rarity } = this.wonders, worth = this.wonders.for as readonly string[];
    if (!(from as readonly string[]).includes(w.from)) {
      throw new Error(`Wonder ${t.id}: whence is one of ${from.join(', ')}`);
    }
    if (!(rarity as readonly string[]).includes(w.rarity)) {
      throw new Error(`Wonder ${t.id}: how rare is one of ${rarity.join(', ')}`);
    }
    const unknown = w.for.find(x => !worth.includes(x));
    if (unknown || new Set(w.for).size !== w.for.length) {
      throw new Error(`Wonder ${t.id}: what it is for is among ${worth.join(', ')}, each once`);
    }
    if (!t.changes.length && !t.tries?.length) { throw new Error(`Wonder ${t.id} affords nothing: give it a Change or Tries`); }
    if (t.site?.anchor !== 'at') { throw new Error(`Wonder ${t.id} stands at a place`); }
    const met = `${t.id}__wonder`;
    this.entity(module, met, 'fact', w.text);
    this.assert(module, 'marvel', t.id);
    this.assert(module, 'wonder', t.id, met);
    // Each by the shared rules' own entity (data/rules/passages.kyr), the same in every installation.
    this.assert(module, 'wonderFrom', t.id, `from_${w.from}`);
    this.assert(module, 'wonderRarity', t.id, `rarity_${w.rarity}`);
    for (const x of w.for) { this.assert(module, 'wonderFor', t.id, `for_${x}`); }
    // Met where it stands by a light, as an event is (told once, whatever else was done: a torch lit there tells it),
    // teaching the discovery; never again once known. Not while somebody stops the company there: it is told when they
    // are dealt with, as a page with a foe in the way has no room for it (the first hours' crowded screens).
    const party = 'party', lit: Predicate = { kind: 'and', left: { kind: 'not',
      value: this.call('benighted', party) }, right: { kind: 'not', value: this.call('halts', '?halting', party) } };
    const here: Predicate = { kind: 'and', left: this.call('at', party, t.site.id), right: lit };
    this.event(context, module, { id: `${met}__met`, anchor: { kind: 'at', id: t.site.id }, text: w.text, effects: [],
      when: { kind: 'and', left: here, right: { kind: 'not', value: this.call('knows', party, met) } }, teaches: met });
  }
  static thing(context: VocabularyContext, module: Module, t: ThingSpec) {
    module.entities.push({ id: t.id, type: t.type, name: t.name, ...t.known ? { roles: t.known } : {} });
    // One nowhere is in no place until something puts it somewhere (M19-95).
    if (t.site) { this.assert(module, t.site.anchor, t.id, t.site.id); }
    // One seen from one end of its way bars it from that end only: a toll at the foot of a ladder, and down is free
    // (Behind the Wainscot's F5, BTW-06).
    if (t.site?.anchor === 'on' && t.site.from) { this.assert(module, 'barsFrom', t.id, t.site.from); }
    if (t.hidden) { this.assert(module, 'revealedBy', t.id, t.hidden); }
    if (t.holds) { this.assert(module, 'receptacle', t.id); }
    if (t.marvel) { this.assert(module, 'marvel', t.id); }
    if (t.wonder) { this.wonder(context, module, t, t.wonder); }
    // Anything a company can handle can be tried, in the ways that suit it; scenery only in the ways its author
    // offers (`Tries looking` had offered no way to look at the snow on a fell: Hessel's friction 20, HSL-19).
    const tries = t.type === 'group' ? [] : t.type === 'scenery' ? t.tries ?? [] : this.tries(t);
    if (tries.length) {
      this.assert(module, 'probeable', t.id);
      for (const verb of tries) { this.assert(module, 'suits', t.id, verb); }
    }
    this.states(context, module, t, t.site?.anchor === 'on' ? { kind: 'beside', id: t.site.id, from: t.site.from }
      : { kind: 'near', id: t.id });
  }
  // How a thing may be tried, by what anyone can see of it, so that offering a try gives nothing away: anything can
  // be looked at closely; a chest or a casket, or anything shut, prodded, pried at and listened at; a door, wall or
  // grate across a way listened at, pushed and pried at; something set in a way (a plate, a wire, a loose stone)
  // prodded from a pace off. Its author may offer more.
  private static tries(t: ThingSpec): string[] {
    const flags = new Set(t.states.flatMap(s => s.flags)), on = t.site?.anchor === 'on';
    return [...new Set(['looking', ...t.holds || flags.has('closed') ? ['prodding', 'prying', 'listening'] : [],
      ...on && flags.has('blocking') ? ['listening', 'pushing', 'prying'] : [],
      ...on && (t.hurts || flags.has('dangerous')) ? ['prodding'] : [], ...t.tries ?? []])];
  }
  // An event happens once, when its condition first holds, and is perceived only by those at its anchor.
  static event(context: VocabularyContext, module: Module, e: EventSpec) {
    const receipt = WorldReceipts.rule(module, e.id);
    (module.rules ??= []).push({ id: e.id, when: { kind: 'and', left: e.when,
      right: { kind: 'not', value: receipt } },
    effects: [{ kind: 'assert', call: receipt }, ...e.effects], say: e.text,
    ...(e.anchor ? { place: e.anchor.id, anchor: e.anchor.kind } : {}), ...(e.by ? { by: e.by } : {}),
    ...e.lines ? { lines: e.lines } : {},
    ...(e.teaches ? { teaches: e.teaches } : {}) });
  }
  // A topic put once, once it has been put: the same answer again, with nothing it did done again ("Ask {gizon} again
  // about the opened graves"). Whether it can be is its declaration's, never its words' (OR-9547: a question of other
  // words, "Ask Hetty whose hat that is", was lost once asked): a topic that did nothing but teach is put again, since
  // a letter given is not given twice, nor a key asked for; one its author puts `once only` never is, as a telling, a
  // deed or a request. What it taught is no bar to asking again (a topic offered while its fact was unknown had a copy
  // that could never be offered: the architecture review's A19).
  // One that says something else again (`Says "…" again "…"`: R60, a person asked the same thing three days later had
  // only one answer) is put again for that, whatever it did.
  static recall(module: string, action: Module['actions'][number], says?: string): Module['actions'][number][] {
    const taught = action.success.every(c => c.kind === 'assert' && WorldConstructs.learnt.has(c.call.name));
    if (says === undefined && !taught) { return []; }
    return [{ ...PlainCopy.of(action), ...says === undefined ? {} : { report: says },
      id: `${action.id}_again`, recalls: action.id, name: WorldConstructs.again(action.name),
      // A topic of its own: its identity its own name's, in the installation of the one it asks again (OR-7968).
      ...action.identity ? { identity: { installation: action.identity.installation,
        declaration: `${action.identity.declaration}_again` } } : {},
      requires: { kind: 'and', left: WorldConstructs.taught(PlainCopy.of(action.requires), action.success),
        right: WorldReceipts.call(module, action.id) }, success: [], failure: [] }];
  }
  // The name of a topic put again: `again` before what is asked, or after the whole where nothing says where that is.
  private static again(name: Module['actions'][number]['name']): string {
    const words = typeof name === 'string' ? name : '';
    const asks = /^(Ask(?: .+?)??) ((?:about|what|where|who|whom|whose|which|why|how|whether|when|if|for|after)\b)/;
    return asks.test(words) ? words.replace(asks, '$1 again $2') : `${words}, again`;
  }
  // What asking teaches, and nothing else.
  private static readonly learnt = new Set(['knows', 'toldBy', 'heard']);
  // A requirement with what the asking itself made so no longer barring it.
  private static taught(p: Predicate, success: Change[]): Predicate {
    if (p.kind === 'and') { return { ...p, left: this.taught(p.left, success), right: this.taught(p.right, success) }; }
    const own = p.kind === 'not' && p.value.kind === 'call'
      && success.some(c => c.kind === 'assert' && JSON.stringify(c.call) === JSON.stringify(p.value));
    return own ? { kind: 'boolean', value: true } : p;
  }
  // An answer to a question put to the company: offered once the question, a topic put once, has been put (its
  // receipt), and no other answer to it has been given (A topic could not take an answer: Low Water's 5, the
  // Liberty of the Ice's 10, Callow's question with three answers that the page could not show as answers to it).
  static answer(module: Module, action: Module['actions'][number], question: string) {
    const put = WorldReceipts.call(module.id, question);
    const given = { kind: 'call' as const, name: `answered_${question}`, args: [] };
    if (!module.relations.some(r => r.name === given.name)) {
      module.relations.push({ name: given.name, types: [], exclusive: false, private: true });
    }
    action.requires = { kind: 'and', left: action.requires,
      right: { kind: 'and', left: put, right: { kind: 'not', value: given } } };
    action.success = [...action.success, { kind: 'assert', call: given }];
  }
  // A try spent whatever came of it (`Resolve check(…) once.`, CB-05): made once with these arguments, success or
  // failure, the act is not offered again. The latch is a fact of the world (kept in a save), one for each binding of
  // the act's own parameters, so a persuasion tried on one keeper may still be tried on another.
  static tried(module: Module, action: Module['actions'][number]) {
    const parameters = action.parameters ?? [], latch = `tried_${action.id}`;
    const call = { kind: 'call' as const, name: latch, args: parameters.map(p => p.name) };
    module.relations.push({ name: latch, types: parameters.map(p => p.type), exclusive: false, private: true });
    action.requires = { kind: 'and', left: action.requires, right: { kind: 'not', value: call } };
    action.success = [...action.success, { kind: 'assert', call }];
    action.failure = [...action.failure, { kind: 'assert', call }];
  }
}
