import { describe, expect, it } from 'bun:test';
import { AbilityUse } from '../../src/ability-use';
import { Battle } from '../../src/arena';
import { CombatProjection } from '../../src/combat-projection';
import { Content } from '../../src/content';
import { FoeIntents } from '../../src/foe-intents';
import { ItemCatalog } from '../../src/item-catalog';
import type { Command, Fighter } from '../../src/model';
import { ChoiceList } from '../../src/presentation/choice-list';
import { Quarry } from '../../src/quarry';
import { FightAnswers } from '../../src/ui/fight-answers';
import { CombatModel } from '../../src/ui/combat-model';

// One of a band stands in front of whoever gathers a blow or a call (HeavyBlow.screen; OR-11143, DR-401: what a fight
// asks): from the guard's turn to its next, what is aimed at the one gathering finds the guard.
type Asked = Parameters<Content['createCreature']>[2];
class Guarded {
  static foe(id: string, asked: Asked, name: string): Fighter {
    return { ...CombatProjection.fighter(ItemCatalog.canon, new Content(id).createCreature(ItemCatalog.canon, id,
      asked), 'goblins'), name };
  }
  static fight(seed: string, company: ('warrior' | 'mage')[] = ['warrior', 'mage'], hp = 60): Battle {
    const ours = company.map((c, i) => ({ ...new Content(`c${i}`).character(c, `c${i}`, 'fighters', 'human'), maxHp: 60,
      hp }));
    return new Battle({ id: 'bout', combatants: [...ours,
      Guarded.foe('captain', { raceId: 'human', classId: 'warrior', level: 3, variations: ['heavy_handed'] }, 'the captain'),
      Guarded.foe('outlaw', { raceId: 'human', classId: 'warrior' }, 'the outlaw')],
    abilities: Content.abilities }, `guards-${seed}`);
  }
  static find(b: Battle, id: string): Fighter { return b.state.combatants.find(f => f.id === id)!; }
  static does(b: Battle, ability: string, target?: string): Command {
    return b.legalCommands().find(c => c.ability === ability && (!target || c.target === target))!;
  }
  // The company waits until the outlaw stands in front of the captain and one of the company's turn has come.
  static screened(seed: string, company?: ('warrior' | 'mage')[]): Battle {
    const b = Guarded.fight(seed, company);
    for (let i = 0; i < 60; i++) {
      const ours = b.playerControls(b.state.actor);
      if (ours && Guarded.find(b, 'captain').windup && Guarded.find(b, 'captain').statuses.some(s => s.id === 'guarded')) {
        return b;
      }
      b.step(ours ? Guarded.does(b, 'wait') : b.chosen());
    }
    throw new Error(`Nobody stood in front of the captain (${seed})`);
  }
}
const seeds = ['a', 'b', 'c', 'd'];

describe('one who stands in front of another that gathers', () => {
  it('means to as the round opens, and says so', () => {
    const b = Guarded.fight('a');
    while (!b.playerControls(b.state.actor)) { b.step(b.chosen()); }
    expect(b.state.intents!.outlaw).toMatchObject({ ability: 'guard', target: 'captain' });
    expect(FoeIntents.lines(b).join(' ')).toContain('The outlaw steps toward the captain, to stand in front.');
  });
  // A necromancer's ray at a zombie that a living man stood in front of found nobody it could harm, and the fight ended
  // in an error (CI, 25 December).
  it('is gone by, by what could not touch them', () => {
    const content = new Content('ray'), mage = content.character('mage', 'mage', 'fighters', 'human');
    const living = content.character('warrior', 'living', 'goblins', 'human');
    const dead = { ...content.creature('zombie', 'dead', 'goblins', 1),
      statuses: [{ id: 'guarded', duration: 2, remaining: 2, by: 'living' }] };
    const meets = (id: string) => AbilityUse.guard(Content.ability(id)!, mage, 'dead', [mage, living, dead])?.id;
    expect([meets('melee'), meets('disrupt_undead')]).toEqual(['living', undefined]);
  });
  it('is found by a blow aimed at the other', () => {
    for (const seed of seeds) {
      const b = Guarded.screened(seed), from = b.events.length;
      b.step(Guarded.does(b, 'melee', 'captain'));
      const came = b.events.slice(from);
      expect(came.find(e => e.type === 'intercept')).toMatchObject({ actor: 'outlaw', target: 'captain' });
      expect(came.filter(e => e.type === 'attack' && e.actor.startsWith('c') && e.actor !== 'captain')
        .every(e => e.type === 'attack' && e.target === 'outlaw')).toBe(true);
    }
  });
  it('is said on the row of the one behind, whose blow nothing aimed at them alone will break', () => {
    const b = Guarded.screened('a', ['warrior']), actor = Guarded.find(b, 'c0');
    const rows = ChoiceList.combat(CombatModel.build(b, undefined, undefined, { quick: true }));
    const row = ChoiceList.all(rows).flatMap(c => c.children ?? []).find(c => c.id === 'ability:melee/captain')!;
    expect([row.stake, row.odds, row.harm]).toEqual(['meets the outlaw', undefined, undefined]);
    expect(FightAnswers.of(b.state, actor, Content.ability('melee')!)).toEqual({});
    const spent = { ...b.state, combatants: b.state.combatants.map(f => f.id === 'captain' ? { ...f, hp: 1 } : f) };
    expect(FightAnswers.of(spent, actor, Content.ability('melee')!)).toEqual({});
    expect(Object.keys(FightAnswers.of(spent, actor, Content.ability('thunderclap')!).breaks!)).toEqual(['captain']);
  });
  it('is out of the way once it cannot act', () => {
    const b = Guarded.screened('a'), foes = b.state.combatants.map(f => f.id !== 'outlaw' ? f
      : { ...f, statuses: [...f.statuses, { id: 'stunned', remaining: 1 }] });
    const open = FightAnswers.of({ ...b.state, combatants: foes }, Guarded.find(b, 'c0'), Content.ability('melee')!);
    expect(Object.keys(open.breaks ?? {})).toEqual(['captain']);
  });
});

describe('one of the company braced for a heavy blow', () => {
  it('is not stood in front of', () => {
    const b = Guarded.screened('a'), at = Guarded.find(b, 'captain').windup!.target;
    const [guard] = b.state.combatants.filter(f => f.team === 'fighters' && f.id !== at);
    const worth = [[], [{ id: 'defending', remaining: 1, by: at }]].map(statuses => {
      const aimed = { ...Guarded.find(b, at), hp: 3, statuses };
      const combatants = b.state.combatants.map(f => f.id === at ? aimed : f);
      return Quarry.cover({ ...b.state, combatants, intents: { captain: Guarded.find(b, 'captain').windup! } }, guard!, aimed);
    });
    expect(worth[0]).toBeGreaterThan(0);
    expect(worth[1]).toBe(0);
  });
  it('is not said to be about to fall to it', () => {
    let said = 0;
    for (const seed of seeds) {
      const b = Guarded.fight(seed, ['warrior'], 8);
      while (!b.playerControls(b.state.actor)) { b.step(b.chosen()); }
      if (b.state.outcome || !FoeIntents.lines(b)[0]!.includes('could bring')) { continue; }
      b.step(Guarded.does(b, 'defend'));
      const captain = Guarded.find(b, 'captain');
      if (!captain.windup || b.state.outcome) { continue; }
      expect(FoeIntents.lines(b).find(l => l.startsWith('The captain'))).not.toContain('could bring');
      said++;
    }
    expect(said).toBeGreaterThan(0);
  });
});
