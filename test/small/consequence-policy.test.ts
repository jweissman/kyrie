import { describe, expect, it } from 'bun:test';
import type { ActConsequence } from '../../src/record/act-consequence';
import { ConsequencePolicy } from '../../src/campaign/consequence-policy';
import { ModuleParser } from 'kyr-lang';

// Every change an act commits is told, covered, merged, deferred or silent (the critical path review of 9 December):
// by the act's consequences where the engine tells it, by the kernel's table, or by a witness of its authored telling
// (a module's namespaced fact: the act that wrote it and said its words, or an observation perceived that reads it);
// a module's fact its schema keeps private, or a rule's heard elsewhere, is silent; one of none, like a kernel
// relation of none, is unclassified, which the census fails.
const lamp: ActConsequence = { kind: 'acquired', item: 'lamp', name: 'a lamp', by: 'wenna', owner: 'Wenna',
  handled: 'told' };
describe('every committed change classified (ConsequencePolicy)', () => {
  it('tells a thing the company took, and merges its place gone into it', () => {
    expect(ConsequencePolicy.classify('+ ownedItem(lamp, wenna)', [lamp], 'party')).toBe('told');
    expect(ConsequencePolicy.classify('- at(lamp, cellar)', [lamp], 'party')).toBe('merged');
    expect(ConsequencePolicy.classify('+ ownedItem(lamp, bran)', [], 'party')).toBe('silent');
  });
  it('merges what the fallen wore into what became of them', () => {
    expect(ConsequencePolicy.classify('- wearing(club, footpad)', [], 'party')).toBe('merged');
  });
  it('covers the company come somewhere, defers an occasion, and keeps the clock silent', () => {
    expect(ConsequencePolicy.classify('+ at(party, green)', [], 'party')).toBe('covered');
    expect(ConsequencePolicy.classify('+ engaged_in(party, riddle)', [], 'party')).toBe('deferred');
    expect(ConsequencePolicy.classify('- untilDark(clock) = 78', [], 'party')).toBe('silent');
  });
  // A creature's own state in the delta (CreatureDelta, OR-10214, OR-10221): experience and mana of the company's by
  // its body's consequence (OR-10210), a foe's silent; the rest merged into what tells it already.
  it('tells a member\'s experience by its body\'s consequence, and merges a creature\'s other changes', () => {
    const xp: ActConsequence = { kind: 'experience', who: 'tam', name: 'Tam', amount: 40, left: 90, handled: 'covered',
      witness: 'fight:gain:tam:experience' };
    expect(ConsequencePolicy.classify('+ creatureXp(tam) = 90', [xp], 'party')).toBe('told');
    expect(ConsequencePolicy.classify('+ creatureXp(rat) = 5', [xp], 'party')).toBe('silent');
    expect(['+ creatureHp(tam) = 3', '+ creatureGold(tam) = 4', '+ creatureUses(tam, cast) = 1']
      .map(l => ConsequencePolicy.classify(l, [], 'party'))).toEqual(['merged', 'merged', 'merged']);
  });
  it('covers a module\'s fact only by a witness of its telling, and leaves one of none unclassified', () => {
    const authored = { wrote: new Map([['drove__paid', 'act:drove__pay']]), perceived: new Map([['drove__seen', 'drove__o']]),
      kept: new Set(['drove__asked']), elsewhere: new Map() };
    expect(ConsequencePolicy.witnessed('+ drove__paid(party)', [], 'party', authored))
      .toEqual({ class: 'covered', witness: 'act:drove__pay' });
    expect(ConsequencePolicy.witnessed('+ drove__seen(party)', [], 'party', authored))
      .toEqual({ class: 'covered', witness: 'observation:drove__o' });
    expect(ConsequencePolicy.witnessed('+ drove__asked(party)', [], 'party', authored))
      .toEqual({ class: 'silent', witness: 'private' });
    expect(ConsequencePolicy.witnessed('+ drove__owed(party)', [], 'party', authored)).toBeUndefined();
    const t = ConsequencePolicy.tally(['+ drove__owed(party)', '- untilDark(clock) = 78'], [], 'party', authored);
    expect([t.unclassified, [...t.witnesses]]).toEqual([['+ drove__owed(party)'], [['kernel', 1]]]);
  });
  it('reads an event\'s authored telling: the act\'s changes where it said words, and what its perceptions read', () => {
    const call = (name: string) => ({ kind: 'call' as const, name, args: ['party'] });
    const act = { id: 'drove__pay', success: [{ kind: 'assert' as const, call: call('drove__paid') }], failure: [] };
    const o = { id: 'drove__o', place: 'yard', text: 'The drover nods.',
      when: { kind: 'not' as const, value: call('drove__owed') } };
    const rule = { id: 'drove__thanks', when: call('drove__paid'), say: 'Bran grips your hand.',
      effects: [{ kind: 'assert' as const, call: call('drove__thanked') }] };
    const module = { actions: [act], observations: [o], rules: [rule], relations: [], measures: [] } as never;
    const a = ConsequencePolicy.authored(module, { action: 'drove__pay(party,yard)', result: 'success',
      response: 'Paid.', perceptions: [{ id: 'drove__o@yard' }, { id: 'drove__thanks' }] });
    expect([[...a.wrote], [...a.perceived]]).toEqual([[['drove__paid', 'act:drove__pay'],
      ['drove__thanked', 'rule:drove__thanks']], [['drove__owed', 'drove__o']]]);
    expect([...ConsequencePolicy.authored(module, { action: 'drove__pay', result: 'success' }).wrote]).toEqual([]);
  });
  // The continuity census of 21 December: 21 breaches over three walks, each a thing taken, lit, eaten or bought.
  it('keeps what a member can wield silent as a thing changes hands', () => {
    expect(ConsequencePolicy.classify('+ proficient(region__member_party_1, crowbar)', [], 'party')).toBe('silent');
    expect(ConsequencePolicy.classify('- proficient(region__member_party_1, torch)', [], 'party')).toBe('silent');
  });
  it('leaves a kernel fact of no class unclassified', () => {
    expect(ConsequencePolicy.tally(['+ knows(party, seam)', '+ omen(party)'], [], 'party'))
      .toMatchObject({ classes: new Map([['covered', 1]]), unclassified: ['+ omen(party)'] });
  });
  it('reads a relation or measure its schema keeps private, as Kyr declares it', () => {
    const m = ModuleParser.parse('Module m "M" { Relation asked(group) private. Relation told(group). '
      + 'Measure tries(group) at most 3 private. Goal false. }');
    expect(m.relations.map(r => [r.name, r.private ?? false])).toEqual([['asked', true], ['told', false]]);
    const a = ConsequencePolicy.authored(m, { action: 'none', result: 'success' });
    expect([...a.kept]).toEqual(['asked', 'tries']);
  });
  it('keeps distinct silent receipts for events and topics', () => {
    const m = ModuleParser.parse('Module m "M" { Entity party: group "You". Entity yard: place "Yard". '
      + 'Entity bran: person "Bran". Event gate_shut at yard when true "The gate bangs shut.". '
      + 'Topic bran_ask with bran "Ask Bran the way" when true once { Says "West.". } Goal false. }');
    expect(m.relations.filter(r => r.private)).toEqual([]);
    expect(m.rules![0]!.effects[0]!.call.args).toEqual(['m:rule:gate_shut']);
    expect(ConsequencePolicy.classify('+ receipt(m:rule:gate_shut)', [], 'party')).toBe('silent');
    expect(ConsequencePolicy.classify('+ receipt(m:act:bran_ask)', [], 'party')).toBe('silent');
  });
  it('keeps a rule\'s writes heard at a place and unheard as the world elsewhere, and a witness before a declaration', () => {
    const call = (name: string) => ({ kind: 'call' as const, name, args: ['party'] });
    const shuts = { id: 'tinker__shuts', when: call('tinker__open'), say: 'Eluned folds the board.', place: 'market',
      effects: [{ kind: 'assert' as const, call: call('tinker__closedUp') }] };
    const module = { actions: [], rules: [shuts], relations: [{ name: 'tinker__closedUp', types: ['group'],
      exclusive: false, private: true }], measures: [] } as never;
    const away = ConsequencePolicy.authored(module, { action: 'wait', result: 'success' });
    expect(ConsequencePolicy.witnessed('+ tinker__closedUp(party)', [], 'party', { ...away, kept: new Set() }))
      .toEqual({ class: 'silent', witness: 'elsewhere:tinker__shuts' });
    const heard = ConsequencePolicy.authored(module, { action: 'wait', result: 'success', unsaid: ['tinker__shuts'] });
    expect(ConsequencePolicy.witnessed('+ tinker__closedUp(party)', [], 'party', heard))
      .toEqual({ class: 'covered', witness: 'rule:tinker__shuts' });
  });
  it('witnesses a kernel relation\'s covered change by the line that says it, else by the table alone', () => {
    const lines = new Map([['knows:seam', 'note:seam'], ['fallen:badger', 'fight:death']]);
    const authored = { ...ConsequencePolicy.none, lines };
    expect(ConsequencePolicy.witnessed('+ knows(party, seam)', [], 'party', authored))
      .toEqual({ class: 'covered', witness: 'note:seam' });
    expect(ConsequencePolicy.witnessed('+ fallen(badger)', [], 'party', authored))
      .toEqual({ class: 'covered', witness: 'fight:death' });
    const t = ConsequencePolicy.tally(['+ knows(party, ford)', '- untilDark(clock) = 78'], [], 'party', authored);
    expect([t.tabled, [...t.witnesses]]).toEqual([['knows'], [['kernel', 2]]]);
  });
  it('witnesses a kernel relation\'s covered change by the act that wrote it, where no line says it', () => {
    const authored = { ...ConsequencePolicy.none, wrote: new Map([['willing', 'act:wenna_swear']]) };
    expect(ConsequencePolicy.witnessed('+ willing(wenna, party)', [], 'party', authored))
      .toEqual({ class: 'covered', witness: 'act:wenna_swear' });
  });
  it('witnesses a kernel relation\'s covered change by an observation that reads it, where nothing else says it', () => {
    const authored = { ...ConsequencePolicy.none, perceived: new Map([['dead', 'oubliette__yard_hanged']]) };
    expect(ConsequencePolicy.witnessed('+ dead(miller)', [], 'party', authored))
      .toEqual({ class: 'covered', witness: 'observation:oubliette__yard_hanged' });
  });
});
