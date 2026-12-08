import { describe, expect, it } from 'bun:test';
import { MissionGates } from '../../scripts/health/gates';

// The gates the health page reports (the owner, 6 December: readiness for a named gate, how each track stands), each
// criterion read where its number is already kept (doc/architecture/mission-22/beta/gates.json, BRIEF.md §11).
describe('the mission\'s gates', () => {
  const gates = MissionGates.all('2026-12-06');
  it('names the mission\'s seven exit conditions, the language track\'s gates 0 to 6, the platform and the content', () => {
    expect(gates.map(g => g.id)).toEqual(['exit-1', 'exit-2', 'exit-3', 'exit-4', 'exit-5', 'exit-6', 'exit-7',
      'language-0', 'language-1', 'language-2', 'language-3', 'language-4', 'language-5', 'language-6', 'platform',
      'content']);
  });
  it('gives each gate criteria with a reading and a target, and readiness the share of those with a target met', () => {
    for (const g of gates) {
      expect(g.criteria.length).toBeGreaterThan(0);
      expect(g.criteria.every(c => c.reading.length > 0 && c.target.length > 0)).toBe(true);
      const aimed = g.criteria.filter(c => c.met !== null);
      expect(g.readiness).toBe(aimed.length ? Math.round(100 * aimed.filter(c => c.met).length / aimed.length) : null);
      expect(g.criteria.filter(c => c.met).every(c => c.blockers.length === 0)).toBe(true);
    }
  });
  it('asks of the play gate that each return name a causally linked change in the next departure (OR-2053)', () => {
    const played = gates.find(g => g.id === 'exit-4')!;
    expect(played.criteria.some(c => /next departure/.test(c.name) && c.target === 'OR-2053 closed')).toBe(true);
  });
  it('files a row for every criterion of the language track, each gate reconciled with the code (OR-7951)', () => {
    const language = gates.filter(g => g.track === 'language');
    expect(language.flatMap(g => g.criteria).filter(c => c.reading === 'no row filed')).toEqual([]);
    expect(language.filter(g => g.met).map(g => g.id)).toEqual(expect.arrayContaining(['language-0', 'language-1',
      'language-3']));
  });
  it('says a gate without a row filed as unmet, never met by default', () => {
    const none = MissionGates.rows('phase views', []);
    expect(none).toEqual({ name: 'phase views', reading: 'no row filed', target: 'a row filed and closed', met: false,
      blockers: [] });
  });
  it('sets no target on the content, reading the handbooks, Orsino and the fidelity census as kept', () => {
    const content = gates.find(g => g.id === 'content')!;
    expect(content.readiness).toBeNull();
    expect(content.criteria.map(c => c.name)).toContain('Orsino\'s entries executable or better');
    expect(content.criteria.some(c => /SRD in resolution/.test(c.name))).toBe(true);
  });
});
