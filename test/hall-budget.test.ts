import { afterAll, beforeAll, describe, expect, it, spyOn } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { HallBudget } from '../scripts/survival/hall-budget';

// The budget of the hall's frame judges three things apart (OR-14393, OR-14344): dearer than it was, over the line,
// and how many frames come late.
describe('the budget of a frame of the hall', () => {
  let dir = '', n = 0;
  const said: string[] = [];
  const log = spyOn(console, 'log').mockImplementation((...all: unknown[]) => { said.push(all.join(' ')); });
  const table = spyOn(console, 'table').mockImplementation(() => undefined);
  beforeAll(async () => { dir = await mkdtemp(join(tmpdir(), 'hall-budget-')); });
  afterAll(async () => { log.mockRestore(); table.mockRestore(); await rm(dir, { recursive: true }); });
  const kept = async (held: object): Promise<string> => {
    const path = join(dir, `${n += 1}.json`);
    await Bun.write(path, JSON.stringify(held)); return path;
  };
  const told = async (path: string, ms: number, lowers = false, late = 0): Promise<string | undefined> => {
    const all = { middle: ms, '9 in 10': ms, '99 in 100': ms, worst: ms }, budget = new HallBudget(path);
    const gaps = Array.from({ length: 100 }, (_, i) => i < late ? 50 : 16.7);
    budget.takes(16, { script: all, card: ms, rules: all, gaps });
    said.length = 0;
    return budget.told(lowers);
  };
  it('fails where nothing was ever held, however fast it is, and says so', async () => {
    expect(await told(await kept({}), 1)).toContain('was never held');
  });
  it('fails what is dearer than it was, and only that', async () => {
    const path = await kept({});
    await told(path, 5, true);
    expect(await told(path, 5.2)).toBeUndefined();
    expect(await told(path, 7)).toContain('dearer: 7, held at 5');
  });
  it('tells what is over the line, though it is no dearer than it was', async () => {
    const path = await kept({});
    await told(path, 100, true);
    expect(await told(path, 100)).toBeUndefined();
    expect(said.join()).toContain('not met: 4 of 5');
  });
  it('fails frames that come late, which no middle shows', async () => {
    const path = await kept({});
    await told(path, 5, true);
    expect(await told(path, 5, false, 3)).toContain('late, in 100 at level 16 is dearer: 3, held at 0');
  });
});
