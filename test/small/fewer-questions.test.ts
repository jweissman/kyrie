import { describe, expect, it } from 'bun:test';
import { KyrObservations, ModuleCompiler, ModuleParser, ModuleWriter, World, WorldReads, type Call, type Change,
  type Operator, type Predicate } from 'kyr-lang';
import { ActionSchemas } from '../../src/campaign/action-schemas';
import { Operators } from '../../src/campaign/operators';
import { Planner } from '../../src/campaign/planner';
import { PreconditionRest } from '../../src/campaign/precondition-rest';
import { SchemaAsks } from '../../src/campaign/schema-asks';
import { Nearby } from '../../src/campaign/nearby';
import { Tiny } from '../support/tiny';

// Fewer of the world's questions where a decision asks the most (OR-8596; OR-9100 to OR-9102), each answering as
// before: what a query proposes tried against only the parts that ask of it, the facts first (OR-9100), and no more
// read of a need unmet than the part that is (OR-11135); the lines
// perceived found by the places the company stands at, not by asking each line of the module (OR-9101); and a
// candidate tested against what its joins have not proved of it, not the whole precondition (OR-9102). Held here to
// grounding every binding afresh and to the lines' order, on fragments; scripts/performance/asks-oracle.ts held the
// golden walk's record, the lazy placements' and five lives led by the page byte for byte.
const module = new ModuleCompiler().instantiate(ModuleParser.parse(`Module pokes "Pokes" {
  Kind group. Kind place. Kind thing. Kind passage.
  Relation at(entity, place) exclusive. Relation probeable(thing). Relation tried(thing). Relation lit(place).
  Relation carries(group, thing). Relation sells(group, thing). Relation keeper(group). Relation able(group).
  Relation connects(passage, place, place). Relation shut(passage). Relation distinct(entity, entity).
  Relation keeps(group, place). Relation fits(thing, thing).
  Entity party: group "Party". Entity bryn: group "Bryn". Entity hall: place "Hall". Entity yard: place "Yard".
  Entity cup: thing "Cup". Entity bell: thing "Bell". Entity ale: thing "Ale". Entity door: passage "Door".
  Query reaches(a: group, t: thing) means (at(a, ?p) and at(t, ?p)) or carries(a, t).
  Query sees(a: group) means at(a, ?p) and lit(?p).
  Initially Assert at(party, hall). Initially Assert at(bryn, yard). Initially Assert keeper(bryn).
  Initially Assert able(party). Initially Assert lit(hall). Initially Assert probeable(cup). Initially Assert probeable(bell).
  Initially Assert at(cup, hall). Initially Assert at(bell, yard). Initially Assert sells(bryn, ale).
  Initially Assert connects(door, hall, yard). Initially Assert connects(door, yard, hall).
  Initially Assert fits(ale, cup).
  Action poke(actor: group, target: thing, site: place) "Poke {target}" {
    Requires able(actor) and at(actor, site) and reaches(actor, target) and sees(actor) and probeable(target)
      and not tried(target).
    On success { Assert tried(target). }
  }
  Action buy(actor: group, ware: thing, seller: group, site: place) "Buy {ware}" {
    Requires able(actor) and at(actor, site) and at(seller, site) and keeper(seller) and sells(seller, ware)
      and distinct(actor, seller) and not carries(actor, ware).
    On success { Assert carries(actor, ware). }
  }
  Action go(actor: group, way: passage, origin: place, destination: place) "Go by {way}" {
    Requires at(actor, origin) and connects(way, origin, destination) and not shut(way) and connects(way, ?back, origin).
    On success { Assert at(actor, destination). }
  }
  Action turn_in(actor: group, chamber: place, site: place) "Sleep in your own room" {
    Requires able(actor) and at(actor, site) and at(actor, chamber) and keeps(actor, chamber).
    On success { Retract keeps(actor, chamber). }
  }
  Action fill(actor: group, target: thing, filling: thing) "Fill {target} with {filling}" {
    Requires able(actor) and reaches(actor, target) and fits(filling, target) and carries(actor, filling).
    On success { Assert tried(target). }
  }
  Goal false.
}`), 'pokes').module;
const call = ModuleWriter.call, labels = ActionSchemas.labels(module);
const flip = (world: World, name: string, ...args: string[]): Change =>
  ({ kind: world.holds(World.key(call(name, ...args))) ? 'retract' : 'assert', call: call(name, ...args) });
const move = (world: World, who: string, to: string): Change[] =>
  [{ kind: 'retract', call: call('at', who, world.one('at', who)!) }, { kind: 'assert', call: call('at', who, to) }];
// Every schema grounded at every binding of its parameters' types (the actor the party's), each tested whole.
const afresh = (world: World): string[] => module.actions.flatMap(schema => {
  let rows: Record<string, string>[] = [{}];
  for (const p of schema.parameters ?? []) {
    const pool = p.name === 'actor' ? ['party'] : module.entities.filter(e => e.type === p.type).map(e => e.id);
    rows = rows.flatMap(row => pool.map(id => ({ ...row, [p.name]: id })));
  }
  return rows.map(b => ActionSchemas.instance(schema, b, labels)).filter(op => Planner.applicable(world, op))
    .map(op => op.id);
});
const schema = (id: string) => module.actions.find(a => a.id === id)!;
// The parts of a precondition's top conjunction, in order.
const parts = (p: Predicate): Predicate[] => p.kind === 'and' ? [...parts(p.left), ...parts(p.right)] : [p];
const said = (p: Predicate): string => p.kind === 'not' ? `not ${said(p.value)}`
  : p.kind === 'call' ? `${p.name}(${p.args.join(', ')})` : p.kind;

describe('fewer questions, the same answers', () => {
  it('grounds each schema as grounding every binding afresh does, over a seeded walk', () => {
    const operators = new Operators(module), seed = { n: 7 };
    let world = new World(module).apply(module.initial);
    for (let step = 0; step < 80; step++) {
      expect({ step, ids: operators.applicable(world, 'party').map(o => o.id) }).toEqual({ step, ids: afresh(world) });
      seed.n = (Math.imul(seed.n, 1103515245) + 12345) >>> 0;
      const at = seed.n % 2 ? 'hall' : 'yard', changes: Change[][] = [move(world, 'party', at), move(world, 'bryn', at),
        [flip(world, 'lit', at)], [flip(world, 'tried', 'cup')], [flip(world, 'carries', 'party', 'bell')],
        [flip(world, 'carries', 'party', 'ale')], [flip(world, 'shut', 'door')], [flip(world, 'able', 'party')],
        [flip(world, 'keeps', 'party', 'hall')], [flip(world, 'fits', 'ale', seed.n % 3 ? 'cup' : 'bell')]];
      world = world.apply(changes[(seed.n >>> 3) % changes.length]!);
    }
  });
  it('tries what a query proposes against only the parts asking of it, the facts first (OR-9100)', () => {
    const world = new World(module).apply(module.initial);
    const asks = (SchemaAsks as unknown as { of(w: World, s: Operator, bound: boolean): {
      proposing: { facts: Predicate[]; tests: Predicate[] }[] } }).of(world, schema('poke'), true);
    // Not able(actor) nor sees(actor): asked of the actor alone, they are the closed part, asked once before.
    expect(asks.proposing.map(n => [n.facts.map(said), n.tests.map(said)])).toEqual([[['probeable(target)'],
      ['reaches(actor, target)', 'not tried(target)']]]);
  });
  it('reads of what is unmet only the part that is, each part that shares nothing asked by itself', () => {
    const world = new World(module).apply(module.initial);
    const read = (id: string) => {
      const { value, reads } = WorldReads.apart(() => SchemaAsks.met(world, schema(id), 'party'));
      return { met: value, reads: reads?.toSorted() };
    };
    // A company that keeps no room, wherever it stands; and one that carries nothing to fill a cup with, though the
    // cup it reaches is filled by something.
    expect(read('turn_in')).toEqual({ met: false, reads: ['keeps'] });
    expect(read('fill')).toEqual({ met: false, reads: ['carries'] });
  });
  it('asks of a candidate only what its joins have not proved (OR-9102)', () => {
    const buy = schema('buy'), proved = new Set(parts(buy.requires).filter((p): p is Call => p.kind === 'call'
      && (p.name === 'keeper' || p.name === 'sells' || (p.name === 'at' && p.args[0] === 'seller'))));
    expect(parts(PreconditionRest.of(buy.requires, proved, new Map())).map(said)).toEqual(['able(actor)',
      'at(actor, site)', 'distinct(actor, seller)', 'not carries(actor, ware)']);
    // A part asking of a ?variable is never proved: the rest binds it with the parts beside it.
    expect(PreconditionRest.proves(call('connects', 'way', '?back', 'origin'))).toBe(false);
    expect(PreconditionRest.of(buy.requires, new Set(), new Map())).toBe(buy.requires);
  });
});

describe('the lines perceived where the company stands (OR-9101)', () => {
  it('are those every line asked would give, in the module\'s order, at, within, beside and near', async () => {
    const t = await Tiny.start(`
      Place keep "the keep" is site at 0, 0 outdoors.
      Place hall "the hall" is room within keep at 0, 0 indoors.
      Place yard "the yard" is room within keep at 1, 0 outdoors.
      Passage arch "the arch" is path between hall and yard.
      Company party "You" of 1 at hall.
      Person keeper "Oda" at hall { Role "the keeper". Ancestry human. Peaceable. Pronouns she. }
      Observe yard_moss at yard when true "Moss on the yard's stones.".
      Observe draught beside arch from hall as felt when true "A draught through the arch.".
      Observe hall_rushes at hall when true "Rushes on the hall's floor.".
      Observe bells within keep as sound when true "Bells somewhere in the keep.".
      Observe humming near keeper as sound when true "Someone hums.".
      Observe hall_smoke at hall when true "Smoke under the hall's beams.".
      Observe yard_echo beside arch from yard as sound when true "An echo through the arch.".
      Goal false.`, { party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' }], horizon: [] });
    const read = (w: World) => KyrObservations.read(w, 'party', false, Nearby).map(o => o.id.replace('t__', ''));
    expect(read(t.world)).toEqual(['hall_rushes', 'hall_smoke', 'draught', 'bells', 'humming']);
    expect(read(t.world.apply(move(t.world, 'party', 't__yard')))).toEqual(['yard_moss', 'bells', 'yard_echo']);
  }, 30000);
});
