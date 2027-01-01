import { describe, expect, it } from 'bun:test';
import { copyFileSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SceneLint } from '../../src/cli/scene-lint';
import { ScenePlay } from '../../src/cli/scene-play';
import { SceneTool } from '../../src/cli/scene-tool';

// `bin/kyrie scene play <file> [--watch]` (OR-5636, the studio's first tier): a script played at once in the
// terminal's plain lines from its head (the company put at its place), each step by the label a player sees, what is
// offered after listed; and played again from its head on every save, a fault said at the script's own line.
// A brick is played by itself, in a small world made for its sockets; and so is any script that asks for a company
// (OR-10365).
const fixture = join(import.meta.dir, '../fixtures/scene/street-debts.scene');
describe('a scene script played from the terminal', () => {
  it('plays a script from its head by the labels a player sees', async () => {
    const lines: string[] = [];
    const failed = await ScenePlay.main([fixture, 'Wait a while', "It's time to hand them over, Diego."],
      l => lines.push(l));
    expect(failed).toBe(0);
    expect(lines[0]).toStartWith('-- at wayworncult__street: You are facing a grave dilemma.');
    // What it came to is the log's to say, coin and regard alike (OR-9681: the script raises Sonya's standing).
    expect(lines).toContain("[It's time to hand them over, Diego.] ‘Fine,’ says Diego. ‘Take them.’ You gain 5 coin. "
      + 'Sonya thinks better of you.');
    expect(lines).toContain('  Sonya, the fixer: You did well, Sonya.');
  });
  it('plays a brick by itself in a small world made for its sockets, and says what fills each', async () => {
    const lines: string[] = [], brick = join(import.meta.dir, '../../data/situations/toll-dish/situation.scene');
    const failed = await ScenePlay.main([brick, 'Ask Nell Rook why the yard is empty', 'Look over the toll-dish',
      'Show Nell Rook the second rim', 'To the road'], l => lines.push(l));
    expect(failed).toBe(0);
    expect(lines.slice(0, 2)).toEqual(['-- bound: home: the hut; keeper: Nell Rook, in the hut; near: Abel Moss, on the road; porter: Joan Pike, in the hut',
      '-- at t__hut: The wheel stands still, and grass has come up in the yard.']);
    expect(lines.find(l => l.startsWith('[Show Nell Rook'))).toEndWith('The wheel turns, and a cart has come into the yard.');
    expect(lines).toContain('  Abel Moss, a chandler: Tell Abel Moss the second rim is off');
  });
  it('gives a script that stands by itself the company it asks for, and says a fault at its own line', async () => {
    const file = join(mkdtempSync(join(tmpdir(), 'scene-alone-')), 'ferry.scene'), text = `---
id: ferry
title: The ferry
company: You
cast: carter (the carter)
flags: paidOff
facts: ferry shut (The ferry is shut until noon.)
where: landing
---
## Glossary
you have paid: paidOff(you)
you have yet to pay: not paidOff(you)
you know of the ferry: knows(you, ferry_shut)
---
## Places
THE LANDING: The landing
---
## Cast
CARTER: the carter, a carter in a wet coat (at the landing)
    a human; he; peaceable
---
## Stakes
FERRY: The ferry (at the landing)
    core paid: the fare; of the carter; resolved when you have paid
    turn: the fare is told, and nobody else is on the water to ask; when you know of the ferry
    done when you have paid
---
SCENE THE LANDING with carter at landing
> [once] Ask the carter when it goes
CARTER. At noon, and it wants two coins.
(you know of the ferry)
> [when you know of the ferry and you have yet to pay] Pay the carter
CARTER. That will do.
(-2 gold) (you have paid)
`, played = async (...steps: string[]) => {
      const lines: string[] = [];
      return { failed: await ScenePlay.main([file, ...steps], l => lines.push(l)), lines };
    };
    writeFileSync(file, text);
    const { failed, lines } = await played('Ask the carter when it goes', 'Pay the carter');
    expect(failed).toBe(0);
    expect(lines.find(l => l.startsWith('[Pay the carter'))).toContain('That will do');
    // The words of a stake are read as told, never its conditions with them.
    expect(SceneLint.prose(file, {})).toEqual([]);
    writeFileSync(file, text.replace('(-2 gold) (you have paid)', '(-2 gold) (you have payed)'));
    expect((await played()).lines.at(-1)).toContain(`${file}:34:`);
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
  // Linted clean, a brick is put in the same small world (OR-12484): writing six had met each of these only in the
  // first specification that installed one.
  it('is refused by the lint at its line where the brick would not install', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'scene-stands-'));
    const said = async (brick: string, was: string, now: string) => {
      const text = readFileSync(join(import.meta.dir, `../../data/situations/${brick}/situation.scene`), 'utf8');
      const file = join(dir, 'situation.scene'), lines: string[] = [];
      expect(text).toContain(was);
      writeFileSync(file, text.replace(was, now));
      expect(await SceneTool.stands([file], l => lines.push(l))).toBe(was === now ? 0 : 1);
      return lines.join().replace(dir, '');
    };
    expect(await said('bad-tooth', '[brawn', '[brawn')).toBe('');
    // At the place the scene has it at now, whatever is written above it or before it.
    const tooth = readFileSync(join(import.meta.dir, '../../data/situations/bad-tooth/situation.scene'), 'utf8');
    const lines = tooth.split('\n'), line = lines.findIndex(l => l.includes('[brawn')) + 1;
    const column = lines[line - 1]!.indexOf('brawn') + 1;
    expect(await said('bad-tooth', '[brawn', '[strength'))
      .toStartWith(`/situation.scene:${line}:${column}: error stand: Invalid argument strength`);
    expect(await said('warm-egg', ', inhabitants', '')).toContain('add inhabitants to the scene\'s `rules:`');
    expect(await said('warm-egg', 'a hook-claw of', 'a hook claw of')).toContain('unknown people or creature claw');
  }, 30_000);
});
