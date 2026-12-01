import { describe, expect, it } from 'bun:test';
import { ModuleCompiler, ModuleParser, ModuleWriter, QueryProposals, World, type Change, type Operator } from 'kyr-lang';
import { ActionSchemas } from '../../src/campaign/action-schemas';
import { Operators } from '../../src/campaign/operators';
import { Planner } from '../../src/campaign/planner';
import { SchemaAsks } from '../../src/campaign/schema-asks';

// What a query proposes, compiled (QueryProposals, OR-1700): reaches(actor, ?t) asked through what is given (where the
// actor stands, what it carries), never every fact of a relation; and attack's need of it (SchemaAsks): no opponent
// reached, and attack is not grounded. The proposals may be more than the answers, never fewer; the actions offered,
// kept from world to world, are every binding of every schema tested whole, after each change that moves what reaches
// reads: an opponent coming into reach and going out of it, peace made where no one moves, someone hidden seen, the
// actor another, a cage opened, a long spear taken up across an open door.
const module = new ModuleCompiler().instantiate(ModuleParser.parse(`Module reach "Reach" {
  Kind group. Kind place. Kind passage. Kind thing. Kind fact.
  Relation at(entity, place) exclusive. Relation connects(passage, place, place). Relation guards(group, passage).
  Relation inside(entity, entity). Relation shut(entity). Relation able(group). Relation peaceable(group).
  Relation unseen(group, group). Relation revealedBy(entity, fact). Relation knows(group, fact).
  Relation wields(group, thing). Relation long(thing). Relation memberOf(group, group).
  Relation ownedItem(entity, group). Relation distinct(entity, entity).
  Query noticed(x: entity, a: group) means (not revealedBy(x, ?f) or (revealedBy(x, ?f) and knows(a, ?f)))
    and not unseen(x, a).
  Query reaches(a: group, t: entity) means noticed(t, a) and ((at(a, ?p) and at(t, ?p))
    or (at(a, ?q) and guards(t, ?w) and connects(?w, ?q, ?r) and at(t, ?r))
    or (at(a, ?h) and inside(t, ?c) and at(?c, ?h) and not shut(?c))
    or (wields(a, ?s) and long(?s) and at(a, ?q) and connects(?w, ?q, ?r) and not shut(?w) and at(t, ?r))
    or (memberOf(?m, a) and ownedItem(t, ?m))).
  Entity party: group "Party". Entity friend: group "Friend". Entity wolf: group "Wolf". Entity bear: group "Bear".
  Entity kin: group "Kin".
  Entity hall: place "Hall". Entity yard: place "Yard". Entity den: place "Den". Entity door: passage "Door".
  Entity cage: thing "Cage". Entity spear: thing "Spear". Entity charm: thing "Charm". Entity sign: fact "Sign".
  Initially Assert at(party, hall). Initially Assert at(friend, yard). Initially Assert at(wolf, den).
  Initially Assert inside(bear, cage). Initially Assert at(cage, hall).
  Initially Assert shut(cage). Initially Assert connects(door, hall, yard). Initially Assert connects(door, yard, hall).
  Initially Assert shut(door). Initially Assert long(spear). Initially Assert at(spear, hall).
  Initially Assert able(party). Initially Assert able(friend). Initially Assert able(wolf). Initially Assert able(bear).
  Initially Assert peaceable(friend). Initially Assert memberOf(kin, party).
  Action attack(actor: group, opponent: group, site: place) "Attack {opponent}" {
    Requires able(actor) and able(opponent) and distinct(actor, opponent) and at(actor, site)
      and reaches(actor, opponent) and not peaceable(opponent).
  }
  Goal false.
}`), 'reach').module;
const call = ModuleWriter.call, attack = module.actions.find(a => a.id === 'attack')!;
const assert = (name: string, ...args: string[]): Change => ({ kind: 'assert', call: call(name, ...args) });
const retract = (name: string, ...args: string[]): Change => ({ kind: 'retract', call: call(name, ...args) });
const move = (who: string, from: string, to: string) => [retract('at', who, from), assert('at', who, to)];
const labels = ActionSchemas.labels(module);
// Every binding of attack's parameters' types, the actor's given, each tested whole: the full computation.
const afresh = (world: World, actor: string): string[] => {
  const groups = module.entities.filter(e => e.type === 'group').map(e => e.id);
  const places = module.entities.filter(e => e.type === 'place').map(e => e.id);
  return groups.flatMap(opponent => places.map(site => ActionSchemas.instance(attack, { actor, opponent, site },
    labels)))
    .filter(op => Planner.applicable(world, op)).map(op => op.id);
};
const answers = (world: World, actor: string) => [...world.solve(call('reaches', actor, '?t'), {})].map(b => b['?t']!);
const proposed = (world: World, actor: string) =>
  QueryProposals.of(world, module.queries.find(q => q.name === 'reaches')!, [actor, '?t'])?.map(b => b['?t']!);
// Each step: what it changes, and whom the party may then attack.
const steps: [string, Change[], string[]][] = [
  ['no one in reach: the bear caged, the wolf in the den', [], []],
  ['an opponent enters reach', move('wolf', 'den', 'hall'), ['wolf']],
  ['an opponent leaves reach', move('wolf', 'hall', 'den'), []],
  ['a passage opens: the cage', [retract('shut', 'cage')], ['bear']],
  ['peace is made without movement', [assert('peaceable', 'bear')], []],
  ['war again', [retract('peaceable', 'bear'), ...move('wolf', 'den', 'yard')], ['bear']],
  ['a hidden opponent becomes perceived (unseen)', [assert('unseen', 'bear', 'party')], []],
  ['seen again', [retract('unseen', 'bear', 'party')], ['bear']],
  ['hidden until a sign is known', [assert('revealedBy', 'bear', 'sign')], []],
  ['the sign known', [assert('knows', 'party', 'sign')], ['bear']],
  ['the cage shut again', [assert('shut', 'cage')], []],
  ['reach through equipment: a long spear, the door shut', [assert('wields', 'party', 'spear')], []],
  ['the door opens', [retract('shut', 'door')], ['wolf']],
  ['the spear put down', [retract('wields', 'party', 'spear')], []],
  ['a charm carried by one of the company', [assert('ownedItem', 'charm', 'kin')], []],
];

describe('what reaches proposes, compiled, and attack grounded only where an opponent is reached', () => {
  it('proposes every answer of reaches, through what the actor stands at and carries', () => {
    let world = new World(module).apply(module.initial);
    for (const [, changes] of steps) {
      world = world.apply(changes);
      for (const actor of ['party', 'friend', 'wolf']) {
        expect(proposed(world, actor)).toEqual(expect.arrayContaining(answers(world, actor)));
      }
    }
  });
  it('offers, kept from world to world, just what grounding every binding afresh offers, for each actor', () => {
    const operators = new Operators(module);
    let world = new World(module).apply(module.initial);
    for (const [what, changes, opponents] of steps) {
      world = world.apply(changes);
      const offered = (actor: string) => operators.applicable(world, actor).map((o: Operator) => o.id);
      expect({ what, ids: offered('party') }).toEqual({ what, ids: afresh(world, 'party') });
      expect({ what, opponents: afresh(world, 'party').map(id => id.split(',')[1]) }).toEqual({ what, opponents });
      // The actor changes: the friend, at the yard, reaches no one but by the open door, and wolf the party.
      for (const actor of ['friend', 'wolf']) {
        expect({ what, actor, ids: offered(actor) }).toEqual({ what, actor, ids: afresh(world, actor) });
      }
      // The need is unmet only where no act holds (a superset: never where one does).
      expect({ what, met: SchemaAsks.met(world, attack, 'party') }).toEqual({ what, met: opponents.length > 0 });
    }
  });
  it('leaves a query it cannot join from what is given to Candidates', () => {
    const world = new World(module).apply(module.initial), reaches = module.queries.find(q => q.name === 'reaches')!;
    // Asked with nothing given, its first fact would be asked of its whole relation.
    expect(QueryProposals.of(world, reaches, ['?a', '?t'])).toBeUndefined();
    expect(QueryProposals.of(world, reaches, ['party', '?t'])).toBeDefined();
  });
});
