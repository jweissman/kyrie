#!/usr/bin/env bun
// The suite's kept time (test/timings.json), whole and by the aspect of the game it is spent on (the owner, 30
// December: "our test load could be much more economically distributed across features/regressions/things we actually
// care about"; OR-13828). The whole is a ratchet (ratchets.json: suite.minutes) that only falls, by the half hour, so
// that a cheap spec lands without another cut for it, and an hour of dear ones does not. By aspect it is said and not
// held: a spec's time falls to the aspects whose scenarios name it (doc/features), shared alike among them, and to
// nobody where none does.
// The browser specs' times are kept apart (test/browser-timings.json), by which the browser lane's shards are balanced,
// and held by a ratchet of their own (browser.minutes): of 121 of them 67 had no time, and most of the others one of a
// run that had skipped them, some tenths of a second for minutes, so that all of them together told for five minutes of
// the suite's and were nearer to 146.
//   bun scripts/kept-time.ts
import { readFileSync } from 'node:fs';
import { FeatureFiles, type FeatureFile } from './features/file';

export type Times = Readonly<Record<string, number>>;
export interface Spent { aspect: string; minutes: number; specs: number }
export class KeptTime {
  static readonly path = 'test/timings.json';
  static readonly browser = 'test/browser-timings.json';
  static readonly nobody = 'named by no scenario';
  static times(path = this.path): Times { return (JSON.parse(readFileSync(path, 'utf8')) as { files: Times }).files; }
  static minutes(times = this.times()): number {
    return Math.ceil(Object.values(times).reduce((n, ms) => n + ms, 0) / 60_000);
  }
  // What the ratchet holds: the half hour the whole comes within.
  static held(times = this.times()): number { return Math.ceil(this.minutes(times) / this.step) * this.step; }
  static readonly step = 30;
  // The aspects each spec's scenarios stand under.
  static named(files: readonly FeatureFile[]): Map<string, Set<string>> {
    const out = new Map<string, Set<string>>();
    for (const f of files) {
      const aspect = f.path.split('/').at(-2)!;
      for (const { spec } of f.scenarios.flatMap(scenario => FeatureFiles.proofs(scenario))) {
        if (spec) { out.set(spec, (out.get(spec) ?? new Set()).add(aspect)); }
      }
    }
    return out;
  }
  static byAspect(times: Times, named: ReadonlyMap<string, ReadonlySet<string>>): Spent[] {
    const out = new Map<string, Spent>();
    for (const [spec, ms] of Object.entries(times)) {
      const aspects = [...named.get(spec) ?? [this.nobody]];
      for (const aspect of aspects) {
        const spent = out.get(aspect) ?? { aspect, minutes: 0, specs: 0 };
        out.set(aspect, { aspect, minutes: spent.minutes + ms / 60_000 / aspects.length, specs: spent.specs + 1 });
      }
    }
    return [...out.values()].sort((a, b) => b.minutes - a.minutes);
  }
  static table(spent: readonly Spent[]): string {
    const whole = spent.reduce((n, s) => n + s.minutes, 0);
    return ['| aspect | minutes | of the whole | specs |', '|---|---|---|---|', ...spent.map(s =>
      `| ${s.aspect} | ${s.minutes.toFixed(0)} | ${Math.round(100 * s.minutes / whole)}% | ${s.specs} |`)].join('\n');
  }
}
if (import.meta.main) {
  const times = KeptTime.times();
  console.log(`the suite's kept time: ${KeptTime.minutes(times)} minutes, and the browser specs' ${
    KeptTime.minutes(KeptTime.times(KeptTime.browser))}\n`);
  console.log(KeptTime.table(KeptTime.byAspect(times, KeptTime.named(FeatureFiles.all('.')))));
}
