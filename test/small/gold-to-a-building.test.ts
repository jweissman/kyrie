import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// An aim toward a building of a town nobody of the company has been to (OR-11106). The aim to bury the three hanged on
// Wrayford's gatehouse had led nowhere for sixty moves of five led lives: a building was no place the reading of what
// is not known asked of, so that the page said its way was known; and at the foot of its stair, the door locked, the
// gold went off along the bridge and back, the sergeant who lets a mourner up beside it and plain.
const city = `
  Place city "the city" is settlement at 0, 0.
  Place gate "the north gate" is room within city at 0, 0 outdoors.
  Place cross "the market cross" is room within city at 1, 0 outdoors.
  Place bridge "the bridge end" is room within city at 2, 0 outdoors.
  Place span "the bridge" is room within city at 3, 0 outdoors.
  Place yard "the farrier's yard" is room within city at 0, 1 outdoors.
  Place tower "the gatehouse" is building within city.
  Place roof "the top of the gatehouse" is level within tower.
  Place leads "the gatehouse leads" is room within roof at 2, 0 outdoors.
  Passage yard_way "the yard way" is path between gate and yard.
  Passage street "the street" is path between gate and cross.
  Passage lane "the lane" is path between cross and bridge.
  Passage arch "the arch" is path between bridge and span.
  Passage stair "the gate-ward's stair" is stair between bridge and leads
    opening when keyed(party) "The door is locked.".
  Relation keyed(group). Relation buried(place).
  Person gault "Sergeant Gault" at bridge { Role "sergeant of the gate". Ancestry human. Peaceable. Pronouns he. }
  Action ask_up "Ask the sergeant to let you up" at bridge {
    Requires not keyed(actor).
    Time 1.
    On success { Retract at(actor, bridge). Assert at(actor, leads). }
    Result "He unlocks the door himself.".
  }
  Company party "You" of 1 at gate.
  Objective bury when not buried(city) toward tower "Three men hang on the gatehouse rail, and are to be buried.".
  Goal false.`;
const golden = (t: Tiny) => t.gold.map(a => a.label);

describe('an aim toward a building not yet been to', () => {
  it('is led to by the ways there as the company comes to them, and into it by whoever lets it in', async () => {
    const t = await Tiny.start(city, { horizon: ['probing', 'inhabitants'] });
    await t.follow('bury');
    expect(golden(t)).toEqual(['To the market cross']);
    await t.play('To the market cross');
    expect(golden(t)).toEqual(['To the bridge end']);
    await t.play('To the bridge end');
    expect(golden(t)).toEqual(['Ask the sergeant to let you up']);
    await t.play('Ask the sergeant to let you up');
    expect(t.where()).toBe('t__leads');
  });
  it('says no way is known that is not', async () => {
    const t = await Tiny.start(city.replace('Company party "You" of 1 at gate', 'Company party "You" of 1 at yard')
      .replace('is path between gate and yard', 'is path between gate and yard opening when keyed(party) "Barred."'),
    { horizon: ['probing', 'inhabitants'] });
    await t.follow('bury');
    expect(t.glance.continuance && 'said' in t.glance.continuance ? t.glance.continuance.said : '')
      .not.toContain('is known, but nothing here');
  });
});
