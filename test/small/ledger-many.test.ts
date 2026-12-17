import { describe, expect, it } from 'bun:test';

// A country's distances, measured or made again, in a stack as small as a browser's worker gives (OR-9640): s0's first
// country had come to 72,630 distances once every province's way in stood in the first town's hex (OR-8125), and
// Ledger.measures spread them as the arguments of one push, past what Chromium's engine worker takes: "Maximum call
// stack size exceeded" for every life begun there (the deployed health page red from e626725b0, and the browser lane's
// set-outs timed out waiting on a frame that had failed). Here 50,000, in a child whose stack (400 KB) takes no more
// than some 40,000 arguments to a call; the same with no limit is the ledger's own spec (ledger-restore).
class Many {
  static readonly n = 50000;
  static readonly script = `
    import { Content } from './src/content';
    import { NodeBundleSource } from './src/campaign/node-bundle-source';
    import { Composition } from './src/world/compose/composition';
    import { Ledger } from './src/world/compose/ledger';
    const vocabulary = await Composition.vocabulary(Content.vocabulary(), NodeBundleSource.shared);
    const values = Array.from({ length: ${Many.n} }, (_, i) => ({ fact: 'hours', args: ['p' + i, 'q' + i], value: i % 9 }));
    const made = new Ledger(vocabulary);
    made.measures(values, { by: 'ledger-many' });
    const again = Ledger.restore(vocabulary, made.commitments);
    console.log(JSON.stringify([made.commitments.length, again.commitments.length, again.number('hours', 'p7', 'q7')]));`;
}
describe('a ledger of many distances, in a small stack', () => {
  it('measures them and makes them again, none spread as the arguments of one call', () => {
    const run = Bun.spawnSync(['bun', '-e', Many.script], { cwd: `${import.meta.dir}/../..`,
      env: { ...process.env, BUN_JSC_maxPerThreadStackUsage: '400000' } });
    const said = run.stdout.toString().trim().split('\n').at(-1);
    expect([run.exitCode, said, run.stderr.toString().match(/RangeError[^\n]*/)?.[0]])
      .toEqual([0, JSON.stringify([Many.n, Many.n, 7]), undefined]);
  }, 30000);
});
