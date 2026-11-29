import { describe, expect, it } from 'bun:test';
import { Battle } from '../../src/arena';
import { Content } from '../../src/content';
import type { CombatEvent, Fighter } from '../../src/model';

// A lizardfolk's bite (OR-2628): the SRD 3.5's full attack, a weapon's blow and the bite beside it, a secondary
// attack at −2 for Multiattack (not −5) for 1d4, at this game's scale; an ability its people are born with (the
// ancestry's techniques), struck with the body's own weapon (the ancestry's natural), never a weapon in hand.
const c = new Content('bite');
const hardy = (f: Fighter): Fighter => ({ ...f, hp: 400, maxHp: 400 });
const fight = (who: Fighter) => {
  const battle = new Battle({ id: 'bite', combatants: [hardy(who), hardy(c.character('warrior', 'g', 'goblins'))],
    abilities: Content.abilities }, 'bite');
  for (let n = 0; battle.state.actor !== who.id && n < 10; n++) { battle.step(battle.chosen()); }
  return battle;
};
const attacks = (events: CombatEvent[]) => events.filter((e): e is Extract<CombatEvent, { type: 'attack' }> =>
  e.type === 'attack');

describe('a lizardfolk\'s bite', () => {
  it('is born to them, the bite their own beside the weapon in hand', () => {
    const lizard = c.character('warrior', 'l', 'fighters', 'lizardfolk');
    expect(lizard.abilities).toContain('bite_and_blade');
    expect(lizard.equipment.bodied?.find(w => w.id === 'bite')).toMatchObject({ damage: '1d4', natural: true });
    expect(lizard.equipment.weapon.natural).toBeFalsy();
    // A human is born to no bite.
    expect(c.character('warrior', 'h', 'fighters', 'human').abilities).not.toContain('bite_and_blade');
  });
  it('strikes the weapon\'s blow, then bites the same foe two worse to land', () => {
    const battle = fight(c.character('warrior', 'l', 'fighters', 'lizardfolk'));
    expect(battle.legalCommands().some(x => x.ability === 'bite_and_blade' && x.target === 'g')).toBe(true);
    const [blade, bite] = attacks(battle.step({ actor: 'l', ability: 'bite_and_blade', target: 'g' }));
    expect(blade).toMatchObject({ target: 'g', natural: false });
    expect(bite).toMatchObject({ target: 'g', weapon: 'bite', natural: true, toHit: blade!.toHit - 2 });
  });
});
