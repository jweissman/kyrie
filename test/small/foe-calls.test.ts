import { describe, expect, it } from 'bun:test';
import { Battle } from '../../src/arena';
import { CombatProjection } from '../../src/combat-projection';
import { Content } from '../../src/content';
import { FoeIntents } from '../../src/foe-intents';
import { HeavyBlow } from '../../src/heavy-blow';
import { ItemCatalog } from '../../src/item-catalog';
import type { Command, Fighter } from '../../src/model';
import { FightAnswers } from '../../src/ui/fight-answers';
import { CombatModel } from '../../src/ui/combat-model';
import { CombatTelling } from '../../src/ui/combat-telling';

// A foe that calls for help (Summoning.calls; OR-11142, DR-401: what a fight asks): it gathers a call as a round opens,
// and one of its own joins the fight as the next opens, unless the call is broken as a heavy blow is.
type Asked = Parameters<Content['createCreature']>[2];
class Called {
  static foe(id: string, asked: Asked, name: string): Fighter {
    return { ...CombatProjection.fighter(ItemCatalog.canon, new Content(id).createCreature(ItemCatalog.canon, id,
      asked), 'goblins'), name };
  }
  static chief(id = 'chief'): Fighter {
    return Called.foe(id, { raceId: 'goblin', classId: 'ranger', level: 2, variations: ['caller'] }, 'the goblin chief');
  }
  static wolf(): Fighter {
    return Called.foe('wolf', { raceId: 'wolf', variations: ['pack_leader', 'pack_voice'] }, 'the lead wolf');
  }
  static fight(company: number, foes: Fighter[], seed: string): Battle {
    const ours = Array.from({ length: company }, (_, i) =>
      new Content(`w${i}`).character('warrior', `w${i}`, 'fighters', 'human'));
    return new Battle({ id: 'bout', combatants: [...ours, ...foes], abilities: Content.abilities }, `calls-${seed}`);
  }
  static does(b: Battle, ability: string, target?: string): Command {
    return b.legalCommands().find(c => c.ability === ability && (!target || c.target === target))!;
  }
  // Played until so many rounds have begun, the company's turns by the way given.
  static play(b: Battle, rounds: number, way: (b: Battle) => Command): Battle {
    while (!b.state.outcome && b.events.filter(e => e.type === 'initiative').length < rounds) {
      b.step(b.playerControls(b.state.actor) ? way(b) : b.chosen());
    }
    return b;
  }
  static waits(this: void, b: Battle): Command { return Called.does(b, 'wait'); }
  static told(b: Battle): string { return CombatTelling.since(b.events, 0, b.state).map(t => t.text).join(' '); }
}
const seeds = ['a', 'b', 'c', 'd', 'e', 'f'];

describe('a foe that calls for help', () => {
  it('gathers the call as the round opens, and says so before the company acts', () => {
    const b = Called.fight(2, [Called.chief()], 'a');
    while (!b.playerControls(b.state.actor)) { b.step(b.chosen()); }
    expect(HeavyBlow.gathering(b.state.combatants, 'fighters').map(f => f.windup!.ability)).toEqual(['call_for_help']);
    expect(FoeIntents.lines(b)).toEqual(['The goblin chief is about to shout for help.']);
    expect(CombatModel.build(b, undefined, undefined, { quick: true }).foes[0]!.intent).toBe('about to call for help');
  });
  it('is joined by one of its people, who acts from the round after', () => {
    for (const seed of seeds) {
      const b = Called.play(Called.fight(2, [Called.chief()], seed), 3, Called.waits);
      const [came] = b.state.combatants.filter(f => f.summoner === 'chief');
      expect([came?.raceId, came?.classId, came?.name]).toEqual(['goblin', 'commoner', 'the lookout']);
      expect(Called.told(b)).toContain('The lookout comes at their call.');
    }
  });
  it('is joined by another of its kind, where it is a beast', () => {
    const b = Called.play(Called.fight(2, [Called.wolf()], 'a'), 3, Called.waits);
    expect(b.state.combatants.filter(f => f.summoner).map(f => [f.raceId, f.name])).toEqual([['wolf', 'the wolf']]);
  });
  it('is answered once in a fight, and never by those who came', () => {
    const b = Called.play(Called.fight(4, [Called.chief(), Called.chief('second')], 'b'), 9, Called.waits);
    expect(b.events.filter(e => e.type === 'summon')).toHaveLength(1);
  });
  it('is not made by a side that is not the fewer', () => {
    const b = Called.play(Called.fight(1, [Called.chief()], 'a'), 5, Called.waits);
    expect(b.events.filter(e => e.type === 'windup')).toEqual([]);
  });
  it('is lost to a blow that takes a quarter of its strength, and nobody comes', () => {
    let broken = 0;
    for (const seed of seeds) {
      const b = Called.play(Called.fight(2, [Called.chief()], seed), 2, x => Called.does(x, 'melee', 'chief'));
      const lost = b.events.some(e => e.type === 'interrupt' && e.actor === 'chief');
      if (b.state.outcome) { continue; }
      const c = Called.play(b, 3, Called.waits);
      expect(c.events.some(e => e.type === 'summon')).toBe(!lost);
      broken += Number(lost);
    }
    expect(broken).toBeGreaterThan(0);
  });
  it('is answered on the rows by what may break it, and not by a guard', () => {
    const b = Called.fight(2, [Called.chief()], 'a');
    while (!b.playerControls(b.state.actor)) { b.step(b.chosen()); }
    const actor = b.state.combatants.find(f => f.id === b.state.actor)!;
    expect(FightAnswers.of(b.state, actor, Content.ability('defend')!)).toEqual({});
    expect(FightAnswers.of(b.state, actor, Content.ability('melee')!).breaks!.chief!.blow).toBe('call for help');
  });
});
