import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { AdventureSpecLint, type AdventureSpecSet } from '../src/cli/adventure-spec-lint';
import { KyrLint } from '../src/cli/kyr-lint';
import { SpecPlay } from '../src/session/spec-play';
import { Kept } from './support/kept';

// Every adventure's own specs (data/adventures/<id>/specs/*.kyr;
// doc/design/direction-2026-12-01-authoring.md (archived: docs-prune-2026-12-28), "Specs
// that belong to their adventure"), one describe to an adventure: its campaign lints clean, its specs hold the
// doctrine, and each spec is played. An author adds a spec to the adventure's folder and never edits test/.
//   KYRIE_ADVENTURE=leaven[,skeel]   those adventures alone
//   KYRIE_LANE=push|rest             the adventures whose kept time (test/timings.json, by its folder) is under the
//                                    push lane's budget (test/lanes.json), or the rest; all of them otherwise
//   KYRIE_SHARD=k/n                  the k-th of n shards, balanced by the adventures' kept times
//                                    (scripts/test-adventures.sh)
class AdventureShards {
  // Each adventure's kept time, as its specs' folder (data/adventures/<id>/specs) among the files' times.
  static kept(): Record<string, number> {
    const files = (JSON.parse(readFileSync('test/timings.json', 'utf8')) as { files: Record<string, number> }).files;
    return Object.fromEntries(Object.entries(files).flatMap(([f, ms]) => {
      const id = /^data\/adventures\/([^/]+)\/specs$/.exec(f)?.[1];
      return id ? [[id, ms]] : [];
    }));
  }
  static budget(): number { return (JSON.parse(readFileSync('test/lanes.json', 'utf8')) as { push: { under: number } }).push.under; }
  static chosen(all: AdventureSpecSet[], env: Record<string, string | undefined>): AdventureSpecSet[] {
    const named = env.KYRIE_ADVENTURE?.split(',').map(s => s.trim()).filter(Boolean);
    if (named?.length) { return all.filter(s => named.includes(s.id)); }
    const kept = this.kept(), under = this.budget(), lane = env.KYRIE_LANE;
    // An adventure not yet timed is the rest's until its time is kept, so that the push lane holds only what is known.
    const laned = lane === 'push' ? all.filter(s => (kept[s.id] ?? Infinity) < under)
      : lane === 'rest' ? all.filter(s => !((kept[s.id] ?? Infinity) < under)) : all;
    const shard = /^(\d+)\/(\d+)$/.exec(env.KYRIE_SHARD ?? '');
    return shard ? this.shard(laned, kept, Number(shard[1]), Number(shard[2])) : laned;
  }
  // The longest first, each to the shard with the least so far.
  static shard(sets: AdventureSpecSet[], kept: Record<string, number>, k: number, n: number): AdventureSpecSet[] {
    const load = Array.from({ length: n }, () => 0), mine: AdventureSpecSet[] = [];
    const time = (s: AdventureSpecSet) => kept[s.id] ?? 60000;
    for (const s of [...sets].sort((a, b) => time(b) - time(a) || a.id.localeCompare(b.id))) {
      const least = load.indexOf(Math.min(...load));
      load[least]! += time(s);
      if (least === k - 1) { mine.push(s); }
    }
    return mine;
  }
}

const sets = AdventureShards.chosen(AdventureSpecLint.sets(process.cwd()), process.env);
describe('the adventures\' own specs', () => {
  it('are found and chosen for this run', () => {
    expect(AdventureSpecLint.sets(process.cwd()).length).toBeGreaterThan(0);
  });
});
for (const set of sets) {
  describe(`data/adventures/${set.id}`, () => {
    it('holds its specs to the doctrine', () => {
      expect(AdventureSpecLint.findings(set).map(f => `${f.where}: ${f.message}`)).toEqual([]);
    });
    it('lints clean', async () => {
      const findings = await KyrLint.campaign(set.campaign!);
      expect(findings.filter(f => f.level === 'error' || f.level === 'warning').map(f => `${f.check} ${f.where}: ${f.message}`))
        .toEqual([]);
    }, 120000);
    for (const { file, specs } of set.files) {
      for (const spec of specs) {
        // Named by its words alone, as a feature file's scenario names it (Spec: its .kyr, Test: its words).
        it(spec.words, async () => {
          // Begun and played alike once, each spec resumed from the longest prefix another played (Kept.journey).
          await SpecPlay.run(spec, { campaign: AdventureSpecLint.campaign(set, spec)!, walks: set.walks, file,
            openings: set.openings, start: (c, seed, o) => Kept.journey(c, seed, o) });
        }, 600000);
      }
    }
  });
}
