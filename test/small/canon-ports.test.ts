import { describe, expect, it } from 'bun:test';
import { CanonPorts } from '../../scripts/canon-ports';
import { Ratchets } from '../../scripts/ratchet-ledger';

// The generic layers reach for the Westernesse canon where they should be given a domain (platform separation's stage
// 3, doc/architecture/mission-22/beta/canon-ports.md (archived: docs-prune-2026-12-28)): each port's reads may only
// fall, a fall written back
// (`bun scripts/canon-ports.ts --write`) so that the count holds the gain, and no read of a member left unclassified.
describe('the generic layers\' reads of Canon, by port', () => {
  const kept = Ratchets.group('canon-ports');
  const now = CanonPorts.count();
  it('gain none', () => {
    expect(Object.entries(now).filter(([k, n]) => n > (kept[k] ?? 0)).map(([k, n]) => `${k}: ${n} (was ${kept[k] ?? 0})`))
      .toEqual([]);
  });
  it('keep no count above what is read, where reads fell', () => {
    expect(Object.entries(kept).filter(([k, n]) => (now[k as keyof typeof now] ?? 0) < n).map(([k]) => k)).toEqual([]);
  });
  it('class every member read', () => {
    expect(CanonPorts.reads().filter(r => r.port === 'unclassified').map(r => `${r.file}: Canon.${r.member}`)).toEqual([]);
  });
});
