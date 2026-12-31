#!/usr/bin/env bun
// The spec files of a lane of the suite (test/lanes.json), one to a line, for the night's shards to run: `push`, the
// quick ones (the files under its budget by their kept times, test/small, the specs not yet timed, the sentinels), or
// `rest`, everything else; `all`, the full suite, which runs nightly (lanes.yml); `branch`, the full suite but the
// night's own (test/lanes.json's night), which a run asked for on a branch runs; `browser`, the browser specs;
// `images`, the specs that read the image bytes in assets/ (named *-images.test.ts), which the night's images job alone
// runs, on a full checkout, every other job and a builder's worktree being without assets/
// (scripts/machine/worktree.sh);
// `quarantine`, the specs held out of all of them (test/quarantine.json), run only by the optional quarantine workflow.
// The adventures' own specs (test/adventures.test.ts) are in none of them: scripts/test-adventures.sh shards them.
//   bun scripts/test-lane.ts push|rest|all|branch|browser|images|quarantine [--sum]
//   … --shard=k/n   the k-th of n shares, dealt by the kept times, the dearest first (SmallLane.dealt): bun's own
//                   --shard with --timings gives each share neighbours by name, so that dear neighbours stay together
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';
import { SmallLane } from './small-lane';
import { TimingsFromCi } from './timings-from-ci';

interface Held { files: Record<string, { since: string; why: string; lower: string }> }
interface Lanes {
  push: { under: number; sentinels: Record<string, string>; away?: Record<string, string> };
  // The night's alone: in `all`, not in `branch`, the lane a branch's run asked for by hand runs (test/lanes.json).
  night?: Record<string, string>;
}
class TestLane {
  static run(args: string[]): number {
    const lane = args.find(a => !a.startsWith('--')) ?? 'push';
    const lanes = JSON.parse(readFileSync('test/lanes.json', 'utf8')) as Lanes;
    const timings = JSON.parse(readFileSync(TimingsFromCi.path, 'utf8')) as { files: Record<string, number> };
    const kept = timings.files;
    // Browser specs are their own job's (KYRIE_BROWSER), and skip without it.
    const held = Object.keys((JSON.parse(readFileSync('test/quarantine.json', 'utf8')) as Held).files);
    // The adventures' own specs' runner is sharded by adventure, not by file, and is in no lane: each of CI's shards
    // runs its share (scripts/test-adventures.sh).
    // A package's own specs (packages/*/test: what the language proves of itself, needing nothing outside it) are the
    // suite's too, and on every push as test/small is.
    const every = [...new Glob('test/**/*.test.ts').scanSync('.'), ...new Glob('packages/*/test/**/*.test.ts').scanSync('.')]
      .sort().filter(s => s !== this.adventures);
    const gone = held.filter(s => !every.includes(s));
    if (gone.length) { console.error(`test/quarantine.json names specs that are not there: ${gone.join(' ')}`); return 1; }
    if (lane === 'quarantine') { return this.print(held, lane, kept, args); }
    if (lane === 'browser' || lane === 'images') {
      const own = lane === 'browser' ? this.browser : this.images;
      const times = lane === 'browser' ? (JSON.parse(readFileSync(TimingsFromCi.browser, 'utf8')) as typeof timings).files : kept;
      return this.print(every.filter(s => own(s) && !held.includes(s)), lane, times, args);
    }
    const specs = every.filter(s => !this.browser(s) && !this.images(s) && !held.includes(s));
    const missing = Object.keys(lanes.push.sentinels).filter(s => !specs.includes(s));
    if (missing.length) { console.error(`test/lanes.json names specs that are not there: ${missing.join(' ')}`); return 1; }
    const pushed = specs.filter(s => this.pushed(s, kept, lanes));
    const chosen = lane === 'all' ? specs : lane === 'branch' ? specs.filter(s => !(s in (lanes.night ?? {})))
      : lane === 'rest' ? specs.filter(s => !pushed.includes(s)) : pushed;
    return this.print(chosen, lane, kept, args);
  }
  static readonly adventures = 'test/adventures.test.ts';
  private static browser(spec: string): boolean { return /-browser\.test\.ts$/.test(spec); }
  // The paintings' and sheets' own bytes (KYRIE_IMAGES), on the one job that checks assets/ out.
  private static images(spec: string): boolean { return /-images\.test\.ts$/.test(spec); }
  private static print(lot: string[], lane: string, kept: Record<string, number>, args: string[]): number {
    const shard = args.find(a => a.startsWith('--shard='));
    const [k, n] = (/^--shard=(\d+)\/(\d+)$/.exec(shard ?? '--shard=1/1') ?? []).slice(1).map(Number);
    if (!k || !n || k > n) { console.error(`${shard}: a share is k/n, k from 1 to n`); return 2; }
    const chosen = shard ? SmallLane.dealt(lot, kept, n)[k - 1]! : lot;
    if (args.includes('--sum')) {
      const minutes = chosen.reduce((n, s) => n + (kept[s] ?? 0), 0) / 60000;
      console.log(`${lane}: ${chosen.length} files, ${minutes.toFixed(0)} kept CI-minutes`);
    } else { console.log(chosen.join('\n')); }
    return 0;
  }
  private static pushed(spec: string, kept: Record<string, number>, lanes: Lanes): boolean {
    const ms = kept[spec];
    // Kept off the push lane by name, with the reason (a measure of time that a loaded runner fails): nightly only.
    if (spec in (lanes.push.away ?? {})) { return false; }
    return spec.startsWith('test/small/') || /^packages\/[^/]+\/test\//.test(spec) || ms === undefined
      || ms < lanes.push.under || spec in lanes.push.sentinels;
  }
}
process.exit(TestLane.run(process.argv.slice(2)));
