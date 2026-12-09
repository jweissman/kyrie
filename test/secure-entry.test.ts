import { describe, expect, it } from 'bun:test';
import { EntityIndex } from 'kyr-lang';
import { QuantityExpeditions } from '../scripts/quantity/expeditions';
import { QuantityStaging } from '../scripts/quantity/staging';
import { DangerSense } from '../src/presentation/danger-sense';
import type { PlaySession } from '../src/session/play-session';

// The first dungeon's way in is secure (AGENTS.md's starting world: "gear to find near a secure entry", the serious
// resistance deeper; OR-7113). On every reference seed of the world gate (s0, s4, s7), the life the gate plays down
// once with whoever it takes on at the stair, the way from where the first level is entered to its way down holds no
// band that falls on whoever comes in, and the first band on it is one that pair can meet without the one who plays
// falling one fight in ten, as the company's own reckoning reads it. On s7 the barrow's long passage had held three of
// the mound's dead, who felled Wenna 24 fights in 84, and the gate's careful company never went past it.
// Three lives played a trip each: CI's suite and the night's, never the push lane's ten seconds.
const way = (s: PlaySession): string[] => {
  const c = s.campaign, w = c.world, byId = EntityIndex.of(c.module.entities).byId;
  const parent = (id: string) => byId.get(id)?.space?.parent;
  // By the ways open now: not one a mechanism still bars (the back-stone's portal, till its counterweight is down).
  const ways = w.related('connects').filter(r => !w.test({ kind: 'call', name: 'obstructed', args: [r.args[0]!] }))
    .map(r => [r.args[1]!, r.args[2]!] as const);
  const near = (id: string) => ways.flatMap(([a, b]) => a === id ? [b] : b === id ? [a] : []);
  const arrival = near('region__s1_ud').find(id => byId.get(parent(id) ?? '')?.space?.kind === 'level');
  if (!arrival) { return []; }
  const level = parent(arrival)!, back = new Map<string, string | undefined>([[arrival, undefined]]);
  for (const queue = [arrival]; queue.length;) {
    const here = queue.shift()!;
    if (near(here).some(n => { const p = parent(n); return !!p && p !== level && byId.get(p)?.space?.kind === 'level'; })) {
      const out: string[] = [];
      for (let at: string | undefined = here; at; at = back.get(at)) { out.unshift(at); }
      return out;
    }
    for (const n of near(here).filter(x => parent(x) === level && !back.has(x))) { back.set(n, here); queue.push(n); }
  }
  return [];
};
const bands = (s: PlaySession, room: string): string[] => {
  const w = s.campaign.world, groups = new Set(w.related('memberOf').map(r => r.args[1]!));
  return w.related('at').filter(r => r.args[1] === room && groups.has(r.args[0]!) && r.args[0] !== 'party')
    .map(r => r.args[0]!).filter(g => w.test({ kind: 'call', name: 'able', args: [g] }));
};
// What the company reckons of the first band on the way, as it stands at the stair made ready, before it goes down.
// And the bands on the way that fall on whoever comes in, read there too: as the level is placed, before the trip. A
// savage band of the level goes about it (sites.kyrt's wanders) and may come to the company on the way, and stay
// there after; on s7 the mound's dead (zombie/mound, OR-8129) came along the passage to the company during its trip.
let reckoned: { first?: string; danger?: string; mortal: boolean; rooms: number; savage: string[] } | undefined;
const stage = QuantityStaging.stage.bind(QuantityStaging);
QuantityStaging.stage = async (s, by) => {
  await stage(s, by);
  const rooms = way(s), w = s.campaign.world, first = rooms.flatMap(r => bands(s, r))[0];
  if (!reckoned) {
    const r = first ? DangerSense.reckon(s.campaign, first) : undefined;
    const savage = rooms.flatMap(room => bands(s, room)).filter(g => w.test({ kind: 'call', name: 'temperament',
      args: [g, 'temper_savage'] }));
    reckoned = { ...first ? { first } : {}, ...r ? { danger: r.danger } : {}, mortal: !!r?.mortal,
      rooms: rooms.length, savage };
  }
};
const read = () => reckoned;
describe('the first dungeon\'s way in', () => {
  it.each([['s0'], ['s4'], ['s7']])('is secure on %s, as the company reckons its first band', async seed => {
    reckoned = undefined;
    await QuantityExpeditions.run(1, { grammar: true }, seed);
    const first = read();
    expect(first?.rooms).toBeGreaterThan(0);
    expect(first?.savage).toEqual([]);
    expect(first?.first).toBeDefined();
    expect(first?.mortal).toBe(false);
    expect(first?.danger).not.toMatch(/grave|deadly/);
  }, 300_000);
});
