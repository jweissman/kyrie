import { afterEach, describe, expect, it } from 'bun:test';
// The campaign's tick first: Kyr's entry, loaded first, meets the language's inner cycle half-made (OR-542).
import { CampaignTick } from '../../src/campaign/campaign-tick';
import { KeyedReads, ModuleCompiler, ModuleParser, ModuleWriter, Stamps, World, type Change } from '../../src/lang/index';
import { Operators } from '../../src/campaign/operators';
import { KeptGroundings } from '../../src/campaign/kept-groundings';
import { ReadsOracle } from '../../src/campaign/reads-oracle';
import { RuleHolds } from '../../src/campaign/rule-holds';
import { RuleWakes } from '../../src/campaign/rule-wakes';
import { Tiny } from '../support/tiny';

// One vocabulary of what a reading depends on (OR-1436, OR-1700; the sixth review's step 4): a write stamps its
// relation and the things at its first and second places (KeyedReads), the world's rules held idle and the schemas an
// actor's groundings keep are filed by the keys they read (ReadDependents), and only those whose keys were written
// since are asked again; the full computation is the oracle (ReadsOracle), held to every result passed over.
const call = ModuleWriter.call;
const assert = (name: string, ...args: string[]): Change => ({ kind: 'assert', call: call(name, ...args) });
const yard = ModuleParser.parse(`Module y "Y" { Kind thing. Kind place.
  Relation at(thing, place) exclusive. Relation company(thing). Relation travelsWith(thing, thing).
  Relation following(thing, thing). Relation remarked(). Relation rung(). Measure bell(thing).
  Query near(a: thing, p: place) means at(a, p).
  Entity party: thing "you". Entity keeper: thing "the keeper". Entity hen: thing "the hen".
  Entity tower: thing "the tower". Entity yard: place "the yard". Entity lane: place "the lane".
  Initially Assert company(party). Initially Assert at(party, lane). Initially Assert at(hen, lane).
  Initially Assert at(keeper, yard).
  Rule remark when company(?c) and at(?c, yard) and (travelsWith(keeper, ?c) or following(keeper, ?c))
    and not remarked() { Assert remarked(). }
  Rule ring when bell(tower) >= 3 and not rung() { Assert rung(). }
  Goal false. }`);
const [remark, ring] = yard.rules!;
const sleeps = (w: World, rule = remark!) => RuleWakes.of(yard).sleeps(RuleWakes.of(yard).asleep(w), rule);

describe('one vocabulary of keyed reads', () => {
  it('reads a part by the thing it asks of, at its first place or its second, else by its name', () => {
    const of = (p: string) => KeyedReads.of(yard, ModuleParser.predicate(p)).map(k => KeyedReads.said(k));
    expect(of('at(party, ?p)')).toEqual(['at(party, ·)']);
    expect(of('at(?c, yard) and not at(hen, ?q)')).toEqual(['at(hen, ·)', 'at(·, yard)']);
    expect(of('at(?a, ?b)')).toEqual(['at']);
    // A query is read by all it asks: here, every fact of at.
    expect(of('near(party, yard)')).toEqual(['at', 'near']);
    expect(of('bell(tower) >= 3')).toEqual(['bell(tower, ·)']);
  });
  it('stamps a write by its relation and both its places, and a fact it displaces by its own', () => {
    const w = new World(yard).apply(yard.initial), key = (n: string, a: string, at: 0 | 1 = 0) => Stamps.key(n, a, at);
    const moved = w.apply([assert('at', 'hen', 'yard')]);
    for (const k of [key('at', 'hen'), key('at', 'yard', 1), key('at', 'lane', 1)]) {
      expect(moved.stamp(k)).not.toBe(w.stamp(k));
    }
    expect(moved.stamp(key('at', 'party'))).toBe(w.stamp(key('at', 'party')));
    // What a grounding read, picked by place: by its first argument, its second, or a fact's own key.
    const picks = new Map([['at', new Set(['0\u0000party', '1\u0000yard', `2\u0000${World.key(call('at', 'hen', 'lane'))}`])]]);
    expect(KeyedReads.read({ reads: ['at', 'company'], picks })?.map(k => KeyedReads.said(k)).sort())
      .toEqual(['at(hen, ·)', 'at(party, ·)', 'at(·, yard)', 'company']);
  });
  it('holds a rule idle on what the part that fails it reads: an or of facts none of which there is', () => {
    let w = new World(yard).apply(yard.initial);
    expect(CampaignTick.instances(remark!, w)).toEqual([]);
    expect(RuleWakes.of(yard).why(remark!, w)?.keys.map(k => KeyedReads.said(k)))
      .toEqual(['following(keeper, ·)', 'travelsWith(keeper, ·)']);
    // Anyone walking into the yard, the company itself, wakes nothing: the keeper is with no one.
    w = w.apply([assert('at', 'hen', 'yard'), assert('at', 'party', 'yard')]);
    expect(sleeps(w)).toBe(true);
    w = w.apply([assert('travelsWith', 'keeper', 'party')]);
    expect(sleeps(w)).toBe(false);
    expect(CampaignTick.instances(remark!, w).length).toBe(1);
  });
  it('asks a rule woken by the part it is held on that part again first, and solves nothing more while it fails', () => {
    const asked = { still: 0, stays: 0 }, holds = RuleHolds as unknown as Record<'still' | 'stays', (...a: unknown[]) => unknown>;
    const still = holds.still, stays = holds.stays;
    holds.still = (...a: unknown[]) => { asked.still++; return still.apply(RuleHolds, a); };
    holds.stays = (...a: unknown[]) => { asked.stays++; return stays.apply(RuleHolds, a); };
    try {
      let w = new World(yard).apply(yard.initial);
      expect(CampaignTick.instances(ring!, w)).toEqual([]);
      for (const n of [1, 2]) {
        w = w.apply([{ kind: 'set', call: call('bell', 'tower'), value: ModuleWriter.number(n) }]);
        expect(sleeps(w, ring)).toBe(false);
        expect(CampaignTick.instances(ring!, w)).toEqual([]);
      }
      expect(asked).toEqual({ still: 2, stays: 1 });
      w = w.apply([{ kind: 'set', call: call('bell', 'tower'), value: ModuleWriter.number(3) }]);
      expect(CampaignTick.instances(ring!, w).length).toBe(1);
    } finally { holds.still = still; holds.stays = stays; }
  });
});

// A schema's grounding kept in the world played in and in one the company only supposes (a purse made fuller): the
// supposed world's does not put out the world's own (OR-1700), and a schema shut by who is not there keeps what it
// was grounded to where they were.
const fair = new ModuleCompiler().instantiate(ModuleParser.parse(`Module f "F" { Kind group. Kind place. Kind thing.
  Relation at(entity, place) exclusive. Relation owns(group, thing). Relation coin(thing).
  Entity party: group "Party". Entity tolly: group "Tolly". Entity gate: place "Gate". Entity penny: thing "Penny".
  Initially Assert at(party, gate). Initially Assert at(tolly, gate). Initially Assert coin(penny).
  Action pay(actor: group, money: thing, site: place) "Pay the toll" {
    Requires at(actor, site) and at(tolly, site) and owns(actor, money) and coin(money).
  }
  Goal false. }`), 'f').module;
describe('the kept groundings on the same vocabulary', () => {
  it('keep the world\'s own grounding beside a supposed world\'s', () => {
    const operators = new Operators(fair), grounded: string[] = [];
    type Take = (...a: Parameters<KeptGroundings['of']>) => unknown;
    const kept = KeptGroundings.prototype as unknown as { take: Take }, take = kept.take;
    kept.take = function (this: KeptGroundings, ...a: Parameters<KeptGroundings['of']>) {
      return take.call(this, a[0], a[1], a[2], () => { grounded.push(a[1].id); return a[3](); });
    };
    try {
      const world = new World(fair).apply(fair.initial), only = new Set(['pay']);
      expect(operators.applicable(world, 'party').map(o => o.id)).toEqual([]);
      const rich = world.apply([assert('owns', 'party', 'penny')]);
      expect(operators.applicable(rich, 'party', only).map(o => o.id)).toEqual(['pay(party,penny,gate)']);
      grounded.length = 0;
      expect(operators.applicable(world, 'party', only).map(o => o.id)).toEqual([]);
      expect(operators.applicable(world, 'party').map(o => o.id)).toEqual([]);
      expect(grounded).toEqual([]);
    } finally { kept.take = take; }
  });
});

// The oracle on a tiny world on the kernel alone (OR-407): every rule passed over unsolved and every grounding given
// as kept, over a walk to and fro, held to the full computation; and a planted difference is thrown, saying what the
// result was held on.
const lane = `
  Place lane "the lane" is room at 0, 0 outdoors.
  Place green "the green" is room at 1, 0 outdoors.
  Passage stile "the stile" is path between lane and green.
  Company party "You" of 1 at lane.
  Relation greeted(group).
  Rule greet when at(party, green) and not greeted(party) says "A goose hisses at you." { Assert greeted(party). }
  Goal false.`;
describe('the full computation as the oracle', () => {
  afterEach(() => { ReadsOracle.off(); });
  it('holds every rule and grounding passed over to working it out afresh, on a walk to and fro', async () => {
    const t = await ReadsOracle.during(async () => {
      const t = await Tiny.start(lane, { horizon: [] });
      for (let n = 0; n < 3; n++) { await t.play('To the green'); await t.play('To the lane'); }
      return t;
    });
    expect(t.where()).toBe('t__lane');
    expect(t.journey.holds('greeted', 'party')).toBe(true);
    expect(ReadsOracle.checked.rules).toBeGreaterThan(20);
    expect(ReadsOracle.checked.groundings).toBeGreaterThan(50);
  });
  it('throws a difference, saying what the result passed over was held on', () => {
    ReadsOracle.on();
    let w = new World(yard).apply(yard.initial);
    CampaignTick.instances(remark!, w);
    w = w.apply([assert('at', 'party', 'yard'), assert('travelsWith', 'keeper', 'party')]);
    expect(() => CampaignTick.oracle!(remark!, w, 'asleep'))
      .toThrow(new RegExp('remark passed over \\(asleep\\), held on following\\(keeper, ·\\) travelsWith\\(keeper, ·\\), '
        + 'written since travelsWith\\(keeper, ·\\)'));
  });
});
