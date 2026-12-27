import { describe, expect, it } from 'bun:test';
import { ModuleParser } from 'kyr-lang';

// The adventure spec dialect (AdventureSpecs;
// doc/design/direction-2026-12-01-authoring.md (archived: docs-prune-2026-12-28), "Specs that belong to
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
  // Both authors of the Straw King wrote a fact of their own to stand in for the die a world draws (OR-12778).
  it('reads a figure made so, as a drawn die, apart from a fact made so', () => {
    const own = ModuleParser.parse('Module y "y" { Spec s "a year" seed b { Given measure rider() = 2. Given met(tam). } }');
    expect(own.specs![0]!.steps).toEqual([{ kind: 'given', name: 'rider', args: [], value: 2 },
      { kind: 'given', name: 'met', args: ['tam'] }]);
  });
  it('installs nothing into the module', () => {
    expect([m.entities.length, m.actions.length, m.rules?.length ?? 0]).toEqual([0, 0, 0]);
  });
});

// What Quittance's port could not say (OR-5760, OR-5761): an opening its specs begin from, a count of choices, the
// warning a grave act asked, words told since a mark, and a bound on a measure's change.
describe('an adventure\'s opening and its later claims, read', () => {
  const m = ModuleParser.parse(`Module x_specs "x" {
    Opening honest with bard, warrior, cleric { Play "^To the Hall", out. Roll pass. }
    Spec counted "Two ways to hold it" seed b from honest {
      Mark page. Mark minutes. Play "Wait". Expect 2 choices "Hold". Expect asked "lent and not given".
      Expect told since "hum like a hive". Expect not told since "rising". Expect measure minutes >= 180 more.
      Expect count(at(bg_girl, ?place)) == 0.
    }
  }`);
  const spec = m.specs![0]!;
  it('keeps the opening beside the specs, with its company and its plays', () => {
    expect(m.openings).toEqual([{ id: 'honest', party: [{ raceId: 'human', classId: 'bard' }, { raceId: 'human', classId: 'warrior' },
      { raceId: 'human', classId: 'cleric' }], steps: [{ kind: 'play', moves: [{ step: '^To the Hall' }, { walk: 'out' }] },
      { kind: 'roll', die: 'pass' }] }]);
    expect(spec.from).toEqual(['honest']);
  });
  it('reads a company of its own before the opening it is begun from', () => {
    const own = ModuleParser.parse('Module y "y" { Spec s "a thief begun honestly" seed b with bard, thief from honest { Expect x(party). } }');
    expect([own.specs![0]!.party, own.specs![0]!.from]).toEqual([[{ raceId: 'human', classId: 'bard' }, { raceId: 'human', classId: 'thief' }],
      ['honest']]);
  });
  it('reads a member\'s background', () => {
    const own = ModuleParser.parse('Module y "y" { Spec s "a labourer" seed b with dwarf warrior (laborer) at level 2 { Expect x(party). } }');
    expect(own.specs![0]!.party).toEqual([{ raceId: 'dwarf', classId: 'warrior', level: 2, backgroundId: 'laborer' }]);
  });
  it('reads a count, a warning, words since a mark and a bound', () => {
    expect(spec.steps.slice(0, 2)).toEqual([{ kind: 'page' }, { kind: 'mark', name: 'minutes', args: [] }]);
    expect(spec.steps.slice(3).map(s => s.kind === 'expect' ? s.claim : s)).toEqual([
      { kind: 'choices', label: 'Hold', count: 2 }, { kind: 'asked', words: 'lent and not given' },
      { kind: 'told', words: 'hum like a hive', told: true, since: true },
      { kind: 'told', words: 'rising', told: false, since: true },
      { kind: 'measure', name: 'minutes', args: [], value: 180, change: 'more', bound: '>=' },
      expect.objectContaining({ kind: 'holds', written: 'count(at(bg_girl, ?place)) == 0' })]);
  });
});

// What the old specs set by hand before they played (OR-7495: Placed.at, j.assert, j.give): a fact given, someone put
// somewhere, a thing handed over, so that a spec of a room's contents moves into its adventure.
describe('an adventure\'s spec, given its ground', () => {
  const m = ModuleParser.parse(`Module x_specs "x" {
    Spec ground "set down by hand" seed s { Given befell(ash). Put party at yard. Give crown to party. Expect at(party, yard). }
  }`);
  it('reads Given, Put and Give into their own statements', () => {
    expect(m.specs![0]!.steps.slice(0, 3)).toEqual([{ kind: 'given', name: 'befell', args: ['ash'] },
      { kind: 'put', who: 'party', place: 'yard' }, { kind: 'give', item: 'crown', to: 'party' }]);
  });
});
