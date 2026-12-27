import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { NewTool } from '../src/cli/new-tool';
import { Parts } from '../src/cli/new-parts';
import { Adventures } from '../src/cli/new-home';
import { Characters } from '../src/cli/new-character';
import { VerifyTool } from '../src/cli/verify-tool';
import { KyrLint } from '../src/cli/kyr-lint';
import { Journey } from '../src/session/journey';

// `kyrie new` begins an adventure with everything it needs: a module that lints clean and plays, its company in a file
// of its own (so that it can be placed in a generated world), a placed bundle, a campaign, and a first journey and the
// test that plays it; and then parts of it (a scene, an item, a chapter, a character of each weight), and sites of the
// generator's library, each a working example (the studio of brief X). What is there already is not written over.
describe('an adventure begun with kyrie new', () => {
  let root = '';
  beforeAll(async () => {
    root = await mkdtemp(join(tmpdir(), 'kyrie-new-'));
    await mkdir(join(root, 'data'));
    await symlink(resolve('data', 'rules'), join(root, 'data', 'rules'));
    // The tests it writes play the adventure with the engine, as they would in the repository: the setting given the
    // runtime by the repository's preload (bunfig.toml, MT-16's setting port), its months and signs with it.
    await symlink(resolve('src'), join(root, 'src'));
    await symlink(resolve('bunfig.toml'), join(root, 'bunfig.toml'));
    await symlink(resolve('data', 'imbar'), join(root, 'data', 'imbar'));
    // And what that preload names besides (MT-25's strict reads, test/support/declared-strict.ts): without it the test
    // kyrie new wrote ran nothing ("0 passed, 0 failed").
    await mkdir(join(root, 'test'), { recursive: true });
    await symlink(resolve('test', 'support'), join(root, 'test', 'support'));
    // What plays an adventure's own specs, and the times it reads.
    for (const f of ['adventures.test.ts', 'timings.json', 'lanes.json']) {
      await symlink(resolve('test', f), join(root, 'test', f));
    }
  });
  afterAll(async () => { await rm(root, { recursive: true, force: true }); });

  it('lints clean, and plays its first journey', async () => {
    const wrote: string[] = [];
    expect(await NewTool.main(['ashhollow', 'Ash Hollow'], root, l => wrote.push(l))).toBe(0);
    expect(wrote).toContain('  wrote data/adventures/ashhollow/company.kyr');
    const campaign = join(root, 'data/campaigns/ashhollow.campaign.json');
    expect((await KyrLint.campaign(campaign)).filter(f => f.level === 'error')).toEqual([]);
    const steps = JSON.parse(await readFile(join(root, 'data/adventures/ashhollow/specs/walks.json'), 'utf8')) as { arrive: string[] };
    const j = await Journey.start(campaign, 'ash');
    await j.play(...steps.arrive);
    expect(j.at('party')).toBe('ashhollow__square');
    const placed = JSON.parse(await readFile(join(root, 'data/adventures/ashhollow/placed.json'), 'utf8')) as
      { source: string[]; imports: string[] };
    expect([placed.source, placed.imports]).toEqual([['site.kyr', 'placed.kyr'], ['party']]);
  }, 60000);
  // And holds: its lint, its names, its phrases, the test kyrie new wrote, its kept traces (none) and a curious
  // player's reach, checked at once, the evidence said each kind for itself. One thing to look at: the pitch, which is
  // its author's to write (OR-12782).
  it('is verified whole', async () => {
    const said: string[] = [];
    expect(await VerifyTool.main(['ashhollow', '--steps', '60'], root, l => said.push(l))).toBe(0);
    expect(said.slice(0, 5)).toEqual(['lint: clean, 1 to look at', 'names: none shared', 'repeats: none',
      'tests: 4 passed, 0 failed, in 1 file', 'traces: 0 of 0 come to what they came to']);
    expect(said).toContain('  human play: no human play recorded');
    expect(said.at(-1)).toBe('ashhollow: every check holds (see doc/authoring/checklist.md for what none of them proves)');
  }, 60000);
  // A part written into it is a working example: the module lints clean with it, and the steps its test plays tell
  // what the test says they will.
  it('takes a scene, an item, a chapter and a character of each weight, each played as its test plays it', async () => {
    const campaign = join(root, 'data/campaigns/ashhollow.campaign.json'), said: string[] = [];
    const parts = [['scene', 'well'], ['item', 'oarlock'], ['chapter', 'bells'], ...Characters.tiers
      .map(t => ['character', `mara${Characters.tiers.indexOf(t)}`, `--${t}`])];
    for (const [kind, id, ...flags] of parts) {
      expect(await NewTool.main([kind!, id!, '--in', 'ashhollow', ...flags], root, l => said.push(l))).toBe(0);
    }
    expect(said).toContain('  named well.kyr in data/adventures/ashhollow/placed.json');
    expect((await KyrLint.campaign(campaign)).filter(f => f.level !== 'advice')).toEqual([]);
    const home = Adventures.read(root, 'ashhollow');
    for (const part of [Parts.scene(home, 'well'), Parts.item(home, 'oarlock'), Parts.chapter(home, 'bells'),
      ...Characters.tiers.map((t, i) => Characters.make(home, `mara${i}`, t))]) {
      const j = await Journey.start(campaign, 'parts');
      await j.play(...part.steps);
      expect([part.source, j.page]).toEqual([part.source, expect.stringContaining(part.told)]);
    }
  }, 120000);
  it('begins a site of the generator\'s library, walked in a country of its own', async () => {
    expect(await NewTool.main(['site', 'barrow', 'The Barrow'], root, () => undefined)).toBe(0);
    const probe = join(root, 'test/fixtures/barrow/probe.campaign.json');
    expect((await KyrLint.campaign(probe)).filter(f => f.level === 'error')).toEqual([]);
    const j = await Journey.start(probe, 'site');
    await j.play('>barrow__hall', 'the stone table: Examine');
    expect(j.page).toContain('and the last of them is fresh');
  }, 60000);
  it('writes nothing over what is there, and asks for an id it can use', async () => {
    const said: string[] = [];
    expect(await NewTool.main(['ashhollow'], root, l => said.push(l))).toBe(1);
    // An id that is taken is refused before anything is looked for to write (AU-19).
    expect(said[0]).toStartWith('Not written: the id ashhollow is taken (data/adventures/ashhollow is there;');
    expect(await NewTool.main(['Ash_Hollow'], root, l => said.push(l))).toBe(1);
    expect(said.at(-1)).toStartWith('usage: kyrie new');
    // Asked how, it says how, and writes nothing.
    expect(await NewTool.main(['scene', 'weir', '--in', 'ashhollow', '--help'], root, l => said.push(l))).toBe(0);
    expect(said.at(-1)).toStartWith('usage: kyrie new');
    expect(existsSync(join(root, 'data/adventures/ashhollow/weir.kyr'))).toBe(false);
  }, 60000);
});
