import { describe, expect, it } from 'bun:test';
import type { Said } from '../../src/cli/runner';
import { RepetitionCensus, type Player, type Turn, type Walked } from '../../scripts/repetition-census';
import { Wanderers } from '../../scripts/wanderers';

// The repetition census's trips (OR-6903): a trip below reads the same as the last by its rooms, foes and finds and
// what the world presented in each room, as the world's facts (the bands standing there, what was perceived, by id),
// never by the words told, which vary with the dice and the wording. A trip that truly repeats, told otherwise, is
// still the same; one where the world had news is not, whatever rooms the dice took.
const turn = (n: number, at: string, o: { told?: string[]; shown?: string[]; fight?: boolean; below?: boolean } = {}):
  Turn => ({ n, at, four: [], chose: 'go', told: o.told ?? [], fresh: false, ...o.shown ? { shown: o.shown } : {},
  coin: 0, rations: 0, items: 0, below: o.below ?? true, fight: o.fight ?? false });
const first = [turn(0, 'mouth', { told: ['Stones stand in the dark.'], shown: ['seen:mouth_scene', 'band:bats'] }),
  turn(1, 'passage', { told: ['A passage of slabs.'], shown: ['seen:passage_scene'] }),
  turn(2, 'chamber', { told: ['The bats come at you.'], shown: ['band:rats'], fight: true }),
  turn(3, 'green', { below: false })];
// Down again by the same two rooms, told as the dice and the wording fall, and with whatever news the world has.
const again = (o: { told: string[]; news?: string[] }) => RepetitionCensus.trips([...first,
  turn(4, 'mouth', { told: [o.told[0]!], shown: ['seen:mouth_scene', 'band:bats', ...o.news ?? []] }),
  turn(5, 'passage', { told: [o.told[1]!], shown: ['seen:passage_scene'] }),
  turn(6, 'green', { below: false })])[1]!.same!;
describe('a trip below', () => {
  it('that repeats the last is the same, told in other words', () => {
    expect(again({ told: ['Standing stones make a court in the dark.', 'Slabs roof the way, low.'] }))
      .toBeGreaterThanOrEqual(0.75);
  });
  it('where the world had news is not the same, in the same rooms', () => {
    expect(again({ told: ['Stones stand in the dark.', 'A passage of slabs.'],
      news: ['seen:newcomers_sign', 'band:gnolls'] })).toBeLessThan(0.75);
  });
});

describe('a trip', () => {
  it('is from the town and back: come up into the woods and down again, the company is on the same one', () => {
    const wood = (home: boolean) => RepetitionCensus.trips([...first.slice(0, 3), { ...turn(3, 'clearing', { below: false }), home },
      turn(4, 'mouth', { shown: ['seen:mouth_scene'] }), turn(5, 'passage'), { ...turn(6, 'green', { below: false }), home: true }]);
    expect([wood(false), wood(true)].map(t => t.map(x => x.rooms))).toEqual([[['mouth', 'passage', 'chamber']],
      [['mouth', 'passage', 'chamber'], ['mouth', 'passage']]]);
  });
  it('is more than a look in at the first room and out again, unless something was fought there or gained', () => {
    const look = (o: { fight?: boolean; items?: number }) => RepetitionCensus.trips([...first,
      { ...turn(4, 'mouth', { shown: ['seen:mouth_scene', 'band:bats'], fight: !!o.fight }), items: o.items ?? 0 },
      turn(5, 'green', { below: false })]).map(x => x.rooms);
    const whole = ['mouth', 'passage', 'chamber'];
    expect([look({}), look({ fight: true }), look({ items: 1 })])
      .toEqual([[whole], [whole, ['mouth']], [whole, ['mouth']]]);
  });
});
describe('a trip the walk ends in', () => {
  it('is not judged by the rooms it had come to', () => {
    const cut = RepetitionCensus.trips([...first, turn(4, 'mouth', { shown: ['seen:mouth_scene', 'band:bats'] })]);
    expect(cut).toHaveLength(2);
    expect(cut[1]!.same).toBeUndefined();
  });
});

describe('a fight easily won', () => {
  type History = Parameters<typeof RepetitionCensus.fought>[0];
  const met = (id: string) => ({ combat: [{ type: 'initiative', turn: 1, order: [{ id: 'hero', roll: 9 }, { id, roll: 4 }] }] });
  const history = [met('rat_1'), { combat: [] }, met('ghoul_1')] as unknown as History;
  const bands = new Map([['rat_1', 'rats'], ['ghoul_1', 'newcomers']]);
  it('is one, and with whom, though it is told in a line and never stood in', () => {
    expect(RepetitionCensus.fought(history, 1, bands)).toEqual(['newcomers']);
    expect(RepetitionCensus.fought(history.slice(0, 2), 1, bands)).toBeUndefined();
  });
  it('is not the last trip\'s, with another band come into the same room', () => {
    const down = (foes: string[]) => [{ ...turn(0, 'stair', { fight: true }), foes }, turn(1, 'green', { below: false })];
    const same = (foes: string[]) => RepetitionCensus.trips([...down(['rats']), ...down(foes)])[1]!.same;
    expect([same(['rats']), same(['newcomers'])]).toEqual([1, 0.5]);
  });
});

describe('the gold follower without a lead', () => {
  it('remembers a talk row across changes of topic and the same act under another row', () => {
    const tried = new Map<string, number>();
    const talk = { id: 'talk', does: 'ask_map', label: 'Ask for the map', aspects: [] };
    const said = { offer: { primary: [talk, { id: 'search', aspects: [] }], rest: [] } } as unknown as Said;
    RepetitionCensus.taken(said, tried, 'hall', 'ask_map');
    RepetitionCensus.taken(said, tried, 'hall', 'talk');
    talk.id = 'map';
    expect(RepetitionCensus.gold(said, tried, 'hall')).toBe('search');
    talk.id = 'talk';
    talk.does = 'ask_work';
    expect(RepetitionCensus.gold(said, tried, 'hall')).toBe('talk');
    RepetitionCensus.taken(said, tried, 'hall', 'talk');
    talk.does = 'ask_inn';
    expect(RepetitionCensus.gold(said, tried, 'hall')).toBe('search');
  });
  it('counts commands and their rows together, still taking an explicit lead', () => {
    const tried = new Map<string, number>();
    const way = { id: 'exit:yard', does: 'go(door,yard)', label: 'To the yard', aspects: [] };
    const said = { offer: { primary: [way, { id: 'search', aspects: [] }], rest: [] } } as unknown as Said;
    expect(RepetitionCensus.taken(said, tried, 'hall', way.does)).toBe(way.label);
    expect(RepetitionCensus.gold(said, tried, 'hall')).toBe(way.id);
    RepetitionCensus.taken(said, tried, 'hall', way.id);
    expect(RepetitionCensus.gold(said, tried, 'hall')).toBe('search');
    expect(RepetitionCensus.gold({ ...said, led: [way.does] }, tried, 'hall')).toBe(way.does);
    expect(RepetitionCensus.gold(said, tried, 'lane')).toBe(way.id);
  });
});

// The wanderer goes where its draws take it, so one life of it moved the count more than a mend does (DR-543).
describe('lines told again', () => {
  const life = (player: Player, turns: number, again: number): Walked => ({ walk: player, player, trips: [],
    turns: Array.from({ length: turns }, (_, i) => turn(i, 'mouth', { told: [i <= again ? 'It is dark.' : `Line ${i}.`] })) });
  it('are held to the line over the walks no draw steers, the wanderer left out', () => {
    expect(RepetitionCensus.held([life('gold', 100, 20), life('wander', 100, 60)])).toMatchObject({ told: 20 });
  });
  it('are the mean life\'s of the wanderer\'s: a short life counts as one', () => {
    expect(Wanderers.held([life('wander', 100, 60), life('wander', 20, 4)]).told).toBe(40);
  });
  it('have risen only past what the draw alone moves them, and lower the ratchet only as far', () => {
    const was = { told: 34, same: 1 }, { told, same } = Wanderers.slack;
    expect(Wanderers.over({ told: 34 + told, same: 1 + same }, was)).toEqual([]);
    expect(Wanderers.over({ told: 35 + told, same: 2 + same }, was)).toHaveLength(2);
    expect(Wanderers.lowered({ told: 34 - told, same: 0 }, was)).toEqual(was);
    expect(Wanderers.lowered({ told: 33 - told, same: 0 }, was)).toEqual({ told: 33 - told, same: 1 });
  });
});
