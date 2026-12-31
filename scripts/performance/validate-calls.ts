#!/usr/bin/env bun
// What a start's validation costs, call by call (OR-8386): a life begun on a seed again and again in one process (the
// country, its compiled modules and parses kept: a warm process's kept start), the last taken apart, each
// ModuleCompiler.validate timed with its module's id, its rule (joined or not), how many acts it checked, and how many
// of the declarations made from another were passed on their original's check or checked whole (CheckedActions).
//   bun scripts/performance/validate-calls.ts [seed] [--times n] [--before]
import '../../src/boot/preload';
import { CheckedActions, ModuleCompiler, type Module } from 'kyr-lang';
import { PlayTool } from '../../src/cli/play-tool';

interface Call { id: string; joined: boolean; acts: number; ms: number; held: number; checked: number; kept: number;
  fresh: number; alike: number }
export class ValidateCalls {
  readonly calls: Call[] = [];
  private on = false;
  wrap(): void {
    const proto = ModuleCompiler.prototype as unknown as Record<'validate', (m: Module, ...a: unknown[]) => void>;
    proto.validate = new Proxy(proto.validate, { apply: this.timed.bind(this) });
  }
  private timed(validate: (m: Module, ...a: unknown[]) => void, compiler: ModuleCompiler, a: [Module, ...unknown[]]) {
    if (!this.on) { return Reflect.apply(validate, compiler, a); }
    const counts = { ...CheckedActions.counts }, t = performance.now(), m = a[0];
    try { return Reflect.apply(validate, compiler, a); } finally {
      this.calls.push({ id: m.id, joined: (compiler as unknown as { joined: boolean }).joined, acts: m.actions.length,
        ms: performance.now() - t, held: CheckedActions.counts.held - counts.held,
        checked: CheckedActions.counts.checked - counts.checked, kept: CheckedActions.counts.kept - counts.kept,
        fresh: CheckedActions.counts.fresh - counts.fresh, alike: CheckedActions.counts.alike - counts.alike });
    }
  }
  async start(seed: string, measured: boolean): Promise<number> {
    this.on = measured;
    const t = performance.now();
    await PlayTool.start(PlayTool.parse(['--world', seed, '--as', 'human/warrior/Wenna']));
    this.on = false;
    return performance.now() - t;
  }
}
if (import.meta.main) {
  const args = process.argv.slice(2), seed = args.find(a => !a.startsWith('--') && !/^\d+$/.test(a)) ?? 's0';
  const times = Number(args[args.indexOf('--times') + 1] ?? 3) || 3, v = new ValidateCalls();
  // --before: as before OR-8386's cut, a declaration passed only on its own check or its original's.
  CheckedActions.alikeKept = !args.includes('--before');
  v.wrap();
  for (let i = 1; i < times; i++) { console.log(`${seed} ${i}: ${(await v.start(seed, false)).toFixed(0)} ms`); }
  console.log(`${seed} ${times}: ${(await v.start(seed, true)).toFixed(0)} ms`);
  const total = v.calls.reduce((s, c) => s + c.ms, 0);
  console.log(`validation: ${v.calls.length} calls, ${total.toFixed(1)} ms`);
  for (const c of [...v.calls].sort((a, b) => b.ms - a.ms).slice(0, 12)) {
    console.log(`${c.ms.toFixed(1).padStart(7)} ms  ${c.joined ? 'joined  ' : 'unjoined'}  ${String(c.acts).padStart(5)} acts`
      + `  copies held ${c.held} checked ${c.checked}, own kept ${c.kept}, alike ${c.alike}, fresh ${c.fresh}  ${c.id}`);
  }
}
