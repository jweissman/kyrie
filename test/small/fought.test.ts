import { describe, expect, it } from 'bun:test';
import type { Battle } from '../../src/battle';
import { Fought } from '../../src/campaign/fought';

// A command hands out each fight in it and is gone on with after it, whoever fights them (Fought, OR-11502): at once,
// or as a player does, a turn at a time.
const fight = (name: string) => ({ name }) as unknown as Battle;
function* command(log: string[]): Generator<Battle, string, void> {
  log.push('begun');
  yield fight('the ambush');
  log.push('between');
  try { yield fight('the watch'); } catch (error) { log.push(`undone: ${(error as Error).message}`); throw error; }
  return 'settled';
}
describe('a command and the fights in it', () => {
  it('is one account, its fights fought at once or waited on', async () => {
    const at: string[] = [], waited: string[] = [], named = (b: Battle) => (b as unknown as { name: string }).name;
    expect(Fought.through(command(at), b => { at.push(named(b)); })).toBe('settled');
    const slow = (b: Battle) => Promise.resolve().then(() => { waited.push(named(b)); });
    expect(await Fought.during(command(waited), slow)).toBe('settled');
    expect(waited).toEqual(at);
    expect(at).toEqual(['begun', 'the ambush', 'between', 'the watch']);
  });
  it('has a fight that throws thrown into it where it stands, which undoes itself and throws the same', async () => {
    const at: string[] = [], waited: string[] = [];
    const breaks = (b: Battle) => { if ((b as unknown as { name: string }).name === 'the watch') { throw new Error('dice'); } };
    expect(() => Fought.through(command(at), breaks)).toThrow('dice');
    await expect(Fought.during(command(waited), b => Promise.resolve().then(() => breaks(b)))).rejects.toThrow('dice');
    expect([at.at(-1), waited.at(-1)]).toEqual(['undone: dice', 'undone: dice']);
  });
});
