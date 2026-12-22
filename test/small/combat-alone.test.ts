import { describe, expect, it } from 'bun:test';
import { CombatAlone } from '../../scripts/combat-alone';
import { Components } from '../../scripts/components';

// The rules and the fights are compiled and proved with nothing of the campaign, nor of anything over it (OR-8703;
// scripts/combat-alone.ts): a type imported upward had brought some 130 of its files into a compile of theirs.
describe('the rules and the fights alone', () => {
  const run = (spec: string) => Bun.spawnSync(['bun', `--config=${CombatAlone.boot}`, 'test', `./${spec}`],
    { stdout: 'ignore', stderr: 'pipe' });
  it('are compiled with no file of the campaign, the player, the setting or a client', () => {
    const above = ['campaign', 'session', 'presentation', 'player', 'world', 'clients', undefined];
    const brought = [...CombatAlone.compiled()].filter(([file]) => above.includes(Components.of(file)));
    expect(brought.map(([file, by]) => `${file} (by ${by})`)).toEqual([]);
  });
  it('are proved by specs of theirs run with no campaign loaded, where a spec that loads one is refused', () => {
    expect(CombatAlone.specs()).toContain('test/bless.test.ts');
    expect(run('test/bless.test.ts').exitCode).toBe(0);
    const refused = run('test/small/command-ledger.test.ts');
    expect(refused.exitCode).not.toBe(0);
    expect(refused.stderr.toString()).toContain('stand without the campaign');
  }, 20_000);
});
