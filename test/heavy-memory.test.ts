import { afterAll, describe, expect, it } from 'bun:test';
import { mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// A heavy run begins only where the memory it may take is there (scripts/machine/heavy.sh; the lead, 30 December:
// "heavy.sh waits, and says so, while the memory available is below the run's ceiling. It must not wait for ever: after
// ten minutes it says what holds the memory and goes on waiting, and a landing's gate still goes first"; OR-13823). The
// memory is a file of the spec's own, and the locks its own directory's. The slots want systemd-run
// and flock, as this machine and the runners have.
const dir = mkdtempSync(join(tmpdir(), 'heavy-')), meminfo = join(dir, 'meminfo');
afterAll(() => rmSync(dir, { recursive: true, force: true }));
const available = (gb: number) => {
  writeFileSync(`${meminfo}.new`, `MemTotal: 20000000 kB\nMemAvailable: ${gb * 1024 * 1024} kB\n`);
  renameSync(`${meminfo}.new`, meminfo);
};
const run = (name: string, env: Record<string, string> = {}) => {
  const base = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('KYRIE_HEAVY')));
  const child = Bun.spawn(['bash', 'scripts/machine/heavy.sh', 'sh', '-c', `echo ${name} >> ${dir}/ran`], { stderr: 'pipe',
    env: { ...base, KYRIE_HEAVY_LOCKS: dir, KYRIE_HEAVY_MEMINFO: meminfo, KYRIE_HEAVY_NAP: '0.1', KYRIE_HEAVY_MAX: '2G', ...env } });
  return { child, said: new Response(child.stderr).text() };
};
const ran = () => { try { return readFileSync(join(dir, 'ran'), 'utf8').trim().split('\n'); } catch { return []; } };
describe('a heavy run where the memory is gone', () => {
  it('waits, says what for and what holds it, and begins when there is enough', async () => {
    available(1);
    const { child, said } = run('waited', { KYRIE_HEAVY_PATIENCE: '1' });
    await Bun.sleep(2500);
    expect(ran()).toEqual([]);
    available(3);
    expect(await child.exited).toBe(0);
    expect(ran()).toEqual(['waited']);
    expect(readFileSync(join(dir, 'heavy.log'), 'utf8')).toMatch(/^\S+T\S+ [2-9] \S+ sh -c echo waited/);
    expect(await said).toMatch(/waiting: 1024 MB of memory available, and this run may take 2048 MB\n/);
    expect(await said).toMatch(/waiting still: [^\n]*What holds the most:\n +\d+ MB +\d+ \S/);
  }, 20000);
  it('keeps a gate\'s turn while it waits, though a smaller run would fit', async () => {
    rmSync(join(dir, 'ran'), { force: true });
    available(1);
    const gate = run('gate', { KYRIE_HEAVY_FIRST: '1' });
    await Bun.sleep(700);
    const small = run('small', { KYRIE_HEAVY_MAX: '512M' });
    await Bun.sleep(1500);
    expect(ran()).toEqual([]);
    available(3);
    expect(await Promise.all([gate.child.exited, small.child.exited])).toEqual([0, 0]);
    expect(ran()).toEqual(['gate', 'small']);
  }, 30000);
  it('asks nothing inside a slot already held', async () => {
    rmSync(join(dir, 'ran'), { force: true });
    available(0);
    expect(await run('held', { KYRIE_HEAVY_HELD: '1' }).child.exited).toBe(0);
    expect(ran()).toEqual(['held']);
  }, 10000);
});
describe('the whole tree\'s typecheck and lint', () => {
  it('take a slot by themselves', () => {
    const { scripts } = JSON.parse(readFileSync('package.json', 'utf8')) as { scripts: Record<string, string> };
    expect(['typecheck', 'lint', 'lint:fix'].filter(s => !/^(KYRIE_HEAVY_MAX=3G )?scripts\/machine\/heavy\.sh /.test(scripts[s]!))).toEqual([]);
  });
});
