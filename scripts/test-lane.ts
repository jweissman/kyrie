#!/usr/bin/env bun
// The spec files of a lane of the suite (test/lanes.json), one to a line, for the night's shards to run: `push`, the
// quick ones (the files under its budget by their kept times, test/small, the specs not yet timed, the sentinels), or
// `rest`, everything else; `all`, the full suite, which runs nightly (lanes.yml); `branch`, the full suite but the
// night's own (test/lanes.json's night), which a run asked for on a branch runs; `browser`, the browser specs;
// `images`, the specs that read the image bytes in assets/ (named *-images.test.ts), which the night's images job alone
// runs, on a full checkout, every other job and a builder's worktree being without assets/
// (scripts/machine/worktree.sh);
// `week`, the few long walks whose claim cheaper specs hold each night (test/lanes.json's week, which names them;
// DR-680), played by weekly.yml and by no night;
// `quarantine`, the specs held out of all of them (test/quarantine.json), run only by the optional quarantine workflow.
// The adventures' own specs (test/adventures.test.ts) are in none of them: scripts/test-adventures.sh shards them.
//   bun scripts/test-lane.ts push|rest|all|branch|week|browser|images|quarantine [--sum]
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';

interface Held { files: Record<string, { since: string; why: string; lower: string }> }
export interface Lanes {
  push: { under: number; sentinels: Record<string, string>; away?: Record<string, string> };
  // The night's alone: in `all`, not in `branch`, the lane a branch's run asked for by hand runs (test/lanes.json).
  night?: Record<string, string>;
  // The week's alone, in no other lane: why, and the specs that hold its claim each night.
  week: Record<string, { why: string; nightly: string[] }>;
}
export class TestLane {
  // The lanes that between them hold every spec, each spec in one (test/small/push-lane). The others are parts of
  // `all`.
  static readonly whole = ['all', 'week', 'browser', 'images', 'quarantine'] as const;
  static readonly adventures = 'test/adventures.test.ts';
  static readonly lanes = JSON.parse(readFileSync('test/lanes.json', 'utf8')) as Lanes;
  static readonly kept = (JSON.parse(readFileSync('test/timings.json', 'utf8')) as { files: Record<string, number> }).files;
  private static readonly held = Object.keys((JSON.parse(readFileSync('test/quarantine.json', 'utf8')) as Held).files);
  // The adventures' own specs' runner is sharded by adventure, not by file, and is in no lane: each of CI's shards
  // runs its share (scripts/test-adventures.sh).
  // A package's own specs (packages/*/test: what the language proves of itself, needing nothing outside it) are the
  // suite's too, and on every push as test/small is.
  static readonly every = [...new Glob('test/**/*.test.ts').scanSync('.'),
    ...new Glob('packages/*/test/**/*.test.ts').scanSync('.')].sort().filter(s => s !== this.adventures);
  static of(lane: string): string[] {
    const { night = {}, week } = this.lanes;
    switch (lane) {
      case 'quarantine': return this.held;
      case 'week': return Object.keys(week);
      // Browser specs are their own job's (KYRIE_BROWSER), and skip without it.
      case 'browser': return this.every.filter(s => this.browser(s) && !this.held.includes(s));
      case 'images': return this.every.filter(s => this.images(s) && !this.held.includes(s));
      case 'all': return this.every.filter(s => !this.browser(s) && !this.images(s) && !this.held.includes(s)
        && !(s in week));
      case 'branch': return this.of('all').filter(s => !(s in night));
      case 'rest': return this.of('all').filter(s => !this.pushed(s));
      case 'push': return this.of('all').filter(s => this.pushed(s));
      default: throw new Error(`no lane ${lane}`);
    }
  }
  static run(args: string[]): number {
    const lane = args.find(a => !a.startsWith('--')) ?? 'push';
    const named = { quarantine: this.held, lanes: [...Object.keys(this.lanes.push.sentinels), ...this.of('week')] };
    for (const [file, specs] of Object.entries(named)) {
      const gone = specs.filter(s => !this.every.includes(s));
      if (!gone.length) { continue; }
      console.error(`test/${file}.json names specs that are not there: ${gone.join(' ')}`);
      return 1;
    }
    const chosen = this.of(lane);
    if (args.includes('--sum')) {
      const minutes = chosen.reduce((n, s) => n + (this.kept[s] ?? 0), 0) / 60000;
      console.log(`${lane}: ${chosen.length} files, ${minutes.toFixed(0)} kept CI-minutes`);
    } else { console.log(chosen.join('\n')); }
    return 0;
  }
  private static browser(spec: string): boolean { return /-browser\.test\.ts$/.test(spec); }
  // The paintings' and sheets' own bytes (KYRIE_IMAGES), on the one job that checks assets/ out.
  private static images(spec: string): boolean { return /-images\.test\.ts$/.test(spec); }
  private static pushed(spec: string): boolean {
    const ms = this.kept[spec], { under, sentinels, away = {} } = this.lanes.push;
    // Kept off the push lane by name, with the reason (a measure of time that a loaded runner fails): nightly only.
    if (spec in away) { return false; }
    return spec.startsWith('test/small/') || /^packages\/[^/]+\/test\//.test(spec) || ms === undefined
      || ms < under || spec in sentinels;
  }
}
if (import.meta.main) { process.exit(TestLane.run(process.argv.slice(2))); }
