import { describe, expect, it } from 'bun:test';
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SceneModules } from 'kyr-lang';
import { SceneLint } from '../../src/cli/scene-lint';
import { Checks } from '../../src/rules/checks';

// Every script is bound, not only a folder that holds a persona (OR-7448): a name a .scene writes that binds to
// nothing is said at its line and column by `bin/kyrie lint`, as a persona's is; and a place set within the canon a
// manifest names (candlewing's region, within imbar) binds to the canon's declaration.
const scripts = (dir: string) => readdirSync(dir).filter(f => SceneModules.is(f)).sort().map(f => join(dir, f));
const binds = (dir: string) => SceneLint.compiled(scripts(dir)).filter(f => f.check === 'script bind');
describe('the binding of every script', () => {
  it('says a .scene\'s unbound relation where it is written', () => {
    const dir = mkdtempSync(join(tmpdir(), 'script-binding-'));
    try {
      cpSync('data/adventures/leaven', dir, { recursive: true });
      const file = join(dir, 'sloop.scene'), rows = readFileSync(file, 'utf8').split('\n');
      const at = rows.findIndex(r => r.includes('listened(party)'));
      rows[at] = rows[at]!.replace('listened(party)', 'listend(party)');
      writeFileSync(file, rows.join('\n'));
      expect(binds(dir).map(f => `${f.where.replace(`${dir}/`, '')} ${f.message.split(':')[0]}`))
        .toEqual([`sloop.scene:${at + 1}:${rows[at]!.indexOf('listend') + 1} listend binds to nothing`]);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
  // A skill there is none of (`survival`, in What the Bear Left: OR-13236) is said with those there are, and the guide
  // lists the same ones.
  it('names the skills a check can ask where one names none of them, as the guide does', () => {
    const dir = mkdtempSync(join(tmpdir(), 'script-binding-'));
    try {
      cpSync('data/adventures/bearsrind', dir, { recursive: true });
      const file = join(dir, 'bear.scene'), text = readFileSync(file, 'utf8');
      writeFileSync(file, text.replace('woodcraft against', 'survival against'));
      const said = binds(dir).map(f => f.message), skills = Object.keys(Checks.qualities).sort().join(', ');
      expect(said).toEqual([`survival is no skill a check can ask: ${skills}`]);
      expect(readFileSync('doc/dev/authoring.md', 'utf8').replace(/\s+/g, ' ')).toContain(skills);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
  // `toward grove`, the id the folder's Kyr gives a place, and by its name: a place so named had been led to in play,
  // and the lint said that it bound to nothing (OR-13219).
  it('binds an aim toward a place that the folder\'s Kyr declares', () => {
    const dir = mkdtempSync(join(tmpdir(), 'script-binding-'));
    try {
      writeFileSync(join(dir, 'site.kyr'), 'Module trees "The Trees" {\n  Place trees "the trees" is settlement.\n'
        + '  Place grove "the Wardens\' Orchard" is room within trees outdoors.\n}\n');
      const file = join(dir, 'aims.scene');
      const said = (toward: string) => {
        writeFileSync(file, '---\nid: trees\ntitle: The Trees\ncompany: You\n---\n## Aims\n'
          + `see_trees: See the trees.; when been(party, trees); toward ${toward}\n`);
        return SceneLint.compiled([file]).map(f => f.message.split(':')[0]);
      };
      expect([said('grove'), said('the Wardens\' Orchard')]).toEqual([[], []]);
      expect(said('the Wardens\' Barn')).toEqual(['wardens_barn binds to nothing']);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
  it('binds a place set within the canon its manifest names', () => {
    expect(binds('data/adventures/candlewing')).toEqual([]);
  });
  // An adventure raised from its Kyr (OR-7835): scene-raise had written wrongboat's music_box, clock, folk and sides
  // with names their lowering bound to nothing, twelve of them.
  it('binds every name of an adventure raised from its Kyr', () => {
    expect(scripts('data/adventures/wrongboat').length).toBeGreaterThan(4);
    expect(binds('data/adventures/wrongboat')).toEqual([]);
  });
});
