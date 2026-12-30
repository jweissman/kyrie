import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ComposedWorlds } from '../scripts/story-graph/composed-worlds';
import { SourceFinder } from '../scripts/story-graph/source-finder';
import { StoryChecks } from '../scripts/story-graph/story-checks';
import { StoryGraph } from '../scripts/story-graph/story-graph';
import { Campaign } from '../src/campaign/campaign';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../src/campaign/overlay-bundle-source';
import { TemplatePlaces } from '../src/cli/template-places';
import { WhySources } from '../src/cli/why-sources';
import { KyrTemplates } from '../src/world/kyr-template';
import { WrittenModule } from '../src/world/written-module';

// Where an installed declaration was written, by its identity and no likeness (OR-13740): one name, ask_wagoner, in
// three modules of a campaign, two of them scripts and one filled from a template in data, each known by the file and
// line its author edits, from a row on the page and from a finding of the story graph.
class ThreeWagoners {
  static readonly template = 'data/origins/prologue.kyrt';
  static readonly scenario = resolve('three-wagoners.campaign.json');
  // near and far: the same question, on two lines; far's waits on a fact that nothing teaches, and its module holds a
  // thing of a kind the canon declares, which its files are read again among (The Long Man's had stopped the reading).
  static script(id: string, before: string, when = ''): string {
    return [`---`, `id: ${id}`, `title: ${id}`, 'cast: mara (Mara Venn)', 'facts: the toll (Nobody pays the toll.)', '---',
      '## Glossary', 'the toll is known: knows(you, toll)', '---', ...before ? [before, '---'] : [],
      'PERSON mara: Mara Venn, at yard', 'Role "a keeper". Ancestry human. Peaceable. Pronouns she. Manner stoic.', '---',
      `SCENE ${id}-talk with mara`, `> [id ask_wagoner] ${when}[once] Ask at the ${id} gate`, 'MARA. Ask him yourself.', '']
      .join('\n');
  }
  private static manifest(...imports: string[]) {
    return { rules: ['world'], imports,
      roles: Object.fromEntries(imports.map(n => [n, { type: n === 'party' ? 'group' : 'place' }])) };
  }
  // open: whether the wagoner's lane may be come to, where the company begins.
  static files(open: boolean): Record<string, string> {
    const files: Record<string, string> = {}, values = { approach: 'lane', inn: 'inn', home: 'Ferry', folk: 'human' };
    const [near, far] = [this.script('near', ''), this.script('far', 'SITUATION mist at yard\n*Mist.*', '[when the toll is known] ')];
    const { sections } = KyrTemplates.parse(readFileSync(this.template, 'utf8'));
    const said = sections.filter(s => s.group === 'base' || s.option === 'carter');
    WrittenModule.put(files, 'drawn/origin.kyr', () => ['Module drawn "Drawn" {',
      '  Entity party: group "You". Entity lane: place "the lane". Entity inn: place "the inn".',
      ...KyrTemplates.runs(KyrTemplates.lines(said), values, 'prologue'), '}'],
      this.manifest('party', 'lane', 'inn'));
    files['near/story.scene'] = near; files['far/story.scene'] = far;
    files['near/land.kyr'] = `Module near "Near" { Place yard "the yard" is wilderness.
      Place lane "the lane" is wilderness. Place inn "the inn" is wilderness.
      Company party "You" of 1 at ${open ? 'lane' : 'yard'}. }`;
    files['near/module.json'] = JSON.stringify({ version: 1, source: ['land.kyr', 'story.scene'], rules: ['world'],
      globals: ['party'], exports: { party: 'party', lane: 'lane', inn: 'inn' } });
    files['far/land.kyr'] = `Module far "Far" { Place yard "the far yard" is wilderness. Entity party: group "You".
      Item rod "a notched rod" is sluice_rod at yard. }`;
    files['far/module.json'] = JSON.stringify({ version: 1, source: ['land.kyr', 'story.scene'],
      ...this.manifest('party') });
    const given = (...names: string[]) => Object.fromEntries(names.map(n => [n, `near.${n}`]));
    files['three-wagoners.campaign.json'] = JSON.stringify({ version: 1, name: 'Three wagoners', modules: [
      { id: 'near', bundle: 'near/module.json' }, { id: 'far', bundle: 'far/module.json', imports: given('party') },
      { id: 'drawn', bundle: 'drawn/module.json', imports: given('party', 'lane', 'inn') }],
      party: ComposedWorlds.party });
    return files;
  }
  // The world made of them, its lines kept or not.
  static async made(open: boolean, kept = true) {
    const draw = () => Promise.resolve(this.files(open));
    const files = await (kept ? TemplatePlaces.during(draw) : draw());
    const source = new OverlayBundleSource(NodeBundleSource.shared, files);
    return { files, campaign: await Campaign.load(this.scenario, 'story', source), written: new WhySources(this.scenario, source, 'story') };
  }
  // The line of a file of an author's that a pattern is on, counted from one.
  static line(text: string, of: RegExp): number { return text.split('\n').findIndex(l => of.test(l)) + 1; }
}

describe('where an installed declaration is written', () => {
  const question = /ask_wagoner/, prologue = readFileSync(ThreeWagoners.template, 'utf8');
  it('is said of a row on the page, in the module that is meant where three have its name', async () => {
    const { campaign, files, written } = await ThreeWagoners.made(true);
    expect(campaign.offered().map(a => a.schema)).toContain('drawn__ask_wagoner');
    const at = async (id: string) => {
      const l = await written.declared(id, 'Action|Topic');
      return l && { file: l.file, line: l.line };
    };
    const drawn = ThreeWagoners.line(prologue, /^ {2}Topic ask_wagoner /);
    expect(await at('drawn__ask_wagoner')).toEqual({ file: ThreeWagoners.template, line: drawn });
    const lines = ['near', 'far'].map(id => ThreeWagoners.line(files[`${id}/story.scene`]!, question));
    expect(lines[0]).not.toBe(lines[1]);
    expect(await at('near__ask_wagoner')).toEqual({ file: 'near/story.scene', line: lines[0]! });
    expect(await at('far__ask_wagoner')).toEqual({ file: 'far/story.scene', line: lines[1]! });
  });
  it('is said of a finding of the story graph, and guessed, and said to be, only where no map knows', async () => {
    const { campaign, files, written } = await ThreeWagoners.made(false), sources = new SourceFinder();
    const found = new StoryChecks(new StoryGraph(ComposedWorlds.taken('three', campaign, 0))).all();
    expect(found.map(f => `${f.check} ${f.id}`)).toEqual(['act far__ask_wagoner']);
    const far = ThreeWagoners.line(files['far/story.scene']!, question);
    expect(await sources.of(found[0]!, [undefined, written])).toBe(`far/story.scene:${far}`);
    const drawn = `${ThreeWagoners.template}:${ThreeWagoners.line(prologue, /^ {2}Topic ask_wagoner /)}`;
    expect(await sources.of({ check: 'act', id: 'drawn__ask_wagoner' }, [written])).toBe(drawn);
    expect(await sources.of({ check: 'act', id: 'drawn__ask_wagoner' }, [])).toStartWith('likely ');
  });
  // A play asks for no map: what is written for it is what is written with one, less the lines, byte for byte.
  it('is in nothing that is written for a play', async () => {
    const { files: kept } = await ThreeWagoners.made(true), { files: play } = await ThreeWagoners.made(true, false);
    expect(JSON.stringify(play)).not.toContain('prologue.kyrt');
    expect(JSON.stringify(kept)).toContain('prologue.kyrt');
    const bare = Object.fromEntries(Object.entries(kept).map(([f, text]) => [f, f.endsWith('.ir.json')
      ? JSON.stringify(JSON.parse(text), (k, v: unknown) => k === 'provenance' ? { ...v as object, authored: undefined }
        : v) : text]));
    expect(bare).toEqual(play);
    expect(KyrTemplates.places).toBeUndefined();
  });
});
