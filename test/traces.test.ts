import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PlayTool } from '../src/cli/play-tool';
import { Traces, type Kept } from '../src/cli/traces';

// Play kept as regression tests (brief X): each trace of test/fixtures/traces, kept by `kyrie play … --keep <name>`
// or `kyrie keep <transcript.json> <name>`, played again, and held to where it came to when it was kept.
// Re-pinned: wren-tower-climbed's digests (three steps) by scripts/trace-repin.ts, 30 November (guard-1130,
// OR-4703): a creature's gear id holds no slash now (Overlays.gearId: shortbow/small is ..._shortbow_small), which
// moves the world's key where a small folk's gear is; every event of the replay and of the golden walk, its turns
// said, rule firings and outcomes, came out the same with only those ids read alike.
// Re-pinned again, 2 December (integrate-1202): the three provinces placed late (the Candlewood, Ostrel Mere, the
// Skirl) move the world's key; the replay comes where it came.
// Re-pinned again, 7 December (common-1207, OR-7704): the first country and its first town are named in Common now
// (Gothgiba is Highburgh, Barzelrehes Ironedge), variety over pins; the replay comes where it came.
// Re-pinned again, 6 December (town-1210, OR-7930): the first town's own encounters (the children's game and the wax
// under the door, seen on the green) teach the company on its first step; variety over pins; it comes where it came.
// Re-pinned again, 7 December (purse-1213, OR-7390): the gnolls who wait to come into a deep site's first level are
// diggers under every kind of deep, not the barrow's alone, and wren's country holds workings (w9's adit) whose
// newcomers wait from the start, so the world's key moves at the first step; the three steps (the green, the shrine,
// the climb to its view) go nowhere near them, and it comes where it came.
// Re-pinned again, 7 December (purse2-1214, OR-7390): the barrow's gnolls carry what they dug out of it, the barrow's
// own finds, and a barrow of wren's country holds them from the start, so the world's key moves at the first step;
// the same three steps go nowhere near it, and it comes where it came (the shrine, watch 1, the same words).
describe('kept traces', () => {
  const kept = readdirSync(Traces.dir).filter(f => f.endsWith('.json') && !f.endsWith('.transcript.json'));
  for (const file of kept) {
    it(`come to what they came to: ${Traces.named(file)}`, async () => {
      const k = JSON.parse(readFileSync(join(Traces.dir, file), 'utf8')) as Kept;
      const came = k.play ? await PlayTool.again(k.play) : await Traces.transcript(join(Traces.dir, k.transcript!));
      expect(came).toEqual({ at: k.at, watch: k.watch, told: k.told });
    }, 120000);
  }
});
