import { describe, expect, it, spyOn } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ActScan } from '../support/act-scan';
import { ActionPresentation } from '../../src/presentation/action-presentation';
import { RuleWords } from '../../src/narrative/rule-words';

// The hard scan's own fragment (doc/architecture/rca/2026-11-30-ambiguous-command.md): what the kept worlds' scans
// (test/no-throw-s0, -s4, -s7, CI's suite and the night's) do to a world, done to a tiny one, and seen to find what
// it is there to find: two offers of one public id, and a throw in performing an act. The counterweight of the sev-0
// is here, needing brawn or crowbar, with the crowbar given as the scan gives every means.
const stair = `
  Place top "the stair-head" is room at 0, 0 indoors.
  Place foot "the stair-foot" is room at 1, 0 indoors.
  Thing gear "the portal stone's counterweight" at top {
    State seized "The counterweight hangs jammed in its slot.".
    State turning "The counterweight runs free in its slot.".
    Change free "Lever the jammed counterweight free" from seized to turning needing brawn or crowbar.
  }
  Passage stair "the stair" is stair between top and foot taking 5 minutes opening when state(gear, turning) "Shut.".
  Initially Assert state(gear, seized).
  Company party "You" of 1 at top.
  Goal false.`;
const party = [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }];
const start = () => Tiny.start(stair, { party, horizon: ['probing', 'belongings'] });
describe('the hard scan', () => {
  it('stands the company everywhere with every means, presents and performs each act, and finds nothing here', async () => {
    const t = await start(), r = await ActScan.scan(t.journey);
    expect(r.means).toContain('crowbar');
    expect(r.places).toBe(2);
    expect(r.performed).toBeGreaterThan(1);
    expect(ActScan.said(r.found)).toEqual([]);
    expect(t.journey.holds('state', 'gear', 'seized')).toBe(true);
  });
  it('finds two offers of one public id', async () => {
    const t = await start(), present = ActionPresentation.present.bind(ActionPresentation);
    const spy = spyOn(ActionPresentation, 'present').mockImplementation((action, schemas) => {
      const c = present(action, schemas);
      return action.id.startsWith('wait') ? { ...c, id: 'wait' } : c;
    });
    try {
      const r = await ActScan.scan(t.journey, ActScan.places(t.journey), false);
      expect(r.found.filter(f => f.kind === 'collided').length).toBeGreaterThan(0);
    } finally { spy.mockRestore(); }
  });
  it('finds a throw in performing an act, and leaves the world as it was', async () => {
    const t = await start();
    const spy = spyOn(RuleWords, 'tell').mockImplementation(() => { throw new TypeError('a telling that throws'); });
    try {
      const r = await ActScan.scan(t.journey);
      expect(r.found.some(f => f.kind === 'thrown' && f.said.includes('a telling that throws'))).toBe(true);
    } finally { spy.mockRestore(); }
    expect(t.journey.holds('state', 'gear', 'seized')).toBe(true);
  });
});
