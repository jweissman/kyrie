import { describe, expect, it } from 'bun:test';
import { HealthWalk } from '../src/frame/health-walk';

// A life begun on the health page's seed (s0, HealthWalk.begin) through the engine's host, in a stack no larger than
// the one the page's engine worker runs in (OR-9640). Begun so in Chromium's worker, s0's first country had failed
// with "Maximum call stack size exceeded" once every province's way in stood in the first town's hex (OR-8125: its
// distances 44,310 -> 72,630, spread as the arguments of one call): the deployed health page red from e626725b0, and
// the browser lane's lives set out on generated worlds timed out waiting on frames that had failed (landing-fold,
// steady-start, standing-set-out, first-scene, way-out and play-first-act). Headless, with Bun's own stack, it had
// passed. 600 KB here: the begin before the mend fails in it, 81a88d0ba's passes, and the mend passes at 300 KB.
class Stacked {
  static readonly stack = '600000';
  static readonly script = `
    import './src/boot/preload';
    import { EngineHost } from './web/engine/engine-host';
    const frame = await new EngineHost(() => {}).handle(${JSON.stringify(HealthWalk.begin)});
    console.log(JSON.stringify({ place: frame.screen.place.name }));
    process.exit(0);`;
}
describe('a life begun in a stack the size of the page engine worker\'s', () => {
  it('is begun on the health page\'s seed, its first place drawn', () => {
    const run = Bun.spawnSync(['bun', '-e', Stacked.script], { cwd: `${import.meta.dir}/..`,
      env: { ...process.env, BUN_JSC_maxPerThreadStackUsage: Stacked.stack } });
    const said = run.stdout.toString().trim().split('\n').at(-1) ?? '', err = run.stderr.toString();
    expect([run.exitCode, err.match(/RangeError[^\n]*/)?.[0]]).toEqual([0, undefined]);
    expect(JSON.parse(said).place).toBeTruthy();
  }, 60000);
});
