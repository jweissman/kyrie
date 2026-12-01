import { describe, expect, it } from 'bun:test';
import { copyFileSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ScenePlay } from '../../src/cli/scene-play';

// `bin/kyrie scene play <file> [--watch]` (OR-5636, the studio's first tier): a script played at once in the
// terminal's plain lines from its head (the company put at its place), each step by the label a player sees, what is
// offered after listed; and played again from its head on every save, a fault said at the script's own line.
const fixture = join(import.meta.dir, '../fixtures/scene/street-debts.scene');
describe('a scene script played from the terminal', () => {
  it('plays a script from its head by the labels a player sees', async () => {
    const lines: string[] = [];
    const failed = await ScenePlay.main([fixture, 'Wait a while', "It's time to hand them over, Diego."],
      l => lines.push(l));
    expect(failed).toBe(0);
    expect(lines[0]).toStartWith('-- at wayworncult__street: You are facing a grave dilemma.');
    expect(lines).toContain("[It's time to hand them over, Diego.] ‘Fine,’ says Diego. ‘Take them.’");
    expect(lines).toContain('  Sonya, the fixer: You did well, Sonya.');
  });
  it('plays an adventure\'s script in the campaign that installs it, at the script\'s place', async () => {
    const lines: string[] = [];
    expect(await ScenePlay.main(['data/adventures/leaven/folk.scene'], l => lines.push(l))).toBe(0);
    expect(lines[0]).toStartWith('-- at leaven__deck: The Mild Intention lies at her quay');
    expect(lines).toContain('  Ysmay Dreel, who pilots the Mild Intention: Ask Ysmay for a berth');
  });
  it('plays it again from its head on a save, and says a fault at the script\'s line', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'scene-play-')), file = join(dir, 'street-debts.scene');
    copyFileSync(fixture, file);
    const lines: string[] = [];
    let watcher: ReturnType<typeof ScenePlay.watch> | undefined;
    const saved = new Promise<void>(done => {
      watcher = ScenePlay.watch({ file, steps: ['Wait a while'], seed: 'journey', print: l => {
        lines.push(l);
        if (l.startsWith('! ')) { done(); }
      } });
    });
    writeFileSync(file, readFileSync(fixture, 'utf8').replace('SONYA (low).', 'SONIA (low).'));
    await saved;
    watcher?.close();
    expect(lines.some(l => l.includes('street-debts.scene saved: played again from its head'))).toBe(true);
    expect(lines.at(-1)).toMatch(/street-debts\.scene:19:1: SONIA is no one the cast names/);
  });
});
