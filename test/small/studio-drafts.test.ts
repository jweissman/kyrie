import { describe, expect, it } from 'bun:test';
import { StudioSources } from '../../src/cli/studio/studio-sources';
import { StudioDrafts, type Draft } from '../../src/cli/studio/studio-drafts';
import { StudioLive } from '../../src/cli/studio/studio-live';
import { StudioWorktree } from '../../src/cli/studio/studio-worktree';
import { ModuleLint } from '../../src/cli/module-lint';

// Drafts, not writes (Studio, OR-3820): an author's edit is held over the source and laid into the running world, never
// written by drafting; a TypeScript writer's words are read only; a template's draft fills only the holes its generator
// fills. The world takes the draft's words wherever its strings hold a version of them, the holes as they were filled,
// and keeps what was told as it was told. The guard's lint (ModuleLint) refuses a module that no longer reads, a name
// it does not declare, and a template whose words outside its strings moved; and a save's target must be the Studio
// worktree itself. Saving whole, through the MCP, into a scratch worktree, is test/studio-mcp's.
const kyr = 'Module drove "d" {\n  Place green "The green" is room. Entity owain: group "Owain".\n'
  + '  Observe arrival at green when true "{town} came at first light. Owain is at your elbow.".\n}\n';
const table = '{ "scene": ["A quay runs out into the water at {name}, green with weed."] }';
const sources = new StudioSources('/nowhere', { 'data/origins/drove/origin.kyr': kyr,
  'data/generation/scenes/foundings.json': table, 'src/world/presence.ts': 'const x = \'Something else is here.\';' });
const at = (file: string, starts: string) => sources.index.of(file).find(l => l.text.startsWith(starts))!.at;
describe('drafts over the source', () => {
  it('holds an edit in memory, escaped as its file writes it, and says it as a patch', () => {
    const drafts = new StudioDrafts(sources), file = 'data/origins/drove/origin.kyr';
    const d = drafts.draft(file, at(file, '{town}'), '{town} came at dawn. "Here," says Owain.') as Draft;
    expect([d.was, d.words, d.line]).toEqual(['{town} came at first light. Owain is at your elbow.',
      '{town} came at dawn. "Here," says Owain.', 3]);
    expect(drafts.text(file)).toContain('"{town} came at dawn. \\"Here,\\" says Owain.".');
    expect(sources.read(file)).toBe(kyr);
    expect(drafts.patch()).toContain('+  Observe arrival at green when true "{town} came at dawn. \\"Here,\\" says Owain.".');
    const t = 'data/generation/scenes/foundings.json', q = drafts.draft(t, at(t, 'A quay'), 'A "quay" at {name}.');
    expect('refused' in q).toBe(false);
    expect(JSON.parse(drafts.text(t)!)).toEqual({ scene: ['A "quay" at {name}.'] });
  });
  it('refuses a writer\'s words, two lines, nothing, and a hole its generator does not fill', () => {
    const drafts = new StudioDrafts(sources), t = 'data/generation/scenes/foundings.json';
    const said = (file: string, a: number, words: string) => {
      const d = drafts.draft(file, a, words);
      return 'refused' in d ? d.refused : 'drafted';
    };
    expect(said('src/world/presence.ts', at('src/world/presence.ts', 'Something'), 'No.')).toContain('read only');
    expect(said(t, at(t, 'A quay'), 'Two\nlines')).toContain('one line');
    expect(said(t, at(t, 'A quay'), ' ')).toContain('empty');
    expect(said(t, at(t, 'A quay'), 'A quay at {name}, by {nobody}.')).toContain('not {nobody}');
    expect(said(t, 7, 'words')).toContain('no words begin');
    expect(drafts.all).toEqual([]);
  });
});
describe('a draft in the running world', () => {
  it('writes the draft\'s words over every version a string holds, its holes as filled, and nothing told', () => {
    const draft = { id: 'x', file: 'f.kyr', at: 0, end: 0, line: 1, form: 'kyr', was: '{town} came at first light.',
      words: '{town} came at dawn.', versions: ['{town} came at first light.', '{town} came at noon.'] } as Draft;
    const short = { ...draft, id: 'y', was: 'Owain', words: 'Owen', versions: ['Owain'] };
    const game = { log: ['Porthalen came at first light.'], checkpoint: { save: { events: [{ response:
      'Porthalen came at first light.' }], module: { observations: [{ text: 'Porthalen came at first light.' },
      { text: 'Below, Gatesend came at noon.' }], entities: [{ name: 'Owain' }, { name: 'Owain\'s dog' }] } } } };
    const { saved, replaced } = StudioLive.patched(JSON.stringify(game), [draft, short]);
    const back = JSON.parse(saved) as typeof game;
    expect(back.checkpoint.save.module.observations.map(o => o.text)).toEqual(['Porthalen came at dawn.',
      'Below, Gatesend came at dawn.']);
    expect(back.checkpoint.save.module.entities.map(e => e.name)).toEqual(['Owen', 'Owain\'s dog']);
    expect([back.log, back.checkpoint.save.events, replaced]).toEqual([game.log, game.checkpoint.save.events, 3]);
  });
});
describe('the guard\'s lint, and where a save may go', () => {
  it('refuses a module that no longer reads, a name it does not declare, and a template\'s words moved', () => {
    const file = 'data/origins/drove/origin.kyr', checks = (now: string) =>
      ModuleLint.findings(file, kyr, now).filter(f => f.level === 'error').map(f => f.check);
    expect(checks(kyr.replace('Owain is at your elbow.', 'Owain, {owain}, is here.'))).toEqual([]);
    expect(checks(kyr.replace('Owain is at your elbow.', 'Owain is by {nobody}.'))).toEqual(['placeholder']);
    expect(checks(kyr.replace('Owain is at your elbow.', 'Owain." Nonsense "'))).toEqual(['parse']);
    const kyrt = '--- a\n  Observe {s}_x at {s}_green "A barn.".\n';
    expect(ModuleLint.findings('data/a.kyrt', kyrt, kyrt.replace('A barn.', 'A new barn.'))).toEqual([]);
    expect(ModuleLint.findings('data/a.kyrt', kyrt, kyrt.replace('{s}_green', '{s}_yard')).map(f => f.check))
      .toEqual(['parse']);
  });
  it('takes no target but the session\'s own Studio worktree', () => {
    expect(StudioWorktree.refusal(process.cwd(), 'spec')).toMatch(/is not the Studio worktree of spec|is not there/);
    expect(StudioWorktree.refusal('/', 'spec')).toMatch(/not the Studio worktree|is not there/);
    expect(() => StudioWorktree.named('../owner')).toThrow();
  });
});
