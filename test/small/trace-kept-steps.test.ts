import { describe, expect, it } from 'bun:test';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Traces } from '../../src/cli/traces';

// A trace is kept only where anyone can play it again (AU-43): a door's trace, kept with `--steps /tmp/s5k.json`,
// could be played nowhere else. Its steps read from outside the repository, `kyrie play --keep` refuses it, naming the
// file; from within, or with no steps file, it keeps it.
describe('a trace kept', () => {
  const root = mkdtempSync(join(tmpdir(), 'kept-'));
  const came = { at: 'yard', watch: 0, told: '' };
  it('is refused where its steps are read from outside the repository', async () => {
    expect(Traces.outside(['m.kyr', '--steps', '/tmp/s5k.json'], root)).toBe('/tmp/s5k.json');
    expect(Traces.outside(['m.kyr', '--steps', '../elsewhere.json'], root)).toBe('../elsewhere.json');
    await expect(Traces.keep('door', { play: ['m.kyr', '--steps', '/tmp/s5k.json'], ...came }, root))
      .rejects.toThrow('outside the repository');
  });
  it('is kept where its steps are the repository\'s, or where it has none', async () => {
    expect(Traces.outside(['m.kyr', '--steps', 'test/fixtures/a-place/steps.json'], root)).toBeUndefined();
    expect(Traces.outside(['m.kyr', 'Light a torch'], root)).toBeUndefined();
    expect(await Traces.keep('door', { play: ['m.kyr', 'Light a torch'], ...came }, root)).toContain('door.json');
  });
});
