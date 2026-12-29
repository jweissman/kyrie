import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Quantity, type Baseline } from '../../scripts/quantity/quantity';
import { QuantityMeasures, type Readings } from '../../scripts/quantity/measures';
import { Reckon } from '../../scripts/quantity/reckon';
import { QuantityWalks, type AimRead, type Walked } from '../../scripts/quantity/walks';
import { QuantityCountry, type Read } from '../../scripts/quantity/country';
import { QuantityLeads, type Led } from '../../scripts/quantity/leads';
import { QuantityLadder, type Ladder } from '../../scripts/quantity/ladder';
import type { Campaign } from '../../src/campaign/campaign';
import type { Predicate } from 'kyr-lang';

// The quantity gate's wiring (scripts/quantity, doc/architecture/quantity.md), on one fixed reading: each measure
// worked out from it as said, a band held on every seed's value, a ratchet only the right way, and the baseline
// holding every band and ratchet the gate names. The worlds and walks themselves are the gate's to read, not this.
const walk = (name: string, seed: string, o: Partial<Walked> = {}): Walked => ({ name, seed, minutes: 120, fights: 1,
  turns: [{ tones: { gold: 1, blue: 2 }, none: false, unwitnessed: [], fight: false },
    { tones: {}, none: true, unwitnessed: [], fight: false }, { tones: {}, none: false, unwitnessed: [], fight: true }],
  aims: [{ id: `${seed}_a`, key: 'rats', kind: 'kill', text: '', travelled: 30, done: true, arrived: false },
    { id: `${seed}_b`, key: `${seed}_b`, kind: 'fetch', text: '', travelled: 90, done: true, arrived: true }],
  people: [{ id: 'boy', name: 'the boy', why: 'joined' }, { id: 'kynes', name: 'Kynes, innkeeper', why: 'anchor' }],
  grounds: { place: { minutes: 120, fights: 2 }, road: { minutes: 30, fights: 0 }, expeditions: [
    { place: 'barrow', fights: 1, reward: true }, { place: 'barrow', fights: 1, reward: true },
    { place: 'cave', fights: 0, reward: true }, { place: 'cave', fights: 0, reward: true }] },
  ...o });
const country = (seed: string, o: Partial<Read> = {}): Read => ({ seed, near: 12,
  fair: [{ band: 'wolves', fell: 3, said: 'deadly', warned: true, mortal: true },
    { band: 'rats', fell: 1, said: 'hard', warned: false, mortal: true },
    { band: 'fox', fell: 1, said: 'slight', warned: false, mortal: false }],
  economy: { day: 60, kit: 10, dearest: 50, ratio: 1, worth: 200, stock: 100, purse: 6, missing: [] },
  reach: { things: ['site:the barrow', 'wonder:the stone', 'pleasure:the hens'], cells: 7 },
  dungeon: { name: 'the barrow', minutes: 90, hexes: 1, levels: 2, companion: true, light: true, provisions: false,
    at: { companion: false, light: true, provisions: false, gear: true } }, returned: ['barrow', 'cave'], ...o });
const fixed: Readings = { golden: walk('golden walk', 'iscoed', { fights: 0, minutes: 600 }),
  gold: [walk('gold a1', 'a1'), walk('gold b2', 'b2')], countries: [country('a1'), country('b2', { near: 50 })],
  stranded: { creatures: ['golem'], works: [], scenarios: ['x', 'y'] } };
const read = (id: string) => Reckon[QuantityMeasures.all.find(m => m.id === id)!.read](fixed);
describe('the quantity gate', () => {
  it('works each measure out of one fixed reading', () => {
    expect(Reckon.fights(fixed).each).toEqual({ 'golden walk': 0, 'gold a1': 0.5, 'gold b2': 0.5 });
    // At combat places two fights in two hours; on the roads, half an hour on each is too little to read.
    expect(read('places').each).toEqual({ 'golden walk': 1, 'gold a1': 1, 'gold b2': 1 });
    expect(read('roads').value).toBeNull();
    expect(read('returned').value).toBe(2);
    // Back to the barrow, a fight and a reward again, on each of three walks; back to the cave, no fight.
    expect(read('again').value).toBe(3);
    expect(read('bands').each).toEqual({ a1: 12, b2: 50 });
    // Of the bands whose reckoning felled the one who plays, those asked before: one of two in each seed; the fox,
    // felled in the census's trials alone, is said, not held.
    expect(read('fair').value).toBe(50);
    expect(read('fair').note).toContain('trials alone: 2');
    expect(read('treasure').value).toBe(2);
    // Marks per turn outside a fight's frame: three over two turns; one of them blank.
    expect(read('marks').each!['gold a1']).toBe(1.5);
    expect(read('blank').each!['gold a1']).toBe(50);
    expect(read('unwitnessed').value).toBe(0);
    expect(read('reach').value).toBe(3);
    expect(read('variety').value).toBe(2);
    // The rats are in both seeds' first hour; each seed's own aim in one.
    expect(read('recurrence').note).toBe('1 of 3: rats');
    expect(read('nowhere').value).toBe(50);
    expect(read('ready').value).toBe(2);
    expect(read('levels').value).toBe(2);
    expect(read('outfit').value).toBe(2);
    expect(read('stranded').value).toBe(3);
    expect(read('identity').value).toBe(50);
  });
  // Each seed's walk takes up the First Aims, the chapter written for every life (OR-443): said, and not counted; an
  // aim of the world's own that every seed has is counted still, and fails the ratchet at none.
  it('counts the aims every world tells alike, and only says the chapter written for every life', () => {
    const aim = (key: string) => ({ id: key, key, kind: 'stage', text: '', travelled: 0, done: false, arrived: false });
    const of = (...shared: string[]) => Reckon.recurrence({ ...fixed, gold: ['a1', 'b2'].map(seed =>
      walk(`gold ${seed}`, seed, { aims: [...shared, `${seed}_own`].map(aim) })) });
    expect(of('aims__orient')).toEqual({ value: 0, note: '0 of 2; written for every life: aims__orient' });
    const m = QuantityMeasures.all.find(x => x.id === 'recurrence')!, base: Baseline = { bands: {},
      ratchets: { recurrence: 0 } };
    expect(Quantity.holds(m, of('aims__orient'), base)).toBe(true);
    for (const key of ['rats', 'career__dragon']) {
      expect(of('aims__orient', key).note).toBe(`1 of 3: ${key}; written for every life: aims__orient`);
      expect(Quantity.holds(m, of('aims__orient', key), base)).toBe(false);
    }
  });
  it('holds a band on every value read, and a ratchet only the right way', () => {
    const base: Baseline = { bands: { bands: { floor: 5, ceiling: 40 } }, ratchets: { stranded: 4, fair: 50 } };
    const m = (id: string) => QuantityMeasures.all.find(x => x.id === id)!;
    expect(Quantity.holds(m('bands'), read('bands'), base)).toBe(false);
    expect(Quantity.holds(m('stranded'), read('stranded'), base)).toBe(true);
    expect(Quantity.holds(m('stranded'), { value: 5, note: '' }, base)).toBe(false);
    expect(Quantity.holds(m('fair'), { value: 40, note: '' }, base)).toBe(false);
    // Both update modes keep a gain and never a loss.
    Quantity.update(base, m('stranded'), { value: 6, note: '' }, false);
    expect(base.ratchets.stranded).toBe(4);
    Quantity.update(base, m('stranded'), { value: 2, note: '' }, false);
    expect(base.ratchets.stranded).toBe(2);
    Quantity.update(base, m('stranded'), { value: 6, note: '' }, true);
    expect(base.ratchets.stranded).toBe(2);
  });
  it('keeps a baseline for every band and ratchet it names, each with its reason', () => {
    const base = JSON.parse(readFileSync(Quantity.file, 'utf8')) as Baseline;
    for (const m of QuantityMeasures.all) {
      expect(m.why.length).toBeGreaterThan(20);
      if (m.kind === 'band') { expect(base.bands[m.id]).toBeDefined(); }
      if (m.kind === 'up' || m.kind === 'down') { expect(base.ratchets[m.id]).toBeDefined(); }
    }
  });
  it('reads the reference game\'s first hour: the way to the dungeon, its colours, its aims, its blank moves', () => {
    const life = (name: string, o: Partial<Led>): Led => ({ name, mouth: 10, wandered: 12, tones: ['gold', 'red'],
      above: ['gold'], jobs: [], blank: { led: 1, wandered: 2 }, moves: { led: 60, wandered: 60 }, blanks: {}, ...o });
    const leads: Readings = { ...fixed, leads: [life('warrior order', { mouth: 22, wandered: null, blanks: { ride: 3 },
      jobs: [{ id: 'errand', text: '', opens: ['aim wood_go'] }, { id: 'home', text: '', opens: [] }] }),
    life('mage debt', { mouth: 9, above: ['gold', 'blue', 'green'], blanks: { ride: 1, edge: 2 } }),
    life('thief map', { mouth: null })] };
    const at = (id: string) => Reckon[QuantityMeasures.all.find(m => m.id === id)!.read](leads);
    // A life never come to the mouth counts as farthest; a wanderer that never finds it, as strayed.
    expect([at('mouth').value, at('strayed').value, at('colours').value]).toEqual([22, 1, 1]);
    expect(at('connected').value).toBe(50);
    expect(at('connected').note).toContain('opening nothing: home');
    expect(at('aimless').value).toBe(3);
    expect(at('aimless').note).toBe('ride 4, edge 2');
    // Unread, each is said not read and held by nothing.
    expect(Reckon.mouth(fixed).value).toBeNull();
    // What an aim seen through opened: another aim, a fact a condition asks, someone joined; not a fact nothing asks.
    const step = (held: string[], facts: string[], members = 1) => ({ held: new Set(held), facts: new Set(facts),
      members, history: 0 });
    expect(QuantityLeads.opened(step(['a'], []), step(['b'], ['read', 'idle'], 2), 'a', new Set(['read'])))
      .toEqual(['aim b', 'fact read', 'joined']);
  });
  it('reads an aim\'s kind from its condition, and hexes over a land\'s cells', () => {
    const not = (name: string): Predicate => ({ kind: 'not', value: { kind: 'call', name, args: ['x'] } });
    expect(QuantityWalks.kind(not('dead'))).toBe('kill');
    expect(QuantityWalks.kind({ kind: 'and', left: not('region__told'), right: not('carries') })).toBe('fetch+tell');
    expect(QuantityWalks.kind(not('bell_rung'))).toBe('stage');
    const c = { module: { charts: { land: { width: 6, height: 6 } } } } as unknown as Campaign;
    expect(QuantityCountry.hexes(c, { land: 'land', cell: 0 }, { land: 'land', cell: 3 })).toBe(3);
    expect(QuantityCountry.hexes(c, { land: 'land', cell: 0 }, { land: 'other', cell: 0 })).toBe(Infinity);
  });
  it('reads an aim that comes as one of its story is seen through as that one\'s next part (OR-9000)', () => {
    const done = (id: string, line: 'investigated' | 'handed' | 'own') => ({ id, key: id, kind: 'reach', text: '',
      travelled: 0, done: true, arrived: false, line });
    const never = () => false;
    // The way on said as the quarry's job is paid: come by as the job was, asked after on grounds.
    expect(QuantityWalks.come('region__s1_u_onward_sought_pit', false,
      [done('region__s1_u_bear_job_owed', 'investigated')], never)).toBe('investigated');
    // Another story's aim seen through in the same act says nothing of it: by its own acts, a question to anyone.
    expect(QuantityWalks.come('pricePatron__chief_price', false, [done('gate__gate_claim', 'investigated')], never))
      .toBe('handed');
    // A job had by asking of what a notice says is uncovered, though it follows the notice's own aim (DR-499).
    expect(QuantityWalks.come('region__s1_u_rats_job_aim', false, [done('region__s1_u_rats_on_notice', 'handed')],
      () => true)).toBe('investigated');
    expect(QuantityWalks.come('drove__west_aim', true, [], () => true)).toBe('own');
    expect(QuantityWalks.come('gate__gate_aim', false, [], () => true)).toBe('investigated');
  });
  it('reads the economy\'s ladder: expeditions to each rung, a rung with no ware, a rung bought out (OR-1125)', () => {
    const ladder: Ladder = { start: 12, coin: [9, 0, 77, 75, 75],
      wares: [['torch', 1], ['dagger', 2], ['greatsword', 30], ['banded', 60], ['plate', 400]] };
    const at = (id: string, l: Ladder = ladder) =>
      Reckon[QuantityMeasures.all.find(m => m.id === id)!.read]({ ...fixed, ladder: l });
    // The purse holds 30 at the third return; 400 is past the fifth, at its mean gain of 12.6 an expedition.
    // A rung is opened by its first ware (held by its band); its dearest is said beside it, not held (OR-1520).
    expect([at('rung1').value, at('rung1').each]).toEqual([3, undefined]);
    expect(at('rung1').note).toContain('banded 60 after 3');
    expect([at('rung2').value, at('rungs').value]).toEqual([5 + Math.ceil(325 / 12.6), 3]);
    // The best take, 77 at the third return, is 86% of the first rung's 90.
    expect(at('bought').value).toBe(86);
    // Over several lives, the median of each one's own best (100, 308 and 18 coin), and no step from one life's purse
    // to another's: at the third return the median purse goes from 40 to 300.
    const three = QuantityLadder.median({ s0: { ...ladder, coin: [100, 200, 300] },
      s4: { ...ladder, coin: [12, 12, 320] }, s7: { ...ladder, coin: [30, 40, 50] } });
    expect([three.coin, at('bought', three).note.split(';')[0]]).toEqual([[30, 40, 300], 'best take 100']);
    // A rung with no ware, and a purse that never grows, are read as never.
    expect(at('rung2', { ...ladder, wares: ladder.wares.slice(0, 4) }).note).toBe('no ware on the second rung');
    expect(QuantityLadder.expeditions({ ...ladder, coin: [9, 9] }, 400)).toBe(QuantityLadder.never);
    expect(QuantityLadder.expeditions(ladder, 10)).toBe(0);
    expect(Reckon.rung1(fixed).value).toBeNull();
    // What each level of the reference dungeon holds to carry home, against the rung of its depth (OR-1129).
    const takes = [{ id: 'region__s1_ud_barrow', take: 53 }, { id: 'region__s1_ud_halls', take: 495 }];
    expect([Reckon.take1({ ...fixed, takes }).value, Reckon.take2({ ...fixed, takes }).value]).toEqual([53, 495]);
    expect(Reckon.take2({ ...fixed, takes: takes.slice(0, 1) }).value).toBeNull();
    // And the level below the makers' works, by its id, wherever it falls among the levels (OR-1622).
    const below = [...takes, { id: 'region__s1_ud_below', take: 1707 }];
    expect([Reckon.takeBelow({ ...fixed, takes }).value, Reckon.takeBelow({ ...fixed, takes: below }).value])
      .toEqual([null, 1707]);
    // The fifth expedition's take, net of what it spent; none read before five.
    expect([at('fifth').value, at('fifth').note]).toEqual([0, 'takes -3, -9, 77, -2, 0; the fifth 0% of the best']);
    expect(at('fifth', { ...ladder, coin: [27, 39, 37, 285, 309] }).value).toBe(24);
    expect(at('fifth', { ...ladder, coin: [9, 0] }).value).toBeNull();
    // Read over several lives, it is the median of their own fifths, so that one life's bad roll does not turn it
    // (OR-9402); a life that fell brought nothing.
    const eleven = Object.fromEntries([30, 40, 50, 60, 70, 80, 90, 100, 110, 120].map((n, i) => [`s${i}`, [9, 9, 9, 9, 9 + n]]));
    expect(at('fifth', { ...ladder, each: { ...eleven, s10: [9, 9] } }).value).toBe(70);
    // The purse at each return, over several lives, is their median, a life that fell keeping its last.
    const lives = QuantityLadder.median({ s0: { ...ladder, coin: [29, 23, 23, 21, 403] },
      s4: { ...ladder, coin: [169, 175] }, s7: { ...ladder, coin: [67, 185, 182, 205, 244] } });
    expect(lives.coin).toEqual([67, 175, 175, 175, 244]);
    expect(at('rung1', lives).note).toContain('s4 169, 175');
  });
  it('reads the expeditions\' ratchets as the median of the reference lives (OR-1622)', () => {
    const trip = (answers: string[], traversal: number, decision: number) => ({ n: 1, answers,
      moves: { decision, consequence: 0, traversal, recovery: 0, administration: 0, exposition: 0 } });
    const life = (k: number) => [trip([], 0, 0), trip(['fight', 'round', 'listen'].slice(0, k), k, 4 - k)];
    const lives = { s0: life(1), s4: life(2), s7: life(3) } as unknown as Readings['lives'];
    const read = (id: string) => Reckon[QuantityMeasures.all.find(m => m.id === id)!.read]({ ...fixed,
      expeditions: lives!.s0, lives });
    expect([read('answered').value, read('answered').note.startsWith('s0 1, s4 2, s7 3')]).toEqual([2, true]);
    expect(read('routine').value).toBe(50);
  });
  it('reads the provinces the town\'s leads take each life into, summed, with the heap each life keeps (OR-5820)', () => {
    const r = Reckon.entered({ ...fixed, entered: { s0: 1, s4: 3, s7: 2 }, heap: { s0: 360, s4: 345, s7: 367 } });
    expect([r.value, r.note]).toEqual([6, 's0 1 (360 MB kept), s4 3 (345 MB kept), s7 2 (367 MB kept)']);
  });
  it('reads the purse over a life\'s first expeditions: the first pays, the second buys, the debt within reach (OR-7354)', () => {
    const wares: [string, number][] = [['torch', 1], ['healing_potion', 40], ['chainmail', 75], ['plate', 400]];
    const life = (origin: string, start: number, coin: number[]) => ({ seed: 's', origin, calling: 'warrior', start,
      coin, wares, fell: false });
    const earnings = [life('debt', 21, [58, 120, 300]), life('order', 12, [10, 30, 90]), life('map', 9, [30, 30, 30]),
      life('lost', 9, [44, 80, 80])];
    const read = (id: string) => Reckon[QuantityMeasures.all.find(m => m.id === id)!.read]({ ...fixed, earnings });
    expect([read('earned').value, read('earned').note]).toEqual([75, 's debt +37, s order -2, s map +21, s lost +35']);
    expect([read('fresh').value, read('fresh').note]).toEqual([50, 's debt chainmail 75, s order —, s map —, s lost chainmail 75']);
    expect([read('owed').value, read('owed').note]).toEqual([100, 's 21 → 58']);
    expect(read('purse').value).toBe(44);
    expect(Reckon.earned(fixed).value).toBeNull();
  });
});
describe('an aim the walk ended', () => {
  it('reads an aim past doing as never seen through, and one led on as the first part of the next (OR-12234)', () => {
    const aim = (id: string, travelled: number): AimRead =>
      ({ id, key: id, kind: 'tell', text: '', travelled, done: false, arrived: false });
    const of = (ended?: 'met' | 'lapsed' | 'led-on') => {
      const slay = aim('slay', 490), beyond = aim('beyond', 10), aims = new Map([slay, beyond].map(a => [a.id, a]));
      QuantityWalks.close(slay, aims, true, ended && { ended, by: 'beyond' });
      return [slay.done, slay.arrived, slay.travelled, beyond.done, beyond.travelled];
    };
    expect(of('met')).toEqual([true, true, 490, false, 10]);
    // Its author having said nothing of what it is for, and the record nothing of its end: as it was read before.
    expect(of()).toEqual([true, true, 490, false, 10]);
    expect(of('lapsed')).toEqual([false, false, 490, false, 10]);
    // No minute of it is lost: the next one's own seeing through carries them.
    expect(of('led-on')).toEqual([false, false, 0, false, 500]);
  });
});
