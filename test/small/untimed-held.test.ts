import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';

// A spec file with no time kept (test/timings.json) is in the push lane whatever it costs (scripts/test-lane.ts), and
// falls to whichever shard: by 3 December 744 had none, 87 of them over the push lane's ten seconds (one at nearly
// seven minutes), and the push lane had grown to 85 CI-minutes against its 20 kept (OR-7494). Their times are kept from
// a run (`bun scripts/timings-from-ci.ts <run id>`) before they pass this many.
const most = 120;
describe('the spec files with no time kept', () => {
  it('are at most 120 outside test/small and the packages', () => {
    const kept = (JSON.parse(readFileSync('test/timings.json', 'utf8')) as { files: Record<string, number> }).files;
    const specs = [...new Bun.Glob('test/**/*.test.ts').scanSync('.')]
      .filter(s => !s.startsWith('test/small/') && !s.startsWith('test/support/') && !/-(?:browser|images)\.test\.ts$/.test(s));
    const untimed = specs.filter(s => kept[s] === undefined);
    expect(untimed.length).toBeLessThanOrEqual(most);
  });
});
