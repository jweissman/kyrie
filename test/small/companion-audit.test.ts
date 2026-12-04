import { describe, expect, it } from 'bun:test';
import { ModuleParser } from 'kyr-lang';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { CompanionAudit } from '../../src/cli/companion-audit';

// The companion audit (OR-7452): the author's lint advises what a hireable companion lacks of three stories, a
// paragon quest, a turn in their arc and an exit; advice, never an error.
// A Kyr fragment, no adventure: one who says how she joins and leaves, with one story; one who never joins.
const fragment = `Module audit "Audit" {
  Place nave "the nave" is room.
  Person cragg "Ellen Cragg" at nave {
    Role "a widow". Ancestry human. Peaceable. Pronouns she.
    Joins "Ellen Cragg gathers the arrows.".
    Leaves "Ellen Cragg lays the quiver on a pew.".
  }
  Person mowbray "Father Mowbray" at nave {
    Role "the priest". Ancestry human. Peaceable. Pronouns he.
  }
  Topic cragg_arrows with cragg "Ask Ellen about the arrows" when true once {
    Says "'Forty-one,' she says.".
  }
}`;
describe('the companion audit', () => {
  it('finds whoever says how they join, and counts what each has', () => {
    const m = ModuleParser.parseWithin(CanonVocabulary.context(), fragment);
    expect(CompanionAudit.census(m)).toEqual([{ id: 'cragg', stories: 1, paragon: false, turn: false, exit: true }]);
  });
  it('says what is lacking, and nothing for one who has all four', () => {
    expect(CompanionAudit.lacks({ id: 'x', stories: 3, paragon: true, turn: true, exit: true })).toEqual([]);
    expect(CompanionAudit.lacks({ id: 'x', stories: 1, paragon: false, turn: true, exit: true }))
      .toEqual(['stories (1 of their own, 3 wanted)', 'a paragon quest (an act of theirs that opens a perk)']);
  });
});
