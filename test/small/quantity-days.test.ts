import { describe, expect, it } from 'bun:test';
import { QuantityDays, type Lived } from '../../scripts/quantity/days';
import { QuantityPlaces } from '../../scripts/quantity/places';
import { QuantityMeasures, type Readings } from '../../scripts/quantity/measures';
import { Quantity } from '../../scripts/quantity/quantity';
import { Reckon } from '../../scripts/quantity/reckon';
import type { Walked } from '../../scripts/quantity/walks';
import type { Trip } from '../../scripts/quantity/expeditions';
import type { Said, Offered } from '../../src/cli/runner';
import type { CampaignEvent } from '../../src/record/command-event';

// A life's days as the world gate reads them (the owner, 1 December; scripts/quantity/days.ts, OR-6121 to OR-6123):
// combats a game day off the core loop, the Atlas's colours offered and taken, and the words never seen before, hour
// by hour. On fixed readings: the walks themselves are the gate's to make.
const row = (id: string, label: string, aspects: string[] = [], does?: string): Offered =>
  ({ id, label, aspects, marks: [], type: 'act', ...does ? { does } : {} }) as unknown as Offered;
const said = (rows: Offered[], lines: string[] = [], moment: Said['moment'] = 'arrive'): Said =>
  ({ turn: 1, moment, scene: { lines, prose: lines }, offer: { primary: rows, rest: [] } }) as unknown as Said;
const event = (action: string, response?: string): CampaignEvent =>
  ({ action, elapsed: 1, changes: [], result: 'success', combat: [], ...response ? { response } : {} });
const lived = (o: Partial<Lived>): Lived => ({ ...QuantityDays.empty(), ...o });
const walk = (name: string, fights: number, hours: number, days?: Lived): Walked =>
  ({ name, seed: name, minutes: hours * 60, fights, turns: [], aims: [], people: [], ...days ? { days } : {} });
const trip = (fights: number, minutes: number): Trip => ({ fights, minutes } as unknown as Trip);

describe('a life\'s days, read by the world gate', () => {
  it('takes a row by its act: the name the same and its arguments among the act\'s, a journey by a leg of it', () => {
    expect(QuantityDays.does('go(region__way,region__green)', 'go(party,region__way,region__lane,region__green)'))
      .toBe(true);
    expect(QuantityDays.does('quarrel__priest_stones', 'quarrel__priest_stones(party,region__shrine)')).toBe(true);
    expect(QuantityDays.does('travel:region__shrine', 'go(party,region__door,region__green,region__shrine)')).toBe(true);
    expect(QuantityDays.does('go(region__way,region__green)', 'go(party,region__other,region__green)')).toBe(false);
    const gold = row('exit:green', 'To the green', ['lead'], 'go(region__way,region__green)');
    const prev = said([row('wait', 'Wait a while', [], 'wait'), gold]);
    expect(QuantityDays.taken(prev, [event('go(party,region__way,region__lane,region__green)')]))
      .toBe(QuantityDays.tone(gold));
    expect(QuantityDays.taken(said([gold], [], 'fight'), [event('go(party,region__way,region__green)')]))
      .toBeUndefined();
  });
  it('counts the words of a press never shown before: its rows, its scene, and what its acts told', () => {
    const d = QuantityDays.empty(), seen = new Set<string>();
    QuantityDays.press(d, seen, { events: [], now: said([row('a', 'Talk to Eogan')], ['The shrine of Nodens']) });
    QuantityDays.press(d, seen, { events: [event('ask(party)', 'Eogan says the circus came at night.')],
      now: said([row('a', 'Talk to Eogan')], ['The shrine of Nodens']) });
    expect(d.fresh).toEqual([7, 5]);
    expect(d.presses).toBe(2);
  });
  it('reads combats a game day pooled over the census walks, the five-expedition lives said beside them', () => {
    const r: Readings = { gold: [walk('a1', 3, 12), walk('thorn', 1, 36)], countries: [],
      lives: { s0: [trip(4, 600), trip(2, 840)] } };
    const daily = Reckon.daily(r);
    expect(daily.value).toBe(2);
    expect(daily.note).toContain('a1 3 in 12 h (6 a day)');
    expect(daily.note).toContain('on the core loop, five expeditions: life s0 6 in 24 h (6 a day)');
    const m = QuantityMeasures.all.find(x => x.id === 'daily')!;
    expect(Quantity.holds(m, daily, Quantity.baseline())).toBe(true);
    // The band keeps its floor alone: more fights than one or two a day are what the owner asks for (DR-397).
    expect(Quantity.holds(m, { ...daily, value: 4.5 }, Quantity.baseline())).toBe(true);
    expect(Quantity.holds(m, { ...daily, value: 0.97 }, Quantity.baseline())).toBe(false);
    expect(Reckon.daily({ gold: [], countries: [] }).value).toBeNull();
  });
  it('reads combats a game day off the first dungeon, where the gold leads a new life: its time and fights below said', () => {
    const below = (w: Walked, fights: number, hours: number): Walked => ({ ...w, grounds: { place: { minutes: 0,
      fights: 0 }, road: { minutes: 0, fights: 0 }, expeditions: [], below: { minutes: hours * 60, fights } } });
    const r: Readings = { gold: [below(walk('a1', 3, 12), 3, 2), walk('thorn', 2, 38)], countries: [] };
    const daily = Reckon.daily(r);
    expect(daily.value).toBe(1);
    expect(daily.note).toContain('a1 0 in 10 h (0 a day), below 3 in 2 h');
    expect(daily.note).toContain('thorn 2 in 38 h (1.26 a day)');
    const m = QuantityMeasures.all.find(x => x.id === 'daily')!;
    expect(Quantity.holds(m, daily, Quantity.baseline())).toBe(true);
  });
  // a1's gold-follower of 29 December: 6 fights below the town and three nights in the inn's bed after them, which had
  // read as 23 hours off the dungeon with no fight in them (OR-12097).
  it('leaves out, with the first dungeon\'s fights, the nights slept in the town for them', () => {
    const r: Readings = { gold: [{ ...walk('a1', 6, 32), grounds: { ...QuantityPlaces.empty(),
      below: { minutes: 3 * 60, fights: 6, nights: 23 * 60 } } }, walk('thorn', 1, 18)], countries: [] };
    const daily = Reckon.daily(r);
    expect(daily.value).toBe(1);
    expect(daily.note).toContain('a1 0 in 6 h (0 a day), below 6 in 3 h and 23 h asleep for them');
  });
  it('reads a swarm\'s rounds as each fight\'s median over its draws, not the one throw the delve fought (OR-7114)', () => {
    const delve = (seed: string, swarms: number[], beasts: number[]) => ({ name: `delver ${seed}`, seed, site: '',
      minutes: 60, fights: 2, levels: 1, rooms: 2, fell: false, rounds: beasts, beasts, swarms });
    const swift = Reckon.swift({ gold: [], countries: [], delved: [delve('a1', [3, 3], [3, 11]),
      delve('thorn', [2, 3], [2, 3])] });
    expect(swift.value).toBe(3);
    // Of a seed's two fights, the middle: the longer of the two had stood for both.
    expect(swift.each).toEqual({ a1: 3, thorn: 2.5 });
    expect(swift.note).toContain('a1 2 fights, rounds 3 3 at their median (3 11 as fought)');
    expect(Reckon.swift({ gold: [], countries: [], delved: [delve('a1', [3, 4], [3, 11])] }).value).toBe(3.5);
  });
  it('reads the Atlas\'s colours each walk was both offered and took, and each colour\'s offers and takes', () => {
    const r: Readings = { countries: [], gold: [
      walk('a1', 0, 1, lived({ presses: 9, offered: { gold: 4, blue: 9, violet: 1 }, taken: { gold: 3, blue: 1 } })),
      walk('b2', 0, 1, lived({ presses: 9, offered: { gold: 2, blue: 3 }, taken: { gold: 2 } }))] };
    const e = Reckon.exposure(r);
    expect(e.value).toBe(2);
    expect(e.note).toBe('a1 2, b2 1; offered / taken: blue 12 / 1, gold 6 / 5, violet 1 / 0');
  });
  it('reads new words hour by hour, the measure the walks\' second hours, a part hour under fifteen presses dropped', () => {
    const hours = (n: number, each: number) => Array.from({ length: n }, () => each);
    const r: Readings = { countries: [], gold: [
      walk('a1', 0, 1, lived({ presses: 140, fresh: [...hours(60, 10), ...hours(60, 3), ...hours(20, 1)] })),
      walk('b2', 0, 1, lived({ presses: 70, fresh: [...hours(60, 8), ...hours(10, 5)] }))] };
    const n = Reckon.novelty(r);
    expect(QuantityDays.curve(r.gold[0]!.days!)).toEqual([600, 180, 60]);
    expect(n.value).toBe(180);
    expect(n.note).toBe('a1 h1 600 h2 180 h3 60, b2 h1 480');
    expect(Reckon.novelty({ countries: [], gold: [r.gold[1]!] }).value).toBeNull();
  });
});
