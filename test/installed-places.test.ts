import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { ComposedWorlds } from '../scripts/story-graph/composed-worlds';
import { SourceFinder } from '../scripts/story-graph/source-finder';
import { StoryChecks } from '../scripts/story-graph/story-checks';
import { StoryGraph } from '../scripts/story-graph/story-graph';
import { KyrTemplates } from '../src/world/kyr-template';
import { ThreeWagoners } from './support/three-wagoners';

// Where an installed declaration was written, by its identity and no likeness (OR-13740): one name, ask_wagoner, in
// three modules of a campaign, two of them scripts and one filled from a template in data, each known by the file and
// line its author edits, from a row on the page and from a finding of the story graph.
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
    const { files, source, written } = await ThreeWagoners.made(false), sources = new SourceFinder();
    const composed = await ComposedWorlds.begun({ scenario: ThreeWagoners.scenario, seed: 'story' }, source);
    const found = new StoryChecks(new StoryGraph(composed)).all();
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
