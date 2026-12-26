import { describe, expect, it } from 'bun:test';
import { ModuleParser, World } from 'kyr-lang';
import { Adjudications, type AdjudicationForm, type AdjudicationPolicy } from '../src/adjudication';

const module = ModuleParser.parse(`Module adjudication "Adjudication" {
  Kind group. Kind person. Kind place. Kind capability. Kind difficulty.
  Entity party: group "the company". Entity keeper: person "the keeper". Entity hall: place "the hall".
  Entity deception: capability "deception". Entity dc_fair: difficulty "fair".
  Relation able(group). Relation at(entity, place). Relation mayInfluence(group, person).
  Relation distracted(person, group). Relation suspicious(person, group). Relation dead(person).
  Initially Assert able(party). Initially Assert at(party, hall). Initially Assert at(keeper, hall).
  Initially Assert mayInfluence(party, keeper).
  Goal true.
}`);
class Fixture {
  static call(name: string, ...args: string[]) { return { kind: 'call' as const, name, args }; }
  static authorizes(_world: World, author: string, actor: string): boolean {
    return author === 'dm-owner' && actor === 'party';
  }
  static policy(form: AdjudicationForm): AdjudicationPolicy {
    return { forms: [form], authorizes: this.authorizes, protectedRelations: ['dead', 'identity'] };
  }
  static checked(check: { args: string[] }, binding: Record<string, string>): boolean {
    expect(check.args.map(a => binding[a] ?? a)).toEqual(['party', 'deception', 'dc_fair']); return true;
  }
  static fails(): boolean { return false; }
  static succeeds(): boolean { return true; }
}
const together = { kind: 'and' as const, left: Fixture.call('at', 'actor', '?site'),
  right: Fixture.call('at', 'target', '?site') };
const distract: AdjudicationForm = { id: 'distract', name: 'Distract someone', actorType: 'group',
  targetType: 'person', skills: ['deception'], difficulties: ['dc_fair'],
  physical: { kind: 'and', left: Fixture.call('able', 'actor'), right: together },
  social: Fixture.call('mayInfluence', 'actor', 'target'),
  success: [{ kind: 'write', change: { kind: 'assert',
    call: Fixture.call('distracted', 'target', 'actor') } }],
  failure: [{ kind: 'write', change: { kind: 'assert',
    call: Fixture.call('suspicious', 'target', 'actor') } }], };
const proposal = { form: 'distract', author: 'dm-owner', actor: 'party', target: 'keeper',
  intent: 'Distract the keeper while a companion looks behind the desk',
  reason: 'An extraordinary application of deception', check: { skill: 'deception', difficulty: 'dc_fair' } };

describe('bounded adjudication through the transition lifecycle', () => {
  it('establishes terms before a host check and commits only the installed outcome', () => {
    const before = new World(module).apply(module.initial);
    const prepared = Adjudications.prepare(before, proposal, Fixture.policy(distract));
    expect(before.test(Fixture.call('distracted', 'keeper', 'party'))).toBe(false);
    expect(prepared).toMatchObject({ world: before.key(), proposal, transition: { source: { form: 'Adjudication',
      id: 'distract' } } });
    const passed = Adjudications.resolve(before, prepared, { check: Fixture.checked });
    expect(passed.trace).toMatchObject({ outcome: 'committed', means: 'succeeded',
      phases: ['ground', 'require', 'resolve', 'plan', 'admit', 'commit', 'emit'] });
    expect(passed.world.test(Fixture.call('distracted', 'keeper', 'party'))).toBe(true);
    expect(before.test(Fixture.call('distracted', 'keeper', 'party'))).toBe(false);
  });

  it('refuses forged and altered terms, retains failure and never rerolls a consumed proposal', () => {
    const before = new World(module).apply(module.initial), policy = Fixture.policy(distract);
    const forged = { ...proposal, check: { ...proposal.check, result: true } };
    expect(() => Adjudications.prepare(before, forged, policy)).toThrow('Invalid adjudication fields');
    const changed = Adjudications.prepare(before, proposal, policy);
    changed.invocation.args.actor = 'keeper';
    expect(() => Adjudications.resolve(before, changed, { check: Fixture.succeeds })).toThrow('terms changed');
    const fresh = Adjudications.prepare(before, proposal, policy);
    expect(() => Adjudications.resolve(before, structuredClone(fresh), { check: Fixture.succeeds }))
      .toThrow('Unknown');
    const missed = Adjudications.resolve(before, fresh, { check: Fixture.fails });
    expect(missed.world.test(Fixture.call('suspicious', 'keeper', 'party'))).toBe(true);
    expect(missed.world.test(Fixture.call('distracted', 'keeper', 'party'))).toBe(false);
    expect(() => Adjudications.resolve(before, fresh, { check: Fixture.succeeds })).toThrow('already resolved');
  });
  it('refuses missing authority, social viability, stale terms and protected effects', () => {
    const before = new World(module).apply(module.initial);
    expect(() => Adjudications.prepare(before, { ...proposal, author: 'player-two' }, Fixture.policy(distract)))
      .toThrow('no authority');
    const withoutStanding = before.apply([{ kind: 'retract',
      call: Fixture.call('mayInfluence', 'party', 'keeper') }]);
    expect(() => Adjudications.prepare(withoutStanding, proposal, Fixture.policy(distract)))
      .toThrow('social or political');
    const prepared = Adjudications.prepare(before, proposal, Fixture.policy(distract));
    const changed = before.apply([{ kind: 'assert', call: Fixture.call('suspicious', 'keeper', 'party') }]);
    expect(() => Adjudications.resolve(changed, prepared, { check: Fixture.succeeds })).toThrow('world changed');
    const fatal: AdjudicationForm = { ...distract,
      success: [{ kind: 'write', change: { kind: 'assert', call: Fixture.call('dead', 'target') } }] };
    expect(() => Adjudications.prepare(before, proposal, Fixture.policy(fatal))).toThrow('protected relation dead');
  });
});
