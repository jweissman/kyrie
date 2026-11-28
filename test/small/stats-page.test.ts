import { describe, expect, it } from 'bun:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { LastReading } from '../../scripts/last-reading';
import { ProjectStats } from '../../scripts/stats/project';
import { Recorded } from '../../scripts/stats/recorded';
import { StatsPage } from '../../scripts/stats/stats';
import type { Row } from '../../scripts/register-tickets';

// `scripts/support stats` (the owner, 29 November: "readonly, just last recorded values … it shouldn't set anything
// off"): an instrument keeps its last reading beside itself, the page reads every instrument's without running one,
// and nothing missing or broken fails it.
describe('the stats page', () => {
  it('keeps an instrument\'s last reading beside it, and reads it back with its day', () => {
    const dir = mkdtempSync(join(tmpdir(), 'last-reading-'));
    try {
      const script = join(dir, 'census.ts');
      expect(LastReading.read(script)).toBeNull();
      LastReading.keep(script, 'a census', { found: 3 });
      const kept = LastReading.read<{ found: number }>(script)!;
      expect([kept.about, kept.reading.found, kept.at.slice(0, 4)]).toEqual(['a census', 3, new Date().toISOString()
        .slice(0, 4)]);
      writeFileSync(LastReading.path(script), '{ not json');
      expect(LastReading.read(script)).toBeNull();
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
  it('reads a missing or broken record as no reading, and a section that throws as not read', () => {
    expect(Recorded.json('no/such/file.json')).toBeNull();
    expect(Recorded.safely('a section', () => { throw new Error('broken'); }, 'fallback')).toBe('fallback');
    const line = StatsPage.line({ label: 'A turn', value: null, unit: 'ms', at: '', source: 'nowhere' }, false);
    expect(line).toContain('—');
  });
  it('says a reading against its target, met or how many times it', () => {
    const over = StatsPage.line({ label: 'A leg', value: 53, unit: 'ms', target: 5, at: '2026-11-27', source: 's' }, false);
    const met = StatsPage.line({ label: 'A leg', value: 4, unit: 'ms', target: 5, at: '2026-11-27', source: 's' }, false);
    expect([over.includes('10.6×'), met.includes('met'), met.includes('██████████')]).toEqual([true, true, true]);
    const today = new Date('2026-11-29');
    expect([StatsPage.stale({ at: '2026-11-20', unit: 'ms' }, today), StatsPage.stale({ at: '2026-11-25', unit: 'ms' },
      today), StatsPage.stale({ at: '2026-11-01', unit: '' }, today)]).toEqual([true, false, false]);
  });
  it('shows every group of the instruments\' readings, read from the checkout', () => {
    const page = StatsPage.render(['--performance'], false).join('\n');
    for (const title of ['The start', 'A turn and its parts', 'The browser', 'Memory', 'Tests and CI', 'The world gate',
      'The architecture\'s counts']) { expect(page).toContain(`\n${title}`); }
    expect(page).toContain('A new life to its first frame');
  });
  it('counts the register by state as a person reads it', () => {
    const row = (id: string, state: Row['state']): Row => ({ id, section: '', what: '', status: '', pri: 'P2', state,
      loose: false, feature: 'f', how: 'row' });
    const g = ProjectStats.byState([row('A-1', 'open'), row('A-2', 'open'), row('A-3', 'closed'), row('A-4', 'deferred')]);
    expect(g.counts.map(c => `${c.label} ${c.value}`)).toEqual(['open 2', 'deferred 1', 'closed 1']);
  });
});
