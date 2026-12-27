import type { Change, Operator } from 'kyr-lang';

export type Effect = 'gain' | 'cost' | 'told';
interface Vetting {
  host: string; latch: string; checked: boolean; goals: ReadonlySet<string>; findable: ReadonlySet<string>;
}
interface Tally { gold: number; items: number; standing: Map<string, number> }

// What a ruling compiles to, vetted change by change (DR-471): the authority on what a narrator may rule, whatever
// words wrote it. Of the shared rules, only the social, economic and told relations below; of the place's own module,
// anything no goal or ending reads. Never a body, a place, a power, a goal or a die. A gain needs a check; a failure
// only costs or tells; and what moves is capped.
export class RulingVet {
  static readonly caps = { gold: 10, items: 2, standing: 2 };
  // Each open relation, and what asserting (or increasing) it is to the company; retracting it is the other way.
  static readonly open: Record<string, Effect> = {
    quantity: 'gain', gifts: 'gain', handed: 'gain', usesUp: 'cost', standingWith: 'gain', grateful: 'gain',
    thanks: 'gain', willing: 'gain', sweetened: 'gain', sharedTable: 'gain', tolerates: 'gain', confided: 'gain', state: 'gain',
    knows: 'gain', clueOn: 'told', soured: 'cost', refusesService: 'cost', hushed: 'cost', hostile: 'cost',
    scorns: 'cost', inDebtTo: 'cost', owes: 'cost', heardOf: 'told', toldBy: 'told', ownWords: 'told',
    noised: 'told', sleptOnBy: 'told', addressed: 'told', acquainted: 'told',
  };

  // later: what comes due of it (PlayRuling's Later), read as the side it comes due on, under the same caps; on
  // either side, as a failure: a gain is never what comes of losing.
  // What is under a guard is a degree (PlayRuling's Degree): a strong success's, as a success; a bad failure's, as a
  // failure; every side under the one tally.
  static vet(action: Operator, at: Vetting, later?: { effects: Change[]; won: boolean })
    : { success: string[]; failure: string[]; later?: string[]; strong?: string[]; badly?: string[] } {
    const tally: Tally = { gold: 0, items: 0, standing: new Map() };
    const [won, lost] = [action.success, action.failure].map(cs => this.split(cs));
    const strong = this.read(won!.guarded, true, at, tally), badly = this.read(lost!.guarded, false, at, tally);
    return { success: this.read(won!.plain, true, at, tally), failure: this.read(lost!.plain, false, at, tally),
      ...strong.length ? { strong } : {}, ...badly.length ? { badly } : {},
      ...later ? { later: this.read(later.effects, later.won, at, tally) } : {} };
  }
  private static split(changes: Change[]): { plain: Change[]; guarded: Change[] } {
    return { plain: changes.filter(c => !c.when), guarded: changes.filter(c => c.when) };
  }
  private static read(changes: Change[], won: boolean, at: Vetting, tally: Tally): string[] {
    return changes.flatMap(c => {
      const effect = this.effect(c, at, tally);
      if (effect === 'latch') { return []; }
      if (effect === 'gain' && !won) { throw new Error(`A failure cannot reward: ${this.said(c)}`); }
      if (effect === 'gain' && !at.checked) { throw new Error(`A gain needs a check (${this.said(c)}): name skill and difficulty`); }
      return [this.said(c)];
    });
  }
  private static effect(c: Change, at: Vetting, tally: Tally): Effect | 'latch' {
    const { name, args } = c.call;
    if (name.endsWith(at.latch)) { return 'latch'; }
    if (c.makes) { throw new Error('A ruling makes no one and nothing new'); }
    if (name.startsWith(`${at.host}__`)) {
      if (at.goals.has(name)) { throw new Error(`${name} is what a goal or an ending reads: it is reached, not ruled`); }
      return c.kind === 'retract' || c.kind === 'decrease' ? 'cost' : 'gain';
    }
    const open = this.open[name];
    if (!open) { throw new Error(`${name} is the engine's own: bodies, places, powers and dice are never ruled`); }
    if (name === 'knows' && !at.findable.has(String(args[1]))) {
      throw new Error(`${String(args[1])} is not to be found anywhere in this world: its truth is found, not ruled`);
    }
    if (c.kind === 'set' && name !== 'sleptOnBy') { throw new Error(`Set only what a night decides, never ${name}`); }
    this.count(name, args, this.amount(c), tally);
    if (open === 'told') { return 'told'; }
    const up = c.kind === 'assert' || c.kind === 'increase';
    // Whether it goes the company's way: its own purse, a debt to or from it; else as the relation is to it.
    const favourable = name === 'quantity' ? this.company(args[0]) ? up : undefined
      : name === 'inDebtTo' || name === 'owes' ? this.company(args[0]) ? !up : this.company(args[1]) ? up : undefined
        : open === 'gain' ? up : !up;
    return favourable === undefined ? 'told' : favourable ? 'gain' : 'cost';
  }
  private static amount(c: Change): number {
    if (c.kind !== 'increase' && c.kind !== 'decrease') { return 1; }
    const v = c.value as { kind: string; value?: number };
    if (v.kind !== 'number' || !Number.isInteger(v.value)) { throw new Error(`${c.call.name} moves by a number, never a sum`); }
    return v.value!;
  }
  private static count(name: string, args: readonly unknown[], n: number, tally: Tally) {
    if (name === 'quantity' && (tally.gold += n) > this.caps.gold) {
      throw new Error(`At most ${this.caps.gold} gold or rations move on one ruling`);
    }
    if ((name === 'gifts' || name === 'handed') && (tally.items += n) > this.caps.items) {
      throw new Error(`At most ${this.caps.items} things given on one ruling`);
    }
    if (name === 'standingWith') {
      const who = String(args[0]), now = (tally.standing.get(who) ?? 0) + n;
      if (now > this.caps.standing) { throw new Error(`At most ${this.caps.standing} standing with ${who} on one ruling`); }
      tally.standing.set(who, now);
    }
  }
  private static company(x: unknown): boolean { return x === 'actor' || x === 'party' || x === 'world__party'; }
  private static bare(x: unknown): string { return String(x).replace(/^\w+?__/, '').replace(/^actor$/, 'party'); }
  static said(c: Change): string {
    const v = 'value' in c ? (c.value as { value?: unknown }).value : undefined;
    const by = v === undefined ? '' : ` ${c.kind === 'set' ? 'to' : 'by'} ${String(v)}`;
    return `${c.kind} ${this.bare(c.call.name)}(${c.call.args.map(x => this.bare(x)).join(', ')})${by}`;
  }
  // The names a goal or an ending of any installation reads.
  static goals(installations: readonly { goal: unknown; outcomes: { predicate: unknown }[] }[]): Set<string> {
    const names = new Set<string>();
    for (const m of installations) {
      this.calls(m.goal, names);
      m.outcomes.forEach(o => this.calls(o.predicate, names));
    }
    return names;
  }
  private static calls(x: unknown, names: Set<string>): void {
    if (Array.isArray(x)) { x.forEach(y => this.calls(y, names)); return; }
    if (!x || typeof x !== 'object') { return; }
    const o = x as Record<string, unknown>;
    if (o.kind === 'call' && typeof o.name === 'string') { names.add(o.name); }
    Object.values(o).forEach(y => this.calls(y, names));
  }
  // What the world already holds out to be learnt: every fact some act or rule of it makes known.
  static findable(schemas: readonly Operator[]): Set<string> {
    const facts = new Set<string>();
    for (const a of schemas) {
      for (const c of [...a.success, ...a.failure]) {
        if (c.call.name === 'knows' && typeof c.call.args[1] === 'string') { facts.add(c.call.args[1]); }
      }
    }
    return facts;
  }
}
