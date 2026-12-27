import { type Call, type Module, type Operator, type World, type Wanted, type Way, Bearing, ModuleLine, ModuleWriter,
  RiddleNames, WorldMade } from 'kyr-lang';
import { Bringing } from './bringing';
import { Handing } from './handing';
import { ProcessAnswers } from './process-answers';
import { ProcessMemo } from './process-memo';
import { Writers } from './writers';

// What an act brings about, and which way; the thing taken, where it takes one.
interface Brought { kind: string; call: Call; way?: Way; thing?: string }

// Which acts bring about what a process waits on: by their schemas (any act of the kind could), and one as offered.
export class ProcessActs {
  // The schemas whose changes, or what their resolution makes so (brings), touch a relation it waits on; and, short of
  // coin, selling and what puts coin in the purse (OR-5412: what the attention grounds for an aim, not every act).
  // Found for each set of what is waited on (and whether short of coin), for each module: worked out as first asked,
  // over the schemas that write of it (Writers, which keeps their places alone: an index of every schema's changes had
  // been a turn's heap more), or short of coin over every one.
  static schemas(module: Module, calls: readonly Wanted[], coin: boolean): ReadonlySet<string> {
    if (!calls.length && !coin) { return new Set(); }
    const key = `acts|${coin}|${calls.map(c => `${c.way ?? ''} ${c.name}(${c.args.join(',')})`).sort().join(' ')}`;
    return ProcessMemo.of(module, key, () => this.finding(module, calls, coin, key));
  }
  private static finding(module: Module, calls: readonly Wanted[], coin: boolean, key: string): ReadonlySet<string> {
    // Found for a module this one was joined from, with the acts the join brought (ModuleLine; OR-4881: the first
    // telling leg after a join had gone through every act of the world again for it).
    const near = ModuleLine.nearest(module, m => ProcessMemo.had<ReadonlySet<string>>(m, key));
    const added = near && ModuleLine.brought(near.from.actions, module.actions);
    const names = new Set(calls.map(c => c.name));
    return new Set([...near && added ? near.was : [],
      ...(near && added ? added : coin ? module.actions : this.naming(module, names))
        .filter(a => (this.names(a, names) && this.could(module, a, calls))
        || (coin && (/^sell/.test(a.id) || (a.success ?? []).some(c => c.kind === 'increase' && c.call?.name === 'quantity')))).map(a => a.id)]);
  }
  // Those that might by any way at all (ProcessView.mightBy). A search too: what it waits on may be found by searching
  // (the boundary stones' old holes, under the grass of the inn's back garden: left unsearched, the garden had been
  // idle, and nothing led back to it).
  static might(module: Module, id: string, calls: readonly Call[], coin: boolean): ReadonlySet<string> {
    return ProcessMemo.of(module, `might|${coin}|${id}`, () => {
      const names = new Set([...calls.map(c => c.name), 'searched']);
      return new Set(module.actions.filter(a => ['combat', 'acquire'].includes(a.resolve?.name ?? '')
        || (coin && !!a.parameters?.some(p => p.name === 'buyer')) || this.writes(a, names)).map(a => a.id));
    });
  }
  // Whether its changes name one of these relations, or move a thing so that one does (Handing).
  private static writes(schema: Operator, names: ReadonlySet<string>): boolean {
    const handed = ['holding', 'carries'].some(n => names.has(n));
    return WorldMade.written(schema.success ?? []).some(c => !!c.call && (names.has(c.call.name)
      || (handed && Handing.of({ call: c.call, way: Bearing.way(c.kind) }).some(h => names.has(h.call.name)))));
  }
  // The acts that could name one of these at all: those that write it, or are settled by a way that does.
  private static naming(module: Module, names: ReadonlySet<string>): readonly Operator[] {
    return Writers.acts(module, Handing.behind(names), Object.keys(this.settled).filter(by => this.settles(by, names)));
  }
  private static readonly settled: Readonly<Record<string, readonly string[]>> = { acquire: ['carries', 'holding'],
    combat: ['able', 'dead'] };
  private static settles(by: string | undefined, names: ReadonlySet<string>): boolean {
    return !!by && !!this.settled[by]?.some(name => names.has(name));
  }
  // Whether what it brings names a relation waited on at all, asked before it is told over: of the twelve
  // hundred acts of the golden walk's world some ten do, and a set of wants had cost 6 ms where it costs 2.
  private static names(schema: Operator, names: ReadonlySet<string>): boolean {
    return this.settles(schema.resolve?.name, names) || this.writes(schema, names);
  }
  // Whether an act of this schema could bring about one of these, as match has it of what it brings: a call of the
  // same relation whose every argument is one of its parameters (bound to anything) or meets.
  private static could(module: Module, schema: Operator, calls: readonly Wanted[]): boolean {
    const params = new Set((schema.parameters ?? []).map(p => p.name));
    return this.held(this.brings(schema)).some(c => calls.some(x => {
      const free = { ...c.call, args: c.call.args.map(a => params.has(a) ? '?' : a) };
      return x.name === c.call.name && ((Bearing.with(x, c) && Bringing.meets(free, x))
        || this.displaces(module, { ...c, call: free }, x));
    }));
  }
  // Whether what is made so ends what is wanted ended, the relation holding one value at a time: the rail cut is a rail
  // that hangs nobody (Wrayford's three, whose cutting down no page had led to, since it never says "no longer
  // hanging"). Never where somebody stands: a step out of a place is a way's, and led as one.
  private static displaces(module: Module, c: { kind: string; call: Call }, x: Wanted): boolean {
    const [as, now] = [c.call.args.slice(0, -1), c.call.args.at(-1)], was = x.args.at(-1);
    return c.kind === 'assert' && x.way === 'down' && x.name === c.call.name && x.args.length === c.call.args.length
      && !!now && !!was && ![now, was].some(a => a.startsWith('?')) && now !== was
      && Bringing.meets({ ...c.call, args: as }, { ...x, args: x.args.slice(0, -1) })
      && this.single(module).has(x.name);
  }
  private static single(module: Module): ReadonlySet<string> {
    return ProcessMemo.of(module, 'single', () => new Set(module.relations
      .filter(r => r.exclusive && r.name !== 'at').map(r => r.name)));
  }
  // Whether an act as offered brings about one of these. Matched call by call, not by a relation's name: knows(party,
  // told) is made so by being told what is out in the country round, not by everything that teaches the company
  // anything (a bed at the inn, its talk overheard, had been drawn as the debt's); a rule's own unknowns (?i) stand
  // for anything. Not what the world holds already (more herbs for a mother keeping feverwort, led as the aim's: round
  // 7, L 25): an assert advances what does not hold yet, a retract what does (the letter given to the priest is the
  // brothers' expecting no longer, and the filter on what holds had lost the order's thread at the shrine: the owner,
  // 12 November). And only the way it is wanted (Bearing): what undoes it had passed for a step, a thing the aim wants
  // carried put into a casket as well as taken out of it (OR-11125).
  // Nor an answer to a question put to the player, right or wrong (OR-12064: asked what is cut on stones they had not
  // seen, the right one of the three had stood in the aim's gold): what they come to know is told, not answered.
  static advance({ module, world }: { module: Module; world: World }, calls: readonly Wanted[], action: Operator):
    boolean {
    return !this.guessed(module, action) && this.held(this.brings(action), world).some(c => calls.some(any => {
      const x = any.rest ? ProcessAnswers.of({ module, world }, any, c.call) : any;
      return !!x && (this.displaces(module, c, x) ? this.holds(world, x)
        : this.match(c, any) && Bearing.with(x, c) && this.holds(world, x) === (c.kind === 'retract'));
    }));
  }
  private static guessed(module: Module, action: Operator): boolean {
    return !!action.answers && !action.resolve
      && ProcessMemo.of(module, 'riddles', () => RiddleNames.of(module)).has(action.answers);
  }
  // A thing taken is what is waited on only where the process names that thing: an aim that reads whatever is carried
  // (the debt, worth selling or not) was advanced by every flower gathered on a green.
  // Nor is what is waited on through a rule's pattern of unknowns alone (inside(?x, ?y), read by the debt's
  // worthSelling): every flower gathered had matched it. A fact of nobody in particular (`settled()`) names itself.
  private static match(c: { call: Call; thing?: string }, x: Call): boolean {
    if (x.args.length && x.args.every(a => a.startsWith('?'))) { return false; }
    return c.thing ? x.name === c.call.name && x.args.at(-1) === c.thing : Bringing.meets(c.call, x);
  }
  // What an act brings about: its own changes, and what its resolution makes so. A thing taken is carried, which its
  // changes do not say (they take it from where it lay): the dead man's box, found, had not been led as the aim's next
  // step, and the gold went on into the cave and was lost there (the owner's player report, 12 November).
  private static brings(action: Operator): Brought[] {
    const made = WorldMade.written(action.success ?? []).flatMap(c => c.call
      ? [{ kind: c.kind as string, call: c.call, way: Bearing.way(c.kind) }] : []);
    // Grounded, the resolution names the thing itself.
    const find = action.resolve?.name === 'acquire' ? action.resolve.args[0] : undefined;
    // A fight won leaves the foe unable, and dead: the rats the corn-store job waits on (`Rule … when not
    // able(rats)`), fought in front of the company, had not been the aim's, and the gold went back out to the empty
    // cellar the aim's words name (M21's playability list, PL-11).
    const foe = action.resolve?.name === 'combat' ? action.resolve.args[0] : undefined;
    return [...made, ...find ? [{ kind: 'assert', way: 'up' as const, thing: find,
      call: ModuleWriter.call('carries', action.actor ?? action.bindings?.actor ?? '?a', find) }] : [],
    ...foe ? [{ kind: 'retract', way: 'down' as const, call: ModuleWriter.call('able', foe) },
      { kind: 'assert', way: 'up' as const, call: ModuleWriter.call('dead', foe) }]
      : []];
  }
  // Each, and whoever holds one of its kind by it (Handing).
  private static held(brought: Brought[], world?: World): Brought[] {
    return brought.flatMap(c => [c, ...Handing.of(c, world)
      .map(h => ({ ...h, kind: h.way === 'up' ? 'assert' : 'retract' }))]);
  }
  // Whether the world holds a call, an unknown of it standing for anything. What is held and what is carried are
  // worked out from what each owns, and no relation keeps them.
  static holds(world: World, c: Call): boolean {
    if (['holding', 'carries'].includes(c.name) && c.args.every(a => !a.startsWith('?'))) { return world.test(c); }
    return world.relates(c.name) && world.related(c.name).some(r => Bringing.meets(r, c));
  }
}
