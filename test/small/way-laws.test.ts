import { describe, expect, it } from 'bun:test';
import { ModuleParser, ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';

// A kind of place has laws of its own (OR-10605): what a force or a rule does to a way is said once of the kind of
// place, and holds in every way with an end in one.
const start = (kyr: string | readonly string[]) => Tiny.start(kyr, { horizon: ['belongings', 'probing'] });
const ways = (t: Tiny) => t.journey.choices().map(c => c.command).filter(c => c.startsWith('go('));
const says = (t: Tiny) => JSON.stringify(t.leaf);

// Three isles one below another, a kite that can be raised on the lowest.
const isles = (law: string) => `
  Entity open_sky: law "the open sky" ${law}.
  Place air "the upper air" is region.
  Place isles "the isles" is wilderness within air at 0, 0.
  Place upper "Mero" is room within isles at 0, 0 outdoors.
  Place beside "Little Mero" is room within isles at 1, 0 outdoors.
  Place lower "Nacre" is room within isles at 0, 1 outdoors 1 down.
  Initially Assert law(isles, open_sky).
  Passage fall "the waterfall" is drift between upper and lower.
  Passage bridge "the rope bridge" is bridge between upper and beside.
  Company party "You" of 1 at lower.
  Thing kite "the wind-kite" at lower {
    State furled "The kite lies furled.". State caught "The kite tugs upward.".
    Change raise "Raise the wind-kite" from furled to caught.
    Change furl "Furl the wind-kite" from caught to furled.
  }
  Query updraft(p: place) means at(?k, p) and state(?k, caught).
  Goal false.`;

describe('A kind of place (OR-10605)', () => {
  it('lets its ways go down and not up, and both ways between two as high as each other', async () => {
    const t = await start(isles('one way down'));
    expect(ways(t)).toEqual([]);
    t.journey.assert('at', 'party', 'upper');
    await t.play('To Nacre');
    expect(t.where()).toBe('t__lower');
  });
  it('lifts its one way while what it excepts holds of the place, and no longer', async () => {
    const t = await start(isles('one way down unless updraft(?place)'));
    expect(ways(t)).toEqual([]);
    await t.play('Raise the wind-kite');
    expect(ways(t)).toEqual(['go(t__fall,t__upper)']);
    await t.play('Furl the wind-kite');
    expect(ways(t)).toEqual([]);
    await t.play('Raise the wind-kite', 'To Mero', 'To Little Mero', 'To Mero');
    expect(t.where()).toBe('t__upper');
  });
  it('opens all its ways while its condition holds of each place, whichever file each way is in', async () => {
    const t = await start([`Module t "T" {
      Entity showground: law "a showground" opening when pitched(?place) "The show has gone on.".
      Relation pitched(place). Relation admitted(group).
      Place green "the green" is room at 0, 0 outdoors.
      Place ring "the ring" is room at 1, 0 outdoors. Place yard "the yard" is room at 1, 1 outdoors.
      Initially Assert law(ring, showground). Initially Assert law(yard, showground). Initially Assert pitched(yard).
      Company party "You" of 1 at green.
      Thing bill "the bill" at green { State whole "A bill is pasted up.". State torn "The bill is torn.".
        Change tear "Tear the bill" from whole to torn. }
      Rule pitch when state(bill, torn) and not pitched(ring) { Assert pitched(ring). }
      Goal false. }`, `Module t "T" {
      Passage flap "the flap" is doorway between green and ring opening when admitted(party) "The flap is laced.".
      Passage back "the way behind" is path between green and yard.
      Passage curtain "the curtain" is doorway between ring and yard. }`]);
    expect(ways(t)).toEqual(['go(t__back,t__yard)']);
    expect(says(t)).toContain('The show has gone on.');
    expect(says(t)).not.toContain('The flap is laced.');
    await t.play('Tear the bill');
    expect(says(t)).toContain('The flap is laced.');
    await t.play('To the yard');
    expect(ways(t).sort()).toEqual(['go(t__back,t__green)', 'go(t__curtain,t__ring)']);
  });
  it('asks for what it needs of whoever crosses into it, and lets anyone out', async () => {
    const t = await start(`
      Entity drowned: law "under the water" needing breath going to drowned.
      Entity breath: capability "Breath under water".
      Place stair "the stair" is room at 0, 0 outdoors. Place street "the drowned street" is room at 1, 0.
      Place church "the drowned church" is room at 2, 0.
      Initially Assert law(street, drowned). Initially Assert law(church, drowned).
      Passage steps "the steps" is path between stair and street.
      Passage door "the church door" is path between street and church.
      Company party "You" of 1 at stair. Goal false.`);
    expect(ways(t)).toEqual([]);
    t.journey.assert('at', 'party', 'street');
    await t.play('To the drowned church', 'To the drowned street', 'To the stair');
    expect(t.where()).toBe('t__stair');
  });
  it('is written back as it was said, and refused where nothing is under it or it is no law', () => {
    const line = 'Entity sky: law "the sky" one way down unless lifted(?place) needing wings going to sky '
      + 'opening when calm() "A gale.".';
    const source = `Module t "T" { Kind law. Kind place. Kind wing. ${line} }`;
    expect(ModuleWriter.write(ModuleParser.parse(source))).toContain(line);
    expect(start('Entity sky: law "the sky" one way down. Place a "A" is room. Company party "You" of 1 at a.'))
      .rejects.toThrow('no place is under it');
    expect(() => ModuleParser.parse('Module t "T" { Kind thing. Entity rock: thing "a rock" one way down. }'))
      .toThrow('only a law says what the ways of its places are');
    expect(() => ModuleParser.parse('Module t "T" { Kind law. Entity sky: law "the sky" needing wings going to sea. }'))
      .toThrow('its own places');
  });
});
