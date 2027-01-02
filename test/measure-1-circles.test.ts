import { expect, test } from 'bun:test';
import '../src/boot/preload';
import { HallRuns } from '../scripts/survival/hall-runs';
import { HallSignature } from '../src/survival/hall-signature';
test('5 14 10 circles', () => {
  const s = HallSignature as unknown as { missiles: { first: number; most: number }; first: number; more: number };
  s.missiles = { first: 5, most: 24 }; s.first = 14; s.more = 10;
  HallRuns.in('hall-of-the-tree');
  const all = Array.from({ length: 21 }, (_, i) => HallRuns.played(`run-${i}`, 'circles', undefined, 330));
  const by = all.map(r => r.level).sort((x, y) => x - y), secs = all.map(r => Math.round(r.seconds)).sort((x, y) => x - y);
  console.log('MEASURE', '5 14 10', 'circles', 'under16', by.filter(l => l < 16).length, 'levels', by.join(','), 'secs', secs.join(','));
  expect(all.length).toBeGreaterThan(0);
}, 3000000);
