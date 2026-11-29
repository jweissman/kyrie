#!/usr/bin/env bun
// The reference interpreter as the runtime's oracle over the fragment corpus (OR-2561): what test/support/kyr-oracle
// wrote as the specs ran (KYR_ORACLE=<file> bun test <specs>), each tiny world's last verdict counted: outside the
// reference's semantics (by why), agreeing (and over how many steps), or differing (each, and where).
//   KYR_ORACLE=/tmp/o.jsonl bun test $(grep -rl 'Tiny.start' test/small test/features)
//   bun scripts/kyr-oracle.ts /tmp/o.jsonl
import { readFileSync } from 'node:fs';

interface Verdict { n: number; spec: string; module: string; verdict: string; why?: string; steps: number }
export class KyrOracleCensus {
  static read(file: string): Verdict[] {
    const last = new Map<string, Verdict>();
    for (const line of readFileSync(file, 'utf8').split('\n').filter(Boolean)) {
      const v = JSON.parse(line) as Verdict;
      last.set(`${v.spec}#${v.n}`, v);
    }
    return [...last.values()];
  }
  static main(file: string): number {
    const all = this.read(file), sorted = new Map<string, Verdict[]>();
    for (const v of all) { sorted.set(v.verdict, [...sorted.get(v.verdict) ?? [], v]); }
    const [agree, differ, outside] = ['agree', 'differ', 'outside'].map(k => sorted.get(k) ?? []) as
      [Verdict[], Verdict[], Verdict[]];
    const played = agree.filter(v => v.steps > 0);
    console.log(`${all.length} tiny worlds: ${agree.length} agree (${played.length} over ${played.reduce((a, v) => a
      + v.steps, 0)} steps played), ${differ.length} differ, ${outside.length} outside the reference`);
    const why = new Map<string, number>();
    for (const v of outside) { why.set(v.why ?? '?', (why.get(v.why ?? '?') ?? 0) + 1); }
    for (const [w, n] of [...why].sort((a, b) => b[1] - a[1]).slice(0, 15)) { console.log(`  ${String(n).padStart(4)}  ${w}`); }
    for (const v of differ) { console.log(`differ ${v.spec} ${v.module}: ${v.why}`); }
    return 0;
  }
}
if (import.meta.main) { process.exitCode = KyrOracleCensus.main(process.argv[2]!); }
