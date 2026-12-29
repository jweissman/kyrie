import { describe, expect, it, spyOn } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Countries, type Country } from '../src/world/countries';
import { RegionBorders } from '../src/world/region-borders';
import type { Region } from '../src/world/region-writer';
import { SettlementWriter } from '../src/world/settlement-writer';
import { ModuleSource } from 'kyr-lang';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../src/campaign/overlay-bundle-source';
import { CountryWord } from '../src/world/country-word';
import { Tiny } from './support/tiny';

interface Manifest { source: string | string[]; imports?: string[]; optional?: string[] }

// The country next door says what came of a country by which way it went there, where the country says which: the
// Quiet in the Sky's after said one thing whether the Daily came back or Halt was chosen, so it had been written to
// say neither (its friction 4, QIS-02).
describe('what comes down of a country seen through', () => {
  const after = { talk: 'Quiet still.', told: 'They say it is quiet.', by: { loud: { told: 'They say it is loud.' } } };
  const beyond = { name: 'Larum', terrain: 'mountain', rumour: 'Larum is quiet.', heard: 'Larum is quiet.', after };
  const region = { name: 'Thorn', settlements: [{ id: 's1', name: 'Thorn' }] } as unknown as Region;
  it('is told by the way the country marks, and else by its one word', () => {
    const standing = spyOn(SettlementWriter, 'standing').mockReturnValue('s1_taproom');
    const lives = spyOn(SettlementWriter, 'livesBy').mockReturnValue('lodges');
    // Read as the Kyr its values stand for (ModuleSource: the keepers' topics are declared as values, AX-04).
    const lines = ModuleSource.text(RegionBorders.rumour({ room: 'gate_larum', way: 'the road west', seat: 0 }, beyond,
      region)).join('\n');
    standing.mockRestore(); lives.mockRestore();
    expect(lines).toContain('Entity gate_larum_beyond_loud: fact');
    const quiet = new RegExp('Topic gate_larum_beyond_back_s1 with .* when stale\\(gate_larum_beyond\\)'
      + ' and not stale\\(gate_larum_beyond_loud\\) once only \\{\n\\s+Says "They say it is quiet\\. ');
    const loud = new RegExp('Topic gate_larum_beyond_back_s1_loud with .* when stale\\(gate_larum_beyond\\)'
      + ' and stale\\(gate_larum_beyond_loud\\) once only \\{\n\\s+Says "They say it is loud\\. ');
    expect(lines).toMatch(quiet);
    expect(lines).toMatch(loud);
  });
  // An adventure that imports the word marks it itself, each way of it; for any other the placement does, by the
  // endings each way names (OR-13245, 28 December).
  const placed = Countries.list.map(c => {
    const dir = `data/adventures/${c.bundle.split('/')[0]!}`;
    const manifest = JSON.parse(readFileSync(`data/adventures/${c.bundle}`, 'utf8')) as Manifest;
    const text = [manifest.source].flat().map(f => readFileSync(`${dir}/${f}`, 'utf8')).join('\n');
    const ends = [...text.matchAll(/^(?:ENDING|\s*Ending) (\w+)/gm)].map(m => m[1]!);
    return { c, text, ends, own: !!manifest.imports?.includes('word'), optional: manifest.optional ?? [],
      ways: Object.entries(c.after?.by ?? {}) };
  });
  const twice = (all: string[]) => all.filter((e, i) => all.indexOf(e) !== i);
  it('is marked by the country itself, or by the endings its ways name, and never by both', () => {
    const amiss = placed.flatMap(({ c, own, optional, ways }) => ways
      .filter(([k, way]) => own ? way.endings ?? !optional.includes(`word_${k}`) : !way.endings?.length)
      .map(([k]) => `${c.id}: ${k}`));
    expect(amiss).toEqual([]);
    expect(Countries.list.find(c => c.id === 'larum')?.after?.by?.loud).toBeDefined();
  });
  // Twenty-five of the sixty-eight had never said that they were over: a life led through one came home and nobody
  // asked (OR-13245).
  it('is said of every country there is, however it ends', () => {
    expect(Countries.list.filter(c => !c.after).map(c => c.id)).toEqual([]);
    // Each ending is one way's or falls to the word said of them all: none is in two ways, and none named is no ending.
    const named = placed.filter(p => !p.own).flatMap(({ c, ways, ends }) => {
      const by = ways.flatMap(([, way]) => way.endings ?? []);
      return [...by.filter(e => !ends.includes(e)), ...twice(by), ...ends.length ? [] : ['no ending']]
        .map(e => `${c.id}: ${e}`);
    });
    expect(named).toEqual([]);
    // The same of those that mark it themselves by their endings alone, where each must be written out.
    const marked = placed.filter(p => p.own).flatMap(({ c, text, ends }) => {
      const marks = [...text.matchAll(/^EVENT (word\w*)_old when (.*) and not stale/gm)].map(m => ({ word: m[1]!,
        of: [...m[2]!.matchAll(/reached\((\w+)\)/g)].map(r => r[1]!),
        alone: !/\w+\(/.test(m[2]!.replaceAll('reached(', '')) }));
      const whole = marks.find(m => m.word === 'word'), by = marks.filter(m => m.word !== 'word').flatMap(m => m.of);
      if (!whole?.alone) { return []; }
      return [...ends.filter(e => !whole.of.includes(e)), ...by.filter(e => !ends.includes(e)), ...twice(by)]
        .map(e => `${c.id}: ${e}`);
    });
    expect(marked).toEqual([]);
  });
});

// The adventure says nothing of it: the placement lays the word beside it, and each ending makes it old news.
describe('the word of a country, marked by whoever placed it', () => {
  const country = { name: 'Away', bundle: 'away/placed.json',
    after: { talk: '', told: '', by: { loud: { endings: ['e_loud'] } } } } as unknown as Country;
  const files = {
    'behind/module.json': JSON.stringify({ version: 1, source: 'behind.kyr', rules: ['world'],
      exports: { over: 'over', over_loud: 'over_loud' } }),
    'behind/behind.kyr': 'Module behind "The country behind" { Entity over: fact "Away.". Entity over_loud: fact "Loud.". }',
    'away/module.json': JSON.stringify({ version: 1, source: 'away.kyr', rules: ['world'], imports: ['party'] }),
    'away/away.kyr': `Module away "Away" { Entity party: group "The company". Relation sung(group). Relation left(group).
      Ending e_loud "Sung" when sung(party) "It is sung.".
      Ending e_quiet "Left" when left(party) "It is left.".
      Action sing(actor: group) "Sing it" { Requires able(actor). On success { Assert sung(actor). } }
      Action leave_it(actor: group) "Leave it so" { Requires able(actor). On success { Assert left(actor). } } }`,
  };
  const over = async (act: string) => {
    const t = await Tiny.start('Place yard "the yard" is room outdoors. Company party "You" of 1 at yard.');
    const source = new OverlayBundleSource(NodeBundleSource.shared, files), { campaign } = t.session;
    await campaign.install({ id: 'behind', bundle: 'behind/module.json' }, source);
    await campaign.install({ id: 'away', bundle: 'away/module.json', imports: { party: 't.party' } }, source);
    await CountryWord.install(campaign, source, country, { id: 'away', said: 'behind.over', oneByOne: false });
    const old = () => t.world.related('stale').map(f => String(f.args[0])).filter(a => a.startsWith('behind__')).sort();
    expect(old()).toEqual([]);
    await t.play(act);
    return old();
  };
  it('is old by the way it went, where the ending is named, and by the one word where it is not', async () => {
    expect(await over('Sing it')).toEqual(['behind__over', 'behind__over_loud']);
    expect(await over('Leave it so')).toEqual(['behind__over']);
  }, 30000);
  it('is given to an adventure only where it marks it itself', async () => {
    const given = (id: string) => CountryWord.given(NodeBundleSource.shared, Countries.list.find(c => c.id === id)!, 'r.x');
    expect(await given('skirl')).toEqual({});
    expect((await given('larum')).word_loud).toBe('r.x_loud');
  });
});
