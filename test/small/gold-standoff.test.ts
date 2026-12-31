import { describe, expect, it } from 'bun:test';
import { AimStandoff } from '../../src/presentation/aim-standoff';
import { AimContinuity } from '../../src/presentation/aim-continuity';
import type { Candidate } from '../../src/presentation/promotion';
import type { Screen } from '../../src/presentation/screen-types';
import type { Promoted } from '../../src/presentation/glance-types';

// The aim's gold while a threat stands the company off (OR-6020; the lead's ruling, 2 December: the gold never lies).
// On s0 a boar warned the company off in the woods of Bearhurst on the road to Skelder Moor; engaged, the page offered
// only "Attack a boar" and "Stand your ground" (Engaged.rows: no step across the country, no journey, no map), and the
// continuance still named the way on past it, a way not among the rows, so nothing was gold. AimStandoff reads the
// candidates as the glance has them: the aim's step that is no answer to the threat gives way to one that meets it
// safely; a fight the company could lose is never gold (PB-16b), and then what bars the way is said.
const screen = { warned: { by: 'a boar', left: 1, id: 'boar' } } as unknown as Screen;
const cand = (choice: string, kind: string, o: Partial<Candidate> = {}): Candidate =>
  ({ choice, label: choice, kind, whys: [], order: 0, marks: [], ...o }) as Candidate;
const gilt = (c: Candidate): Promoted => ({ choice: c.choice, label: c.label, why: 'toward', tier: 1, facets: ['here'],
  aspects: ['undertaking'], whys: ['toward'], marks: [], continues: true });
const on = cand('exit:t67', 'step', { whys: ['toward'], exit: 'exit:t67' });
const attack = cand('boar/0:Attack', 'attack', { marks: [{ kind: 'fight', said: 'a hard fight', danger: 'hard', ask: true }] as never });
const stand = cand('company/0:Wait a while', 'wait');
const of = (cands: Candidate[], acts = [gilt(on)], s: Screen = screen) =>
  AimStandoff.of(s, { acts, cands, acting: cands.filter(c => c === on), grave: AimContinuity.grave });

describe('the gold while a threat stands the company off', () => {
  it('is never on the way on past it, which the page does not offer, and says what bars the way', () => {
    expect(of([on, attack, stand])).toEqual({ said: 'A boar stands in your aim\'s way, and will not let you by.' });
  });
  it('is on an answer that meets it safely, where there is one: done to it, or a way round, never the way back', () => {
    const word = cand('boar/0:Calm', 'act', { subject: 'boar' });
    expect(of([on, attack, word, stand])?.step?.choice).toBe('boar/0:Calm');
    const round = cand('exit:round', 'way', { whys: ['toward'], exit: 'exit:round' });
    expect(of([on, attack, round, stand])).toEqual({ step: round, said: 'A boar warns you off.' });
    const back = cand('exit:back', 'way', { whys: ['retreat'], exit: 'exit:back' });
    expect(of([on, attack, back, stand])?.step).toBeUndefined();
  });
  // Porthalen's warrior alone in the sealed vault, its keeper reckoned deadly and waiting some minutes: the page led to
  // its finds beside the way out, none of them gold, and the keeper fell on her as she took the second (28 December).
  it('is on the way back from one beyond the company, while it lets the company go, and on no way at a risk', () => {
    const back = cand('exit:back', 'way', { whys: ['retreat'], exit: 'exit:back' });
    const beyond = (c: Candidate) => AimStandoff.of(screen, { acts: [gilt(on)], cands: [on, attack, c, stand],
      acting: [on], grave: AimContinuity.grave, beyond: () => true });
    expect(beyond(back))
      .toEqual({ step: back, said: 'A boar warns you off, and is beyond you as you are: go back while you can.' });
    expect(beyond({ ...back, marks: attack.marks })?.step).toBeUndefined();
  });
  // A bell to be searched for in a boar's wallow, a thing the aim asks and the boar would not wait for: it had led the
  // page, though its row said that the fight could be lost, and two thieves of the first level fell there (OR-14120).
  it('is on the way back, never on an act of the aim that means a fight to be lost', () => {
    const back = cand('exit:back', 'way', { whys: ['retreat'], exit: 'exit:back' });
    const search = cand('search', 'act', { whys: ['advance'] });
    const at = (c: Candidate) => AimStandoff.of(screen, { acts: [{ ...gilt(c), continues: undefined }],
      cands: [c, attack, back, stand], acting: [c], grave: AimContinuity.grave, beyond: () => true });
    expect(at({ ...search, marks: attack.marks })?.step?.choice).toBe('exit:back');
    expect(at(search)).toBeUndefined();
  });
  // The same search once it calmed the boar where it came off, and so was done to the boar, "likely": the page led to
  // it again, and what failing it brought was the same fight (OR-14122).
  it('is on no act done to one beyond the company, where failing it is a fight to be lost', () => {
    const back = cand('exit:back', 'way', { whys: ['retreat'], exit: 'exit:back' });
    const calm = cand('boar/0:Search', 'act', { subject: 'boar', whys: ['advance'], marks: attack.marks });
    const at = (beyond: boolean, c = calm) => AimStandoff.of(screen, { acts: [{ ...gilt(c), continues: undefined }],
      cands: [c, attack, back, stand], acting: [c], grave: AimContinuity.grave, beyond: () => beyond });
    expect(at(true)?.step?.choice).toBe('exit:back');
    // One the company may well beat is still theirs to be answered; and so is any, where failing it is no such fight.
    expect([at(false), at(true, { ...calm, marks: [] })]).toEqual([undefined, undefined]);
  });
  // Out of doors every way on is into the next hex, a journey: kite's monk, stopped by two footpads on her road, had
  // the gold on the one back to the bridge (OR-13422; test/gold-rounds-d).
  it('is on no journey, back or round, and says to go back all the same', () => {
    const way = (id: string, why: Candidate['whys'][number]) =>
      cand(`exit:${id}`, 'way', { whys: [why], exit: `exit:${id}`, command: `travel:${id}` });
    const at = (c: Candidate, acts = [gilt(on)]) => AimStandoff.of(screen, { acts, cands: [on, attack, c, stand],
      acting: [], grave: AimContinuity.grave, beyond: () => true });
    expect(at(way('bridge', 'retreat')))
      .toEqual({ said: 'A boar warns you off, and is beyond you as you are: go back while you can.' });
    const round = way('fells', 'toward');
    expect([at(round)?.step, at(round, [gilt(round)])?.step, at(round, [gilt(round)])?.said])
      .toEqual([undefined, undefined, 'A boar warns you off here, but does not bar the way out.']);
  });
  // Nor is it said to let nobody by where a way out of the place is open past it (OR-10867; impatient-presser-v3-4, P94
  // and P95: "will not let you by", and the next press, on a row beside it, walked past them).
  it('never says that a threat lets nobody by beside a way out that it does not hold', () => {
    const out = cand('exit:out', 'way', { whys: ['out'], exit: 'exit:out' });
    expect(of([on, attack, out, stand])).toEqual({ said: 'A boar warns you off here, but does not bar the way out.' });
    expect(of([on, attack, { ...out, barred: true }, stand])?.said).toContain('will not let you by');
  });
  // Between cave hounds and a room of spiders, nothing led but the looks at what lay there, a cleric had been led
  // nowhere, the way out to the church on her page (OR-14093, talirawe's).
  it('is on nothing where all that is left is to walk out, and that walk leads', () => {
    const lamp = cand('lamp#look', 'act', { whys: ['spoils'] }), walk = cand('travel:church', 'travel', { whys: ['out'] });
    const at = (led: Candidate[]) => AimStandoff.of(screen, {
      acts: led.map(c => ({ ...gilt(c), continues: undefined })),
      cands: [on, attack, lamp, stand], acting: [], grave: AimContinuity.grave, out: () => walk });
    expect(at([lamp])).toEqual({ out: walk, said: 'A boar warns you off here, but does not bar the way out.' });
    expect(at([attack])?.out).toBeUndefined();
  });
  it('leaves the gold where the aim\'s step is itself an answer, and where nothing stands the company off', () => {
    const way = cand('exit:on', 'way', { whys: ['toward'], exit: 'exit:on' });
    expect(of([way, attack, stand], [gilt(way)])).toBeUndefined();
    expect(of([on, attack, stand], [gilt(on)], {} as Screen)).toBeUndefined();
  });
  // Met safely it is not said to stand in the aim's way, and the words agree with a band (impatient-presser-v3-3,
  // P143: "The sacred beetles stands in your aim's way", the way on going by them, gold).
  it('says a band as many, and never that what is met safely stands in the aim\'s way', () => {
    const beetles = { warned: { by: 'the sacred beetles', left: 1, id: 'beetles' } } as unknown as Screen;
    expect(of([on, attack, stand], [gilt(on)], beetles)?.said).toBe('The sacred beetles stand in your aim\'s way, and will not let you by.');
    const round = cand('exit:round', 'way', { whys: ['toward'], exit: 'exit:round' });
    expect(of([on, attack, round, stand], [gilt(on)], beetles)?.said).toBe('The sacred beetles warn you off.');
  });
});
