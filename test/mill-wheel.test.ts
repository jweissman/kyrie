import { beforeAll, describe, expect, it } from 'bun:test';
import { Campaign } from '../src/campaign/campaign';
import type { Frame, Request } from '../src/creation/protocol';
import { Explored } from '../src/frame/explored';
import { SeenAbroad } from '../src/frame/seen-abroad';
import type { Choice } from '../src/presentation/choice-list';
import { Journey } from '../src/session/journey';
import { ArenaSomething } from '../web/arenas/arena-something';
import type { Arena, Standing } from '../web/arenas/arena-types';
import { EngineHost } from '../web/engine/engine-host';
import { Walked } from '../web/reader/walked';

// The mill's wheel at Wending Cross is one wheel (OR-14448): what the floor is told of it is what the page has, and how
// it stands is the world's own, wherever it is seen from and after a load.
const campaign = 'data/campaigns/gosses-company.campaign.json';
const party = [{ name: 'Wren', raceId: 'human', classId: 'bard' }];
const green = 'wending__cross_green';

describe('the wheel as it is walked up to', () => {
  const host = new EngineHost(() => undefined);
  let frame: Frame;
  const press = async (row: Choice | undefined) => {
    frame = await host.handle(Explored.press(frame, row!)!) as Frame;
  };
  const go = async (...to: string[]) => {
    for (const t of to) { await press(Explored.here(frame).ways.find(w => w.to === `wending__${t}`)?.row); }
  };
  const say = async (words: string) => { await press(frame.question!.talk!.rows.find(r => r.label.includes(words))); };
  const wheel = () => Walked.told(frame)!.things.find(t => t.id === 'mill_wheel')!;
  const bettrys = async () => { await press(Explored.here(frame).people.find(p => p.name === 'Bettrys Isgar')!.talk); };
  beforeAll(async () => {
    frame = await host.handle({ kind: 'begin', campaign, seed: 'village', apart: true, party } as Request) as Frame;
  }, 60_000);
  it('is there to be looked at, with nothing to be done, for whoever comes alone', async () => {
    expect(Walked.told(frame)).toMatchObject({ place: 'cross_green', abroad: { mill_wheel: 'still' } });
    await go('mill_room');
    expect(Walked.told(frame)).toMatchObject({ place: 'mill_room', arena: 'wending-cross' });
    expect(wheel()).toMatchObject({ rows: [], says: [expect.stringContaining('hangs still')] });
  }, 60_000);
  it('is let go by whoever has Bettrys along, by the page\'s own row, and is told of and seen so from the green', async () => {
    await bettrys();
    await say('who the coffin');
    await press(frame.question!.talk!.dismiss);
    await go('cross_green', 'road_out');
    await press(frame.question!.place!.rows.find(r => r.label.includes('at the milestone')));
    await go('cross_green', 'mill_room');
    await bettrys();
    await say('to join');
    await press(frame.question!.talk?.dismiss ?? Explored.here(frame).ways[0]!.row);
    const { rows: [row] } = wheel();
    expect(row!.label).toBe('Ask Bettrys to let the water on to the wheel');
    await press(Walked.rows(frame).find(r => r.id === row!.row));
    expect(Walked.told(frame)!.came.join(' ')).toContain('Now I can leave it');
    expect(wheel()).toMatchObject({ rows: [], says: [expect.stringContaining('The great wheel turns')] });
    await go('cross_green');
    expect(frame.abroad).toEqual({ mill_wheel: 'going' });
  }, 90_000);
});

describe('the wheel in the world', () => {
  it('goes still after the village is left and come back to, and after a load, in the storybook\'s words', async () => {
    const j = await Journey.start(campaign, 'village', { party });
    await j.play('>wending__mill_room', 'Ask Bettrys who the coffin', '>wending__road_out', 'at the milestone',
      '>wending__mill_room', 'Tell Bettrys of the swift', 'Ask Bettrys Isgar to join', 'let the water on');
    await j.play('>pentrice__road_end', '>wending__mill_room');
    expect(j.seen()).toContain('The great wheel turns');
    const loaded = Campaign.restore(JSON.parse(JSON.stringify(j.campaign.save())));
    for (const { world } of [j.campaign, loaded]) {
      expect(SeenAbroad.of(world, green)).toEqual({ abroad: { mill_wheel: 'going' } });
    }
  }, 90_000);
  it('is told of nowhere but where it can be seen', async () => {
    const { campaign: { world } } = await Journey.start(campaign, 'village', { party });
    expect(SeenAbroad.of(world, 'pentrice__salt_quay')).toEqual({});
  }, 60_000);
});

describe('a thing of a life, stood before', () => {
  const arena = { stands: [{ id: 'before_bridge', at: [10, 10], facing: 2 }, { id: 'before_mill_wheel', at: [20, 10], facing: 2 }],
    things: [{ id: 'bridge', name: 'the bridge', says: ['One cart wide.'], rows: [{ row: 'a', label: 'Lean' }, { row: 'b', label: 'Spit' }] },
      { id: 'mill_wheel', name: 'the mill\'s wheel', says: [], rows: [] }],
    parts: [{ id: 'mill_room', at: [18, 8, 4, 4] }] } as unknown as Arena;
  const made = { name: 'village/mill_wheel', of: 'mill_wheel' } as unknown as Standing;
  it('is the record\'s own where that has it, and is where it is stood before where not', () => {
    expect(ArenaSomething.by(arena, [made], [20.5, 10])).toBe(made);
    expect(ArenaSomething.by(arena, [made], [10.5, 10.5])?.name).toBe('bridge');
    expect(ArenaSomething.by(arena, [made], [14, 10])).toBeUndefined();
  });
  it('has every row that the life has for it, and no others', () => {
    const use = (at: number) => ArenaSomething.use(arena.things![at]!, 'x');
    expect([use(0).verb, use(0).more?.map(m => m.verb), use(1).verb]).toEqual(['Lean', ['Spit'], undefined]);
  });
  it('is in the part of the arena that the life has it in', () => {
    expect([ArenaSomething.part(arena, [19, 9]), ArenaSomething.part(arena, [10, 10])]).toEqual(['mill_room', undefined]);
  });
});
