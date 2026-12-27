import { describe, expect, it } from 'bun:test';
import { Battle } from '../../src/arena';
import { CombatProjection } from '../../src/combat-projection';
import { Content } from '../../src/content';
import { FoeIntents } from '../../src/foe-intents';
import { HeavyBlow } from '../../src/heavy-blow';
import { ItemCatalog } from '../../src/item-catalog';
import type { Command, Fighter } from '../../src/model';
import { CompanyPortraits } from '../../src/paintings/company-portraits';
import { PresentationInstall } from '../../src/paintings/presentation-install';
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
  // The chief with two of his own: the least that calls (Summoning.band).
  static band(): Fighter[] {
    return [Called.chief(), ...['one', 'two'].map(id => Called.foe(id, { raceId: 'goblin', classId: 'thief', level: 1 },
      'a goblin'))];
  }
  static wolves(many: number): Fighter[] {
    return ['wolf', 'second', 'third'].slice(0, many).map(id => Called.foe(id, { raceId: 'wolf' }, 'a wolf'));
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
  static gathering(b: Battle): boolean { return b.state.combatants.some(f => f.id === 'chief' && !!f.windup); }
  static waits(this: void, b: Battle): Command { return Called.does(b, 'wait'); }
  static told(b: Battle): string { return CombatTelling.since(b.events, 0, b.state).map(t => t.text).join(' '); }
}
const seeds = ['a', 'b', 'c', 'd', 'e', 'f'];

describe('a foe that calls for help', () => {
  it('gathers the call as the round opens, and says so before the company acts', () => {
    const b = Called.fight(4, Called.band(), 'a');
    while (!b.playerControls(b.state.actor)) { b.step(b.chosen()); }
    expect(HeavyBlow.gathering(b.state.combatants, 'fighters').map(f => f.windup!.ability)).toEqual(['call_for_help']);
    expect(FoeIntents.lines(b)).toContain(
      'The goblin chief is about to shout for help. Hurt the goblin chief for 4 or more, and it comes to nothing.');
    expect(CombatModel.build(b, undefined, undefined, { quick: true }).foes[0]!.intent).toBe('about to call for help');
  });
  it('is joined by one of its people, who acts from the round after', () => {
    for (const seed of seeds) {
      const b = Called.play(Called.fight(4, Called.band(), seed), 3, Called.waits);
      const [came] = b.state.combatants.filter(f => f.summoner === 'chief');
      expect([came?.raceId, came?.classId, came?.name]).toEqual(['goblin', 'thief', 'the lookout']);
      expect(Called.told(b)).toContain('The goblin chief calls for help. The lookout comes at their call.');
    }
  });
  it('of a people that is painted, is joined by one with a face, and nobody else\'s here', () => {
    PresentationInstall.install();
    const captain = Called.foe('chief', { raceId: 'human', classId: 'warrior', level: 3, variations: ['caller'] }, 'the captain');
    const b = Called.play(Called.fight(4, [captain, ...Called.band().slice(1)], 'a'), 3, Called.waits), taken = new Set<string>();
    const faces = new Map(['w0', 'w1', 'chief'].map(id => [id, CompanyPortraits.member({ id, name: id, raceId: 'human',
      classId: 'thief' }, {}, taken)!] as const));
    const face = CombatModel.build(b, undefined, faces, { quick: true }).foes.find(f => f.name === 'the lookout')?.face;
    expect([!!face, [...faces.values()].some(f => f.id === face?.id)]).toEqual([true, false]);
  });
  it('is joined by another of its kind, where it is a beast', () => {
    const b = Called.play(Called.fight(4, Called.wolves(3), 'a'), 3, Called.waits);
    expect(b.state.combatants.filter(f => f.summoner).map(f => [f.raceId, f.name])).toEqual([['wolf', 'the wolf']]);
  });
  it('gathers a blow instead, where it stands alone, or its side is not the fewer', () => {
    for (const [company, pack] of [[2, 1], [2, 2], [3, 3]] as const) {
      const b = Called.play(Called.fight(company, Called.wolves(pack), 'a'), 4, Called.waits);
      const gathered = b.events.flatMap(e => e.type === 'windup' ? e.detail : []);
      expect([...new Set(gathered)]).toEqual([Content.ability('bearing_leap')!.windup!]);
    }
  });
  it('is answered once in a fight, and never by those who came', () => {
    const b = Called.play(Called.fight(4, [Called.chief('second'), ...Called.band().slice(0, 2)], 'b'), 9, Called.waits);
    expect(b.events.filter(e => e.type === 'summon')).toHaveLength(1);
  });
  it('is lost to a blow that takes a quarter of its strength, and nobody comes', () => {
    let broken = 0;
    for (const seed of seeds) {
      const b = Called.play(Called.fight(4, Called.band(), seed), 3, x => Called.gathering(x)
        ? Called.does(x, 'melee', 'chief') : Called.does(x, 'wait'));
      if (!b.state.combatants.some(f => f.id === 'chief' && f.hp > 0)) { continue; }
      const lost = b.events.some(e => e.type === 'interrupt' && e.actor === 'chief');
      expect(b.events.some(e => e.type === 'summon')).toBe(!lost);
      broken += Number(lost);
    }
    expect(broken).toBeGreaterThan(0);
  });
  it('is answered on the rows by what may break it, and not by a guard', () => {
    const b = Called.fight(4, Called.band(), 'a');
    while (!b.playerControls(b.state.actor)) { b.step(b.chosen()); }
    const actor = b.state.combatants.find(f => f.id === b.state.actor)!;
    expect(FightAnswers.of(b.state, actor, Content.ability('defend')!)).toEqual({});
    expect(FightAnswers.of(b.state, actor, Content.ability('melee')!).breaks!.chief!.blow).toBe('call');
  });
});
