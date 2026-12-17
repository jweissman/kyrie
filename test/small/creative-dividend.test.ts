import { describe, expect, it } from 'bun:test';
import { CreativeDividend } from '../../scripts/health/dividend';

// The creative dividend (OR-9516): of the commits that change creative material (data/), the share that touch no
// native code (src/, packages/*/src/, web/), by week and by kind. Read over a tiny history in git log's own form: a
// table filled alone is data alone; a scene with the machinery it needs is native; a change of code or tests alone
// is no creative commit at all.
const log = [
  '@@a1\t2026-12-14', 'data/catalog/monsters.json', 'test/small/bestiary.test.ts',
  '@@b2\t2026-12-15', 'data/adventures/a-tale/cellar.scene', 'src/campaign/scene-runner.ts',
  '@@c3\t2026-12-16', 'src/frame/question-menu.ts', 'test/small/four.test.ts',
  '@@d4\t2026-12-20', 'data/catalog/orsino/abilities.json', 'data/generation/deep/rooms.kyrt',
  '@@e5\t2026-12-21', 'data/rules/care.kyr', 'packages/kyr-lang/src/module-parser.ts',
  '@@f6\t2026-12-22', 'data/situations/toll/toll.kyr', 'web/page.css', 'data/adventures/a-tale/NOTES.md',
  '@@g7\t2026-12-22', 'data/adventures/a-tale/NOTES.md', 'test/fixtures/single/one.kyr',
].join('\n');
describe('the creative dividend (OR-9516)', () => {
  const commits = CreativeDividend.parse(log);
  it('reads a commit as creative where it changes data, and native where it changes the engine or the page', () => {
    expect(commits.map(c => [c.sha, c.creative, c.native])).toEqual([['a1', true, false], ['b2', true, true],
      ['c3', false, true], ['d4', true, false], ['e5', true, true], ['f6', true, true], ['g7', false, false]]);
  });
  it('names the kinds of material a commit touched', () => {
    expect(commits.map(c => c.kinds)).toEqual([['creature'], ['scene'], [], ['generation', 'spell'], ['rules'],
      ['situation'], []]);
  });
  it('trends the share data alone by week, from its Monday', () => {
    expect(CreativeDividend.weeks(commits)).toEqual([{ week: '2026-12-14', creative: 3, alone: 2 },
      { week: '2026-12-21', creative: 2, alone: 0 }]);
    expect(CreativeDividend.week('2026-12-20')).toBe('2026-12-14');
  });
  it('reads by kind, a commit under each kind it touched', () => {
    expect(new Map(CreativeDividend.byKind(commits)).get('spell')).toEqual({ creative: 1, alone: 1 });
    expect(new Map(CreativeDividend.byKind(commits)).get('rules')).toEqual({ creative: 1, alone: 0 });
    expect(CreativeDividend.lines(commits, 2).find(l => l.includes('2 weeks'))).toMatch(/5 +2 +40%/);
  });
});
