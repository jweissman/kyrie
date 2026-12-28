import { describe, expect, it } from 'bun:test';
import voiced from '../../data/voice/conditions.json';
import { Canon } from '../../src/canon/canon';
import { CombatPresenter } from '../../src/presentation/combat-presenter';
import type { CombatEvent } from '../../src/model';
import { ClauseLoad } from '../../src/presentation/clause-load';

// A condition's beginning and ending told as what happens, never as the mechanic's name and duration (the cold
// playtest, CO-10: "Hild gains inspired for 3h", "under migraine"): in its own words, else the voice table's.
describe('a condition told', () => {
  const voice = voiced.conditions as Record<string, { begins?: string; ends?: string }>;
  it('names only conditions there are, in a short sentence with whom it falls on', () => {
    for (const [id, told] of Object.entries(voice)) {
      expect(Canon.conditions[Canon.resolve('conditions', id)], id).toBeDefined();
      // One that says its beginning in its own words (a death, a drain) has only its ending here.
      expect(told.begins ?? Canon.conditions[Canon.resolve('conditions', id)]!.begins, id).toBeDefined();
      for (const said of [told.begins, told.ends].filter(x => x !== undefined)) {
        expect(said, id).toContain('{target}');
        expect(ClauseLoad.heavy(said), said).toBe(false);
        expect(said, id).not.toMatch(/\bfor \d|\bturns?\b|\bgains\b|\bunder \w+\.$/);
      }
    }
  });
  // Every condition there is, the planes' and the places' laws among them (CO-10's rest), never "gains plane_fire
  // until removed" nor "the_fire expires".
  it('is told in words, beginning and ending, for every condition of the catalog', () => {
    const unsaid = Object.keys(Canon.conditions).flatMap(id => (['begins', 'ends'] as const)
      .filter(when => !CombatPresenter.told(id, when)).map(when => `${id} ${when}`));
    expect(unsaid).toEqual([]);
  });
  // "The pseudodragon uses Prepare Charge. The pseudodragon gathers to charge." (two readers, 28 December)
  it('alone tells an act that only readies the next, and an act that does more is told by its name', () => {
    const state = { combatants: [{ id: 'boar', name: 'The boar' }] } as never;
    const uses = (ability: string) => CombatPresenter.format({ type: 'action', turn: 1,
      command: { actor: 'boar', ability, target: 'boar' } } as unknown as CombatEvent, state);
    expect(uses('prepare_charge')).toBe('');
    expect(uses('charge')).toBe('The boar uses Charge.');
  });
  // Days in the coming on, it was first named on the character's own page (impatient-presser-v3-6, P127: OR-11592).
  it('names a sickness where it is caught, not when it is felt', () => {
    expect(CombatPresenter.told('filth_fever', 'begins')).toMatch(/filth fever is coming on/);
  });
  it('is the voice table\'s where the condition says nothing of its own', () => {
    expect(CombatPresenter.told('inspired', 'begins')).toBe('{target}\'s blood is up.');
    expect(CombatPresenter.told('migraine', 'ends')).toBe('{target}\'s head clears.');
    expect(CombatPresenter.told('torchlit', 'ends')).toBe('{target}\'s torch gutters out.');
  });
});
