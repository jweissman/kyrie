import { afterAll, describe, expect, it } from 'bun:test';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// A measure of time has the machine to itself (1 January: three takings of the hall's frames were void, for what others
// had begun beside them). The locks are in a directory of the spec's own.
const dir = mkdtempSync(join(tmpdir(), 'alone-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));
const base = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('KYRIE_HEAVY')));
const ran = () => { try { return readFileSync(join(dir, 'ran'), 'utf8').trim().split('\n'); } catch { return []; } };
describe('a measure that is to be alone (scripts/machine/alone.sh)', () => {
  const spawned = (by: string, most: string, ...what: string[]) => Bun.spawn(['bash', `scripts/machine/${by}`, ...what],
    { stderr: 'pipe', env: { ...base, KYRIE_HEAVY_LOCKS: dir, KYRIE_HEAVY_MAX: '64M', KYRIE_ALONE_MOST: most } });
  it('keeps every other heavy run waiting until it has ended, and is stopped when it takes too long', async () => {
    const measure = spawned('alone.sh', '9', 'sh', '-c', `echo began >> ${dir}/ran; sleep 0.3; echo ended >> ${dir}/ran`);
    while (!ran().length) { await Bun.sleep(50); }
    const suite = spawned('heavy.sh', '5', 'sh', '-c', `echo suite >> ${dir}/ran`);
    expect(await Promise.all([measure.exited, suite.exited])).toEqual([0, 0]);
    expect(ran()).toEqual(['began', 'ended', 'suite']);
    expect(await new Response(measure.stderr).text()).toMatch(/alone.*before[^]*alone.*after/i);
    const long = spawned('alone.sh', '1', 'sleep', '20');
    expect(await long.exited).toBe(124);
  }, 30000);
});
