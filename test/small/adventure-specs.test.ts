import { describe, expect, it } from 'bun:test';
import { ModuleParser } from 'kyr-lang';

// The adventure spec dialect (AdventureSpecs; doc/design/direction-2026-12-01-authoring.md, "Specs that belong to
// their adventure"), read: each statement into what the runner plays, and nothing installed into a world.
describe('an adventure\'s spec, read', () => {
  const m = ModuleParser.parse(`Module x_specs "x" {
    Spec unvouched "Ysmay will not carry the unvouched" seed journey in "chapter.campaign.json" with warrior, elf ranger
      at level 4 from arrive, hire {
      Play "To the deck", board. Roll fail. Coin 60. Fight "Draw steel". Mark quantity(party, gold).
      Expect no choice "Sail on". Expect choice "Lie flat". Expect not berthed(party). Expect told once "Ask him".
      Expect not told "rising". Expect measure thin1 = 1. Expect measure quantity(party, gold) = 15 less.
      Expect count(reached(?ending)) == 0.
    }
  }`);
  const spec = m.specs![0]!;
  it('keeps its head: seed, campaign, company and walks', () => {
    expect([spec.id, spec.seed, spec.campaign, spec.from]).toEqual(['unvouched', 'journey', 'chapter.campaign.json', ['arrive', 'hire']]);
    expect(spec.party).toEqual([{ raceId: 'human', classId: 'warrior', level: 4 }, { raceId: 'elf', classId: 'ranger', level: 4 }]);
  });
  it('reads each statement into its own kind, a measure as a measure', () => {
    expect(spec.steps.map(s => s.kind === 'expect' ? s.claim.kind : s.kind)).toEqual(['play', 'roll', 'coin', 'fight', 'mark',
      'choice', 'choice', 'holds', 'told', 'told', 'measure', 'measure', 'holds']);
    expect(spec.steps[10]).toEqual({ kind: 'expect', claim: { kind: 'measure', name: 'thin1', args: [], value: 1 } });
    expect(spec.steps[11]).toEqual({ kind: 'expect', claim: { kind: 'measure', name: 'quantity', args: ['party', 'gold'],
      value: 15, change: 'less' } });
    expect(spec.steps[4]).toEqual({ kind: 'mark', name: 'quantity', args: ['party', 'gold'] });
  });
  it('installs nothing into the module', () => {
    expect([m.entities.length, m.actions.length, m.rules?.length ?? 0]).toEqual([0, 0, 0]);
  });
});
