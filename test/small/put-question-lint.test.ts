import { describe, expect, it } from 'bun:test';
import { AuthorLint } from '../../src/cli/author-lint';
import { CampaignLint } from '../../src/cli/campaign-lint';

// A question theirs to put (PutQuestions, OR-853) is lowered to an act never offered, its condition false outright,
// and put by a rule in their words. The lint had read it as an act with nothing to ground: Liberty of the Ice's Callow
// ("Magister Callow asks which of you is bound by your hand") warned "no possible target" and "offered once for every
// group/place", and a recommended campaign's warnings turned the nightly's Kyr lint red (28 November).
describe('the lint of a question put', () => {
  const act = (requires: unknown) => ({ id: 'pellam__callow_question', name: 'Magister Callow asks', requires,
    parameters: [{ name: 'actor', type: 'group' }, { name: 'site', type: 'place' }], success: [], failure: [] });
  const linted = (requires: unknown) => {
    const found: string[] = [];
    const lint = { module: { actions: [act(requires)] }, add: (_level: string, check: string) => found.push(check) };
    AuthorLint.unbound(lint as unknown as CampaignLint);
    return found;
  };
  it('reads an act never offered as never offered, not as one offered for everything', () => {
    expect(CampaignLint.never({ kind: 'boolean', value: false })).toBe(true);
    expect(CampaignLint.never({ kind: 'boolean', value: true })).toBe(false);
    expect(CampaignLint.never({ kind: 'call', name: 'able', args: ['actor'] })).toBe(false);
    expect(linted({ kind: 'boolean', value: false })).toEqual([]);
    expect(linted({ kind: 'call', name: 'able', args: ['nobody'] })).toEqual(['unbound', 'unbound']);
  });
});
