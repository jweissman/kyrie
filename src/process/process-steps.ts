import { LineIndex, type Module, type Operator, type Predicate, ModuleWriter } from 'kyr-lang';
import { ProcessMemo } from './process-memo';
import { ProcessNeeds } from './process-needs';
import type { ProcessSource, ProcessStep } from './process-view';

// The acts that would further a process, each with where it is done, whom it wants there, and what keeps it from being
// done wherever it would be: read of the acts' own requirements, never of their words (OR-7986: "Earn your living" is
// toward the store, and hiring on there wants the company not weary and the day not dark).
export class ProcessSteps {
  static of(from: ProcessSource, schemas: ReadonlySet<string>): ProcessStep[] {
    return LineIndex.of(from.module.actions).picked(schemas).map(act => {
      const { act: id, at, wants } = this.written(from.module, act);
      const by = at === undefined ? [] : this.bringing(from.module, at);
      return { act: id, wants, bars: this.bars(from, act), ...at === undefined ? {} : { at },
        ...by.length ? { brought: by.map(b => this.bars(from, b)) } : {} };
    });
  }
  private static bars(from: ProcessSource, act: Operator): string[] {
    const actor = from.playerActor ?? 'party', { never, who } = this.written(from.module, act);
    return never.filter(p => from.world.test(ModuleWriter.conditionCalls(p, c => ({ ...c,
      args: c.args.map(x => (x === who ? actor : x)) })))).map(p => (p.kind === 'call' ? p.name : 'hour'));
  }
  // The acts that bring whoever does them to a place they name, for as long as their module is held.
  private static bringing(module: Module, at: string): readonly Operator[] {
    const all = ProcessMemo.of(module, 'bringing', () => {
      const to = new Map<string, Operator[]>();
      for (const act of module.actions) {
        const [who] = (act.parameters ?? []).map(p => p.name);
        for (const c of act.success) {
          if (c.kind !== 'assert' || c.call.name !== 'at' || c.call.args[0] !== who) { continue; }
          to.set(c.call.args[1]!, [...to.get(c.call.args[1]!) ?? [], act]);
        }
      }
      return to;
    });
    return all.get(at) ?? [];
  }
  // As it is written, for as long as its module is held; and what it wants not to be so of the one who does it.
  static written(module: Module, act: Operator): Omit<ProcessStep, 'bars'> & { never: Predicate[]; who?: string } {
    return ProcessMemo.of(module, `step|${act.id}`, () => {
      const params = (act.parameters ?? []).map(p => p.name), [who] = params;
      const placed = ProcessNeeds.atoms(module, act.requires).filter(c => c.name === 'at' && this.named(c.args[1]!, params));
      const at = placed.find(c => c.args[0] === who)?.args[1];
      return { act: act.id, ...at === undefined ? {} : { at },
        never: this.never(module, act, who).filter(p => p.kind !== 'call' || !this.stood(module, p.name)),
        ...who === undefined ? {} : { who },
        wants: placed.filter(c => c.args[1] === at && this.named(c.args[0]!, params)).map(c => c.args[0]!) };
    });
  }
  // Whether it is so of someone by where they stand (benighted: in the dark, nothing lit): it holds there alone, not
  // wherever the act would be done (OR-10862: down the air shaft with the candle unlit, the search to be made above in
  // the daylight, the page had said that nothing would further the aim now, with the way up on it).
  private static stood(module: Module, name: string): boolean {
    const body = module.queries?.find(q => q.name === name)?.body;
    return !!body && ProcessNeeds.reads(body).some(c => c.name === 'at');
  }
  private static named(id: string, params: readonly string[]): boolean { return !params.includes(id) && !id.startsWith('?'); }
  // What bars an act wherever it is done: a requirement on the one who acts alone, or on nothing (the hour), that
  // something not be so (not weary, not dark); never one that must come about, which going there and waiting may bring
  // (the cellar watched after dark is gone to by day, and waited in). Nor what the act makes so of itself, a guard
  // against doing it again: that act done is spent, not waited for (the lead asked on the green had read as waiting,
  // and nothing led to the map: CI, 7 December).
  // What a name says of the hour bars as the hour does (not lullday(): the week's count is not at its sixth day).
  private static never(module: Module, act: Operator, who: string | undefined): Predicate[] {
    const own = new Set([...act.success, ...act.failure].flatMap(c => c.kind === 'assert' ? [c.call.name] : []));
    return ProcessNeeds.ends(module, act.requires).filter(p => ProcessNeeds.reads(p)
      .every(c => c.name !== 'at' && !own.has(c.name) && c.args.every(a => a === who || (a === 'clock' && p.kind !== 'call'))));
  }
}
