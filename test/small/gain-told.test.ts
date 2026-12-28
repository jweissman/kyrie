import { describe, expect, it } from 'bun:test';
import { CombatPresenter } from '../../src/presentation/combat-presenter';
import { LineMoments } from '../../src/presentation/line-moments';
import type { CombatEvent } from '../../src/model';

// What a company member gains is said as the thing it is (S3-0's mage run, step 48, GR-10: "Ilse gains 1 Lantern"
// beside Gek's "a lantern" in the same turn): one of a kind the catalogue names is a thing taken; a count is a count.
const state = { combatants: [{ id: 'ilse', name: 'Ilse' }] } as never;
const gain = (detail: string, amount: number) => ({ type: 'gain', actor: 'ilse', target: 'ilse', detail, amount }) as
  unknown as CombatEvent;
describe('what is gained, told', () => {
  it('says one named thing as taken, with its article', () => {
    expect(CombatPresenter.format(gain('Lantern', 1), state)).toBe('Ilse takes a lantern.');
    expect(CombatPresenter.format(gain('Ivory comb', 1), state)).toBe('Ilse takes an ivory comb.');
    // One whose name is of several, with none (a bunch picked was "a healing herbs": OR-11051).
    expect(CombatPresenter.format(gain('Healing herbs', 1), state)).toBe('Ilse takes healing herbs.');
  });
  it('says the article a name opens with small, within its line', () => {
    expect(CombatPresenter.format(gain('An Aenean counting-coin', 1), state)).toBe('Ilse takes an Aenean counting-coin.');
    expect(CombatPresenter.got(gain('The green lens of a Pharos', 1) as never, 'Ilse')?.what).toBe('the green lens of a Pharos');
  });
  it('keeps counts as counts, and a thing already said with its article as it is', () => {
    expect(CombatPresenter.format(gain('Lantern', 2), state)).toBe('Ilse gains 2 lanterns.');
    expect(CombatPresenter.format(gain('experience', 1), state)).toBe('Ilse gains 1 experience.');
    expect(CombatPresenter.format(gain("Davy's red coat", 1), state)).toBe("Ilse takes Davy's red coat.");
  });
  it('says a thing called yours as yours, whoever of the company takes it, never "1 your shortbow" (OR-9902)', () => {
    expect(CombatPresenter.format(gain('your shortbow', 1), state)).toBe('Ilse takes your shortbow.');
    expect(CombatPresenter.update(gain('your shortbow', 1))).toBe(false);
  });
  it('tells what a level teaches in one line, each by its name', () => {
    const learn = (detail: string) => ({ type: 'learn', turn: 0, actor: 'ilse', target: 'ilse', detail }) as CombatEvent;
    const at = [learn('backstab'), learn('First blood')];
    expect(CombatPresenter.learnt(at, state)).toBe('Ilse learns Backstab and First blood.');
    expect(LineMoments.again(at[0]!, at[1])).toBe(true);
    expect(LineMoments.again(at[1]!, gain('experience', 1))).toBe(false);
  });
});
