import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Life, SoakRun } from './soak';

// What the long-horizon runs say (OR-7364): each life a row, a run's table, the survival table of calling × longest
// life over the history kept, and the one line the health page reports beside its meter, never scored ("longest life:
// warrior 23 days, mage 4 …"). Imports only types, so that the health page's writer reads it cheaply.
// The soak workflow's last job merges its lives (each calling's job writes its own soak.json) into one run, a line of
// the history kept:
//   bun scripts/soak/reading.ts --merge <directory of soak.json files> --history <file>
export class SoakReading {
  static row(l: Life): string {
    const how = l.end === 'died' ? `died of ${l.cause ?? 'unknown'}` : l.end === 'stuck' ? 'stuck'
      : l.end === 'threw' ? 'ended by a throw' : `alive at the ${l.end} cap`;
    return `${l.calling} on ${l.seed}: ${l.days} days, ${l.expeditions} expeditions, deepest level ${l.deepest + 1}, `
      + `level ${l.level}, ${l.coin} coin, ${how}; ${l.turns} turns in ${Math.round(l.ms / 1000)} s`
      + (l.broken ? `; ${l.broken} breaches, the first at turn ${l.breaches[0]?.turn}` : '');
  }
  static report(run: SoakRun): string[] {
    const out = [`## Long-horizon soak, run ${run.run} at ${run.sha} (caps: ${run.cap.days} days, ${run.cap.trips} expeditions)`,
      '', '| calling | seed | days | expeditions | deepest | level | coin | end | turns |', '|---|---|---|---|---|---|---|---|---|',
      ...run.lives.map(l => `| ${l.calling} | ${l.seed} | ${l.days} | ${l.expeditions} | ${l.deepest + 1} | ${l.level} | `
        + `${l.coin} | ${l.end === 'died' ? `died: ${l.cause ?? '?'}` : l.end} | ${l.turns} |`)];
    const broken = run.lives.filter(l => l.broken);
    if (broken.length) {
      out.push('', '### Breaches (each played again by its line)');
      for (const l of broken) {
        out.push('', `${l.calling} on ${l.seed}, ${l.broken} breaches: \`${l.replay}\``);
        for (const b of l.breaches) { out.push(`- turn ${b.turn} (expedition ${b.trip}), ${b.command}: ${b.kind}: ${b.message}`); }
      }
    }
    return out;
  }
  static read(path: string): SoakRun[] {
    if (!existsSync(path)) { return []; }
    return readFileSync(path, 'utf8').split('\n').filter(Boolean).flatMap(line => {
      try { return [JSON.parse(line) as SoakRun]; } catch { return []; }
    });
  }
  // Each calling's longest life over the runs, longest first.
  static longest(runs: readonly SoakRun[]): Life[] {
    const best = new Map<string, Life>();
    for (const l of runs.flatMap(r => r.lives)) {
      const was = best.get(l.calling);
      if (!was || l.days > was.days) { best.set(l.calling, l); }
    }
    return [...best.values()].sort((a, b) => b.days - a.days);
  }
  static table(runs: readonly SoakRun[]): string[] {
    return ['| calling | longest life | seed | expeditions | lives | deaths |', '|---|---|---|---|---|---|',
      ...this.longest(runs).map(l => {
        const all = runs.flatMap(r => r.lives).filter(x => x.calling === l.calling);
        return `| ${l.calling} | ${l.days} days | ${l.seed} | ${l.expeditions} | ${all.length} | `
          + `${all.filter(x => x.end === 'died').length} |`;
      })];
  }
  // How a life ended, said beside its length: a life stopped at a cap is alive, never a death (the owner, 12
  // December: "Why do you think none of the classes makes it beyond 2 months?": four of six had reached the 60-day cap
  // alive, two the 60-expedition cap).
  private static readonly ends: Record<Life['end'], string> = { died: 'died', days: 'alive at the day cap',
    trips: 'alive at the trip cap', budget: 'alive at the time budget', stuck: 'stuck', threw: 'threw' };
  static ended(l: Life): string { return this.ends[l.end]; }
  // The health page's line: the longest life of each calling, the lives read and the breaches among them.
  static said(runs: readonly SoakRun[]): string | undefined {
    const lives = runs.flatMap(r => r.lives);
    if (!lives.length) { return undefined; }
    const broken = lives.filter(l => l.broken).length;
    return `longest life: ${this.longest(runs).map(l => `${l.calling} ${Math.round(l.days)} days (${this.ended(l)})`)
      .join(', ')}; `
      + `${lives.length} lives over ${runs.length} runs, ${broken} with a broken invariant`;
  }
  // The runs written under a directory (each calling's job's soak.json), as one run: its lives in the callings' order.
  static merge(dir: string): SoakRun | undefined {
    const files = this.files(dir), runs = files.flatMap(f => this.read(f));
    const first = runs[0];
    return first && { ...first, lives: runs.flatMap(r => r.lives) };
  }
  private static files(dir: string): string[] {
    if (!existsSync(dir)) { return []; }
    return readdirSync(dir).sort().flatMap(n => {
      const p = join(dir, n);
      return statSync(p).isDirectory() ? this.files(p) : n.endsWith('.json') ? [p] : [];
    });
  }
  static option(args: string[], name: string): string | undefined {
    const i = args.indexOf(name);
    return i >= 0 ? args[i + 1] : undefined;
  }
  static main(args: string[]): number {
    const dir = this.option(args, '--merge'), history = this.option(args, '--history');
    const run = dir ? this.merge(dir) : undefined;
    if (run && history) { mkdirSync(dirname(history), { recursive: true }); appendFileSync(history, `${JSON.stringify(run)}\n`); }
    const runs = history ? this.read(history) : run ? [run] : [];
    const lines = [...run ? this.report(run) : ['No soak run to merge.'], '',
      `## Survival: each calling's longest life over ${runs.length} runs`, '', ...this.table(runs), '',
      this.said(runs) ?? 'No lives yet.'];
    console.log(lines.join('\n'));
    if (process.env.GITHUB_STEP_SUMMARY) { appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${lines.join('\n')}\n`); }
    return run ? 0 : 1;
  }
}

if (import.meta.main) { process.exit(SoakReading.main(process.argv.slice(2))); }
