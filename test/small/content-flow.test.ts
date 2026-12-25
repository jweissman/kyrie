import { describe, expect, it } from 'bun:test';
import { ContentFlow } from '../../scripts/census/content-flow';
import { Pipeline, type Flow, type Staged } from '../../scripts/census/pipeline';

// The content flow's negative space (the owner, 25 December: "bootstrap a content creation flow. But part of this has
// to be pipeline"; doc/dev/content-flow.md): a kind is stuck before each stage it lacks once it has the stage before
// it, and the queue gives their count and the first of them, each with its reason.
describe('the content flow\'s negative space', () => {
  type Stage = 'defined' | 'usable' | 'aligned' | 'placed' | 'useful';
  const flow: Flow<Stage> = { stages: ['defined', 'usable', 'aligned', 'placed', 'useful'],
    after: { aligned: 'usable', useful: 'placed' } };
  const kind = (id: string, stages: Stage[], why: Staged<Stage>['why'] = {}): Staged<Stage> =>
    ({ id, name: id, group: 'gear', stages: ['defined', ...stages], why });
  const readings = [kind('rope', ['usable', 'aligned', 'placed', 'useful']),
    kind('manacles', ['placed'], { usable: 'nothing reads it', useful: 'nothing asks for it' }),
    kind('caltrops', ['placed'], { usable: 'a flag, not the thing', useful: 'nothing asks for it' }),
    kind('elixir', ['usable'], { placed: 'no shop sells it' }), kind('whim', [], { usable: 'no effect', placed: 'no hand holds it' })];
  it('holds a kind stuck before each stage it lacks, once it has the stage before', () => {
    expect(Pipeline.stuck(flow, readings[0]!)).toEqual([]);
    // Placed and unusable: stuck before usable and useful, never before aligned, which is read after usable.
    expect(Pipeline.stuck(flow, readings[1]!)).toEqual(['usable', 'useful']);
    // Usable, with no reason given for aligned: the census cannot read that stage for it.
    expect(Pipeline.stuck(flow, readings[3]!)).toEqual(['aligned', 'placed']);
    expect(Pipeline.counts(flow.stages, readings)).toEqual({ defined: 5, usable: 2, aligned: 1, placed: 3, useful: 1 });
  });
  it('says each stage\'s count and the first kinds stuck before it, each with its reason', () => {
    const said = ContentFlow.said('things', { flow, readings, table: 'TABLE', each: 'bun things' }, { tables: false, limit: 1 });
    expect(said.split('\n')).toEqual([
      'Things: 5 defined, 2 usable, 1 aligned, 3 placed, 1 useful   (each: bun things)',
      '  not usable: 3', '    gear         manacles                     nothing reads it',
      '  not aligned: 0, and 1 it cannot be read for',
      '  not placed: 2', '    gear         elixir                       no shop sells it',
      '  not useful: 2', '    gear         manacles                     nothing asks for it']);
    expect(ContentFlow.said('things', { flow, readings, table: 'TABLE', each: '' }, { tables: true, limit: 0 })).toContain('TABLE');
  });
  it('rises only: each count a ratchet of its own', () => {
    expect(Pipeline.rising('spell-pipeline', { defined: 5, usable: 2 })).toEqual({
      'spell-pipeline.defined': { direction: 'max', value: 5 }, 'spell-pipeline.usable': { direction: 'max', value: 2 } });
  });
});
