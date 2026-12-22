import { describe, expect, it } from 'bun:test';
import { KyrInterpreter, ModuleCompiler, ModuleParser, ModuleWriter, World, WorldMade, type Call, type Module } from 'kyr-lang';

// "Make { … }" in what an act does (Makings, OR-10482): the declarations a module makes its places, ways and things
// by, lowered as the module's are, and in the world by the act that makes them (WorldMade). What would be more than an
// entity and its facts, or a person, is refused as it is read, with why.
class Made {
  static readonly vocabulary = `
  Kind place. Kind passage. Kind group. Kind member. Kind thing. Kind fact. Kind waykind. Kind condition.
  Kind change. Kind good. Kind verb.
  Relation passageKind(passage, waykind). Measure travelTime(passage). Relation indoors(place). Relation settled(place).
  Relation at(entity, place) exclusive. Relation on(entity, passage). Relation connects(passage, place, place).
  Relation revealedBy(passage, fact). Relation needs(entity, entity). Relation knows(group, fact).
  Relation probeable(entity). Relation suits(entity, verb). Entity looking: verb "looked over".
  Relation state(entity, condition) exclusive. Relation roofs(place, place). Relation done(place).
  Entity crew: group "the crew". Entity axe: thing "an axe". Entity way_in: fact "The way in.".
  Place town "a town" is settlement. Place hall "the hall" is building within town. Place yard "the yard" is room within town.
  Place moor "the moor" is region.`;
  // What an act of the yard's (or where it is said to be) makes.
  static module(makes: string, parts = 'given(site: place)', more = ''): Module {
    return ModuleParser.parse(`Module t "T" {${this.vocabulary}
  Action ${parts} "Build" { Requires not done(${parts.includes('site') ? 'site' : 'yard'}). On success { ${makes} }
    Result "Built.". }
  ${more}
  Goal false.\n}`);
  }
  static checked(makes: string, parts?: string): Module {
    const m = this.module(makes, parts); new ModuleCompiler().validate(m); return m;
  }
  static world(m: Module): World { return new World(m).apply(m.initial); }
  // The act done with this for its site.
  static done(world: World, site: string): World {
    const [act] = world.module.actions;
    return world.apply(act!.success.map(c => ({ ...c, call: this.at(c.call, site),
      ...c.makes ? { makes: WorldMade.bound(c.makes, { site }) } : {} })));
  }
  private static at(c: Call, site: string): Call { return { ...c, args: c.args.map(a => (a === 'site' ? site : a)) }; }
}
describe('what an act makes, as it is written', () => {
  const kyr = `Make { Place shed "a shed at {site}" is building within site. Place loft "its loft" is room within shed.
    Passage door "a door" between site and shed needing axe. Passage drop "a drop" between loft and site one way hidden until way_in.
    Entity log: thing "a log". Assert at(log, loft). Assert roofs(shed, site). }`;
  it('is each thing with what holds of it by what it is within, named for the act, what it was done with and the time', () => {
    const world = Made.world(Made.checked(kyr)), once = Made.done(world, 'yard'), twice = Made.done(once, 'yard');
    const shed = 'given_made__shed__yard__1', loft = 'given_made__loft__yard__1', facts = once.describe();
    expect(once.introduced(world).map(e => [e.id, e.name, e.space?.parent])).toEqual([[shed, 'a shed at {yard}', 'yard'],
      [loft, 'its loft', shed], ['given_made__door__yard__1', 'a door', undefined],
      ['given_made__drop__yard__1', 'a drop', undefined], ['given_made__log__yard__1', 'a log', undefined]]);
    expect(facts).toEqual(expect.arrayContaining([`roofs(${shed}, yard)`, `settled(${shed})`, `settled(${loft})`,
      `indoors(${loft})`, `connects(given_made__door__yard__1, ${shed}, yard)`, 'needs(given_made__door__yard__1, axe)',
      `connects(given_made__drop__yard__1, ${loft}, yard)`, 'revealedBy(given_made__drop__yard__1, way_in)']));
    expect(facts).not.toContain(`indoors(${shed})`);
    expect(twice.introduced(once).map(e => e.id)).toContain('given_made__shed__yard__2');
    expect(Made.done(once, 'town').introduced(once).map(e => e.id)).toContain('given_made__shed__town__1');
    expect(world.introduced(world)).toEqual([]);
  });
  it('is written back as it is read, its own count of itself unsaid', () => {
    const m = Made.module(kyr), text = ModuleWriter.write(m), again = ModuleParser.parse(text);
    expect(text).toContain('Make { ');
    expect(text).not.toMatch(/given_made|\+/);
    expect(again.actions[0]!.success).toEqual(m.actions[0]!.success);
    expect(again.measures).toEqual(m.measures);
  });
  it('is offered only where it could stand: a room is of no moor', () => {
    const world = Made.world(Made.checked('Make { Place pit "a pit" is room within site. }')), [change] = world.module.actions[0]!.success;
    expect(['yard', 'town', 'moor'].map(site => world.admits([{ ...change!, makes: WorldMade.bound(change!.makes!, { site }) }]))).toEqual([true, true, false]);
  });
  it('is what the reference interpreter offers acts for, once it is made', () => {
    const start = KyrInterpreter.start(Made.checked('Make { Place shed "a shed" is building within site. Assert roofs(shed, site). }'));
    const [yard] = start.offered().filter(a => a.binding.site === 'yard');
    // The yard is no place a building can be: a room, which holds rooms.
    expect([yard, start.offered().map(a => a.id)]).toEqual([undefined, ['given(town)']]);
    const { next } = start.take('given(town)');
    expect(next.offered().map(a => a.id)).toEqual(['given(town)']);
    expect(next.world.test(ModuleWriter.call('roofs', 'given_made__shed__town__1', 'town'))).toBe(true);
  });
  it('is twice what it makes where it makes twice', () => {
    const world = Made.world(Made.checked('Make { Entity a: thing "one". } Make { Entity a: thing "other". }'));
    expect(Made.done(world, 'yard').introduced(world).map(e => [e.id, e.name]))
      .toEqual([['given_made__a__yard__1', 'one'], ['given_made2__a__yard__1', 'other']]);
  });
});
describe('what an act may not make', () => {
  const refused: [string, string][] = [
    ['Entity bo: group "Bo".', 'Act given makes bo, a person: people are not made in play yet'],
    ['Person bo "Bo" at site { }', 'Act given makes bo, a person: people are not made in play yet'],
    ['Place site "a site" is room.', 'Act given makes site, which it already calls something else'],
    ['Thing bell "a bell" at site { State still "It is still.". }', 'Act given makes something with more to it'],
    ['Assert done(site).', 'Act given makes nothing'],
    ['Place shed "a shed" is building within hall.', 'shed is a building, and cannot be within the hall, a building'],
    ['Place shed "a shed" is building within crew.', 'shed is made within crew, which is no place'],
    ['Place shed "a shed" is building. Assert roofs(shed, crew).', 'Invalid argument crew in roofs(shed, crew)'],
    ['Entity a: thing "a {nobody}".', 'a is named by nobody, which is nothing here'],
    ['Entity a: gadget "a gadget".', 'gadget'],
  ];
  it.each(refused)('%s', (makes, why) => {
    expect(() => Made.checked(`Make { ${makes} }`)).toThrow(why);
  });
  it('anything, where nobody does it', () => {
    expect(() => Made.module('Assert done(site).', undefined, 'Rule grows when done(yard) { Make { Entity a: thing "a". } }'))
      .toThrow('Rule grows: Make is what an act does (On success, On failure, On discuss)');
  });
});
