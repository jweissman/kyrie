import { describe, expect, it } from 'bun:test';
import { CombatPresenter } from '../../src/presentation/combat-presenter';
import voices from '../../data/voice/conditions.json';

// A condition's words, as the fight tells it beginning, holding and ending, with whom it holds filled in wherever its
// words name them: "The wisdom that came to {target} wears off, and leaves {target} as before." had been said with the
// second left in its braces (the repetition census's s0 walk, 26 December), the first alone filled.
describe('a condition\'s words', () => {
  it('leave no blank unfilled, however often they name whom it holds', () => {
    const ids = Object.keys((voices as { conditions: Record<string, unknown> }).conditions);
    const left = ids.flatMap(id => (['begins', 'held', 'ends'] as const).flatMap(when => {
      const said = CombatPresenter.told(id, when)?.replaceAll('{target}', 'Wenna');
      return said && /\{[a-z]+\}/.test(said) ? [`${id} ${when}: ${said}`] : [];
    }));
    expect(left).toEqual([]);
    expect(ids.some(id => (CombatPresenter.told(id, 'ends') ?? '').split('{target}').length > 2)).toBe(true);
  });
});
