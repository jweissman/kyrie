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
let reckoned: { first?: string; danger?: string; mortal: boolean } | undefined;
const stage = QuantityStaging.stage.bind(QuantityStaging);
QuantityStaging.stage = async (s, by) => {
  await stage(s, by);
  const first = way(s).flatMap(r => bands(s, r))[0];
  if (!reckoned) {
    const r = first ? DangerSense.reckon(s.campaign, first) : undefined;
    reckoned = { ...first ? { first } : {}, ...r ? { danger: r.danger } : {}, mortal: !!r?.mortal };
  }
};
const read = () => reckoned;
describe('the first dungeon\'s way in', () => {
  it.each([['s0'], ['s4'], ['s7']])('is secure on %s, as the company reckons its first band', async seed => {
    reckoned = undefined;
    await QuantityExpeditions.run(1, { grammar: true }, seed);
    const s = QuantityExpeditions.session!, w = s.campaign.world, rooms = way(s);
    expect(rooms.length).toBeGreaterThan(0);
    expect(rooms.flatMap(r => bands(s, r)).filter(g => w.test({ kind: 'call', name: 'temperament',
      args: [g, 'temper_savage'] }))).toEqual([]);
    const first = read();
    expect(first?.first).toBeDefined();
    expect(first?.mortal).toBe(false);
    expect(first?.danger).not.toMatch(/grave|deadly/);
  }, 300_000);
  // Kept secure after the company has been down (the lead, 8 December): each savage and territorial band of a level
  // went about it (DeepSites' wanders rule: on a watch's die it comes to wherever the company is on its level), so on
  // s7 the barrow's dead, kept in the recess, came into the passage after its fight and stood on the way in. Now the
  // savage of the first level keep their own rooms; the territorial still go about it, and the savage below. Read from
  // the module's own rules, on the life the last case played.
  it('writes no wandering for a savage band of the first level, and still writes it for those below and the rest', () => {
    const w = QuantityExpeditions.session!.campaign.world, rules = new Set((w.module.rules ?? []).map(r => r.id));
    const level = (room: string) => w.related('region__deepLevelOf').find(r => r.args[0] === room)?.args[1];
    const savage = w.related('temperament').filter(r => r.args[1] === 'temper_savage').map(r => r.args[0]!)
      .filter(g => g.startsWith('region__s1_ud_'));
    const first = (g: string) => level(w.one('at', g) ?? '') === 'region__s1_ud_barrow';
    expect(savage).toContain('region__s1_ud_barrow_recess2_dwellers');
    expect(savage.filter(first).filter(g => rules.has(`${g}_wanders`))).toEqual([]);
    expect(savage.filter(g => !first(g)).some(g => rules.has(`${g}_wanders`))).toBe(true);
    expect(w.related('temperament').some(r => r.args[1] === 'temper_territorial' && rules.has(`${r.args[0]}_wanders`)))
      .toBe(true);
  });
});
