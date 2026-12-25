import { describe, expect, it } from 'bun:test';
import { AimHurt } from '../../src/presentation/aim-hurt';
import { CompanyRecall } from '../../src/presentation/company-recall';
import type { Candidate } from '../../src/presentation/promotion';
import type { Screen } from '../../src/presentation/screen-types';
import { Stranded } from '../../src/presentation/stranded';
import { Tiny } from '../support/tiny';

// Acts no company is led to with a danger at hand (OR-11176; the lives of 25 December): to lie down again by the mud
// elementals that had broken the first rest; to call up the dead at the stair's foot, the burned men coming on
// already; over a snare that would fell whoever went first.
const cand = (choice: string, more: Partial<Candidate>): Candidate =>
  ({ choice, label: choice, command: choice, kind: 'act', whys: [], order: 0, marks: [], ...more });
const band = { id: 'band', name: 'the burned men', reckoning: 'lose' } as unknown as Screen['people'][number];
describe('with a danger at hand', () => {
  it('a hurt company is not led to rest, as it is with none', () => {
    const party = [{ id: 'ilse', name: 'Ilse', hp: 2, maxHp: 9 }] as unknown as Screen['party'];
    const rest = cand('rest(party)', { kind: 'rest', does: 'rest' });
    const on = (people: Screen['people']) => AimHurt.rested('party', { party, exits: [], path: [], people },
      { acts: [], cands: [rest], world: { braces: true }, chosen: true }, () => undefined)?.acts[0]?.choice;
    expect([on([]), on([band])]).toEqual(['rest(party)', undefined]);
  });
  it('no other band is led to be drawn out, nor fills the four, and one is with none at hand', async () => {
    const t = await Tiny.start('  Place cave "the cave" is room at 0, 0 underground.\n  Company party "You" of 1 at cave.\n  Goal false.', { horizon: [] });
    const held = (people: Screen['people']) => Stranded.hold(t.campaign, { ...t.screen, people },
      [cand('draw_out(dead)', { does: 'draw_out' }), cand('take(cup)', { does: 'take' })]).map(c => [c.held, c.passed]);
    expect(held([band])).toEqual([[true, true], [undefined, undefined]]);
    expect(held([])).toEqual([[undefined, undefined], [undefined, undefined]]);
  });
  it('a snare that would fell any of the company is not led over, unless its aim is there', async () => {
    const t = await Tiny.start('  Place cave "the cave" is room at 0, 0 underground.\n  Place hall "the hall" is room at 1, 0 underground.\n'
      + '  Passage arch "the arch" is path between cave and hall.\n  Company party "You" of 1 at cave.\n  Goal false.', { horizon: [] });
    const [way] = t.screen.exits, most = Math.max(...t.screen.party.map(m => m.hp));
    const held = (harm: number, whys: Candidate['whys']) => Stranded.hold(t.campaign,
      { ...t.screen, exits: [{ ...way!, harm }] }, [cand('go(arch,hall)', { exit: way!.id, risk: true, whys })])[0]!.held;
    expect([held(most, ['unvisited']), held(most - 1, ['unvisited']), held(most, ['named'])]).toEqual([true, undefined, undefined]);
  });
});
// Its words name who is slipped past before the way; the engine, the way before them: once done, it is done.
it('a way slipped along past whoever holds it is the act the page offered', () => {
  const done = 'slip_past(party,stair,foot,wolf)';
  expect(['slip_past(wolf,stair,foot)', 'slip_past(rat,stair,foot)'].map(o => CompanyRecall.same(o, done))).toEqual([true, false]);
});
