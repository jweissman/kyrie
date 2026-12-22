import { describe, expect, it } from 'bun:test';
// The campaign's tick first: Kyr's entry, loaded first, meets the language's inner cycle half-made (OR-542).
import { CampaignTick } from '../../src/campaign/campaign-tick';
import { KeyedReads, ModuleParser, ModuleWriter, World, type Change, type WorldRule } from 'kyr-lang';
import { RuleWakes } from '../../src/campaign/rule-wakes';

// A rule solved and found idle is held on what its solve read (OR-2070: KeyedReads.read, the keyed reads a kept
// grounding is filed by), not on every relation its condition names whole: the company's first coming somewhere, and
// a band met where the company stands through a query (faced()'s at(?g, ?p)), are asked again when the company or
// someone where it stands moves, never when anyone anywhere else walks. Held to the full computation: at every step of
// a seeded walk, a rule left asleep is one that solving afresh finds idle.
const call = ModuleWriter.call;
const m = ModuleParser.parse(`Module r "R" { Kind group. Kind place.
  Relation at(group, place) exclusive. Relation company(group). Relation been(group, place). Relation met(group).
  Relation distinct(entity, entity).
  Entity party: group "the company". Entity hob: group "the hobs". Entity rat: group "the rats".
  Entity green: place "the green". Entity mill: place "the mill". Entity ford: place "the ford".
  Query faced() means company(?c) and at(?c, ?p) and at(?g, ?p) and distinct(?g, ?c).
  Initially Assert company(party). Initially Assert at(party, green). Initially Assert been(party, green).
  Initially Assert at(hob, mill). Initially Assert at(rat, ford).
  Rule been_there when company(?c) and at(?c, ?p) and not been(?c, ?p) { Assert been(?c, ?p). }
  Rule meets when faced() and company(?c) and at(?c, ?p) and at(?g, ?p) and distinct(?g, ?c) and not met(?g)
    { Assert met(?g). }
  Goal false. }`);
const move = (w: World, g: string, to: string): World =>
  w.apply([{ kind: 'retract', call: call('at', g, w.one('at', g)!) }, { kind: 'assert', call: call('at', g, to) }]);
const asleep = (w: World, rule: WorldRule) => {
  const wakes = RuleWakes.of(m);
  return wakes.sleeps(wakes.asleep(w), rule);
};

describe('a rule found idle by its solve', () => {
  it('is held on what the solve read, by what its variables were bound to', () => {
    const w = new World(m).apply(m.initial);
    for (const rule of m.rules!) { expect(CampaignTick.instances(rule, w)).toEqual([]); }
    const keys = RuleWakes.of(m).why(m.rules![0]!, w)!.keys.map(k => KeyedReads.said(k));
    expect(keys).toContain('at(party, ·)');
    expect(keys).not.toContain('at');
  });
  it('sleeps while others walk elsewhere, and wakes when the company or someone where it stands moves', () => {
    let w: World = new World(m).apply(m.initial);
    for (const rule of m.rules!) { CampaignTick.instances(rule, w); }
    const seen: string[] = [];
    const steps: [string, string][] = [['rat', 'mill'], ['hob', 'ford'], ['rat', 'ford'], ['hob', 'green'],
      ['party', 'mill'], ['rat', 'mill'], ['hob', 'ford'], ['party', 'ford']];
    for (const [g, to] of steps) {
      w = move(w, g, to);
      for (const rule of m.rules!) {
        const holds = CampaignTick.solved(rule, w).length > 0;
        // The full computation: a rule left asleep is idle afresh.
        if (asleep(w, rule)) {
          expect({ g, to, rule: rule.id, holds }).toEqual({ g, to, rule: rule.id, holds: false }); continue;
        }
        seen.push(`${g}>${to}:${rule.id}`);
        const found = CampaignTick.instances(rule, w);
        if (found.length) { w = w.apply(found.flatMap(([c]) => c as Change[])); RuleWakes.of(m).asleep(w); }
      }
    }
    // Neither asked while the rats and the hobs walk between the mill and the ford, the company on the green; each
    // asked as someone comes to where the company is, or the company moves.
    expect(seen.slice(0, 1)).toEqual(['hob>green:meets']);
    expect(seen).toEqual(expect.arrayContaining(['party>mill:been_there', 'party>ford:been_there']));
  });
});
