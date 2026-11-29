import { describe, expect, it } from 'bun:test';
import { RegisterKinds } from '../../scripts/register-kinds';
import { RegisterTickets } from '../../scripts/register-tickets';

// What each live row is, auditable (the owner, 20 November: release-blocking defects, outstanding requirements and
// future directions apart; every reclassification shown with what it was and why; a kind never moves a priority, and
// a blocked defect is still a defect). The file names only rows there are; a row's priority is still the one it had
// when reclassified; what blocks a row is a row still to be done.
// The rows are the two registers' and the record's (RegisterTickets.every: the buglist, the feature files' scenarios
// with ids, the record).
const kinds = RegisterKinds.read(), rows = RegisterTickets.every();
const pri = new Map(rows.map(r => [r.id, r.pri]));
const live = new Set(rows.filter(r => RegisterTickets.live.includes(r.state)).map(r => r.id));
describe('the register by kind', () => {
  it('names only rows there are, each with what it was and why, its priority unmoved', () => {
    const named = Object.entries(kinds.rows);
    expect(named.filter(([id, n]) => !pri.has(id) || !n.why.trim() || !n.was || n.was === n.kind)
      .map(([id]) => id)).toEqual([]);
    expect(named.filter(([id, n]) => pri.get(id) !== n.pri).map(([id, n]) => `${id}: ${n.pri} → ${pri.get(id)}`))
      .toEqual([]);
  });
  // A kind beside the rows, not among them, is read by nothing: twenty such had sent ten requirements and directions
  // to the buglist as defects (the lizardfolk builder's finding, 29 November).
  it('holds every kind among its rows, none beside them', () => {
    expect(Object.keys(kinds).filter(k => !['about', 'rows', 'blockedBy'].includes(k))).toEqual([]);
  });
  it('is blocked only by a row still to be done, and a blocked defect is still a defect', () => {
    expect(Object.entries(kinds.blockedBy).filter(([id, by]) => !pri.has(id) || !live.has(by))).toEqual([]);
    const blocked = RegisterKinds.live().filter(r => r.blockedBy && !(r.id in kinds.rows));
    expect(blocked.filter(r => r.kind !== 'defect')).toEqual([]);
  });
});
