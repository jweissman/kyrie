import { describe, expect, it } from 'bun:test';
import { KeptLives, type KeptLife } from '../scripts/story-graph/kept-lives';
import { LivedChecks } from '../scripts/story-graph/lived-checks';

// Play kept as regression tests (brief X): each trace of test/fixtures/traces, kept by `kyrie play … --keep <name>`
// or `kyrie keep <transcript.json> <name>`, played again, and held to where it came to when it was kept.
// Held to the place, the watch and the words, and to no checksum of the world on the way: every rule or fact given to
// all worlds had moved those, and this file had noted each re-pin of a trace that came where it came (OR-14016).
// Each held too to its world's graph, read from its declarations alone (OR-13683): what a life came to, no graph of its
// world may say none can.
describe('kept traces', () => {
  for (const name of KeptLives.names()) {
    let life: Promise<KeptLife> | undefined;
    const lived = () => life ??= KeptLives.of(name);
    it(`come to what they came to: ${name}`, async () => {
      const { came, kept } = await lived();
      expect(came).toEqual(kept);
    }, 120000);
    it(`come to nothing the graph of their world says none can: ${name}`, async () => {
      const { graph, life: of } = await lived();
      expect(new LivedChecks(graph).misses(of)).toEqual([]);
      expect(of.acts.size).toBeGreaterThan(0);
    }, 120000);
  }
});
