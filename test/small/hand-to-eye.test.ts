import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import type { Point } from 'kyr-cartographer';
import { HandToEyeKept } from '../../scripts/arenas/hand-to-eye-kept';
import { HandToEyeReads, type Seen } from '../../scripts/arenas/hand-to-eye-reads';
import type { Shown } from '../../web/arenas/arena-aside';
import { ArenaLeads } from '../../web/arenas/arena-leads';
import { ArenaNext } from '../../web/arenas/arena-next';
import { ArenaPictures } from '../../web/arenas/arena-pictures';
import type { ArenaPainter } from '../../web/arenas/arena-painter';
import type { ArenaPlay } from '../../web/arenas/arena-play';
import type { Arena } from '../../web/arenas/arena-types';
import type { ArenaGround } from '../../web/arenas/arena-ground';
import { ArenaWalk } from '../../web/arenas/arena-walk';
import { HallPlay } from '../../web/arenas/hall/hall-play';
import type { HallRules } from '../../web/arenas/hall/hall-rules';
import { HallWords, type Saying } from '../../web/arenas/hall/hall-words';
import { GlCard } from '../../web/effects/gl-card';
import { Both } from '../support/arena-both';

// Whatever a spec stood in for is as it was: what was not there is not there, for others of this process ask that.
const again = (was: Record<string, unknown>): void => {
  for (const [name, one] of Object.entries(was)) {
    if (one === undefined) { Reflect.deleteProperty(globalThis, name); continue; }
    Object.assign(globalThis, { [name]: one });
  }
};
// From the hand to the eye (DR-744, OR-14392): nothing is waited for between a key and what it does. Each of these was
// found by the one measure of it (scripts/arenas/hand-to-eye.ts), and is held here by what made it slow.
describe('what a hand asks', () => {
  test('whoever walks the castle is at their pace with the first tick, turns with no less, and stands at once', () => {
    const ground = { stood: (at: Point) => at, aside: () => undefined } as unknown as ArenaGround;
    const walk = new ArenaWalk(ground, [5, 5]), each = ArenaWalk.full / ArenaWalk.ticks, went: number[] = [];
    for (const to of [[1, 0], [1, 0], [-1, 0], [0, 0], [0, 0]] as const) {
      const [was] = walk.at;
      walk.head(to);
      walk.tick();
      went.push((walk.at[0] - was) / each);
    }
    for (const [i, far] of [1, 1, -1, 0, 0].entries()) { expect(went[i]).toBeCloseTo(far, 6); }
    // Their limbs alone come to rest a little after.
    expect(walk.moving).toBe(true);
    for (let i = 0; i < 5; i++) { walk.tick(); }
    expect(walk.moving).toBe(false);
  });
  test('the signature is seen in the frame of its key, before the rules have said a word, and is not felt again', () => {
    const asked: object[] = [], rules = { you: { ready: 1, pace: 6, balls: [] }, on: () => undefined, taken: () => [],
      calling: 'mage', does: (hand: object) => { asked.push(hand); } };
    const play = new HallPlay(rules as unknown as HallRules);
    play.on(16, { asked: [{ does: 'signature', at: [40, 20] }] });
    expect(asked).toEqual([{ signs: [40, 20] }]);
    // Its light about them, and the view pushed back; the sphere itself is the rules' (HallNovas).
    const lit = (hall: HallPlay): number => hall.feel.marks([0, 0]).find(m => m.key === 'felt/signed')?.bright ?? 0;
    const pushed = Math.hypot(...play.feel.pushes(false));
    expect([lit(play) > 0, pushed > 0, play.arm > 0, play.aim]).toEqual([true, true, true, 0]);
    play.feel.on(100);
    const was = lit(play);
    play.feel.told({ kind: 'signs', at: [40, 20] }, [30, 20]);
    expect([was > 0, lit(play)]).toEqual([true, was]);
    // A warrior, who leaps and lets none go, turns to where they will come down.
    const warrior = new HallPlay({ ...rules, calling: 'warrior' } as unknown as HallRules), { at: [x, y] } = warrior.walk;
    warrior.on(16, { asked: [{ does: 'signature', at: [x - 9, y] }] });
    expect([Math.abs(warrior.walk.facing), lit(warrior)]).toEqual([Math.PI, 0]);
  });
});

describe('an arena that is likeliest to be next', () => {
  const made: string[] = [], gone: string[] = [], by = {} as ArenaPainter;
  const shown = (play: ArenaPlay, name: string): Shown => {
    const part = { drop: () => undefined };
    return { by, floors: { drop: () => { gone.push(name); } }, below: part, over: part, opened: part,
      standing: { ...part, play } } as unknown as Shown;
  };
  const plays = { hall: {} as ArenaPlay, tower: {} as ArenaPlay };
  const next = new ArenaNext(async play => {
    const name = play === plays.hall ? 'hall' : 'tower';
    made.push(name);
    return Promise.resolve(shown(play, name));
  });
  test('is made once while they come near, and is there when they go', async () => {
    for (let i = 0; i < 3; i++) { next.nears(plays.tower, by); }
    expect((await next.take(plays.tower, by))?.standing.play).toBe(plays.tower);
    expect([made, gone]).toEqual([['tower'], []]);
  });
  test('is the one just left, which is gone back to with nothing made, until another is likelier', async () => {
    made.length = 0;
    next.put(shown(plays.hall, 'hall'));
    next.nears(plays.hall, by);
    expect(await next.take(plays.hall, by)).toBeDefined();
    next.put(shown(plays.hall, 'hall'));
    next.nears(plays.tower, by);
    await Promise.resolve();
    expect([await next.take(plays.hall, by), made, gone]).toEqual([undefined, ['tower'], ['hall']]);
  });
  test('is where the nearest way leads that is open to them, and nowhere from far off', () => {
    const way = (id: string, x: number, key?: string) => ({
      id, at: [x, 5] as const, facing: 0, through: [x, 4, 2, 2] as const,
      to: { arena: id, way: 'in' }, ...key && { key } });
    const leads = new ArenaLeads({ spawns: [way('stair', 10), way('gate', 20, 'letter')] } as unknown as Arena, () => false);
    const places: Point[] = [[11, 5], [18, 5], [40, 5]];
    expect(places.map(at => leads.near(at, 9)?.id)).toEqual(['stair', 'stair', undefined]);
  });
});

describe('a level\'s card', () => {
  const was = globalThis.document;
  beforeAll(() => { Object.assign(globalThis, { document: { createElement: () => Both.any({ style: {}, dataset: {} }) },
    matchMedia: () => ({ matches: false }) }); });
  afterAll(() => { again({ document: was, matchMedia: undefined }); });
  test('is taken into the hand by its number as soon as it is seen: no number is a key of the hall\'s (OR-14405)', () => {
    const took: number[] = [], words = new HallWords({ level: { lays: () => ({}), away: () => undefined,
      press: (n: number) => { took.push(n); } } as never, takes: which => { took.push(which); },
      begins: () => undefined, opens: () => undefined });
    words.says({ taken: [], fell: 0, had: [], edge: 0, none: false, asks: { walk: false, fan: false, things: false },
      offers: { spells: ['web'] } } as unknown as Saying);
    // The mouse walks there and is not believed yet.
    words.takes(0);
    words.key('Digit2');
    expect(took).toEqual([1]);
  });
});

test('the measure reads a start, a stop and what the view is left behind by from what was seen', () => {
  // A frame each 16 ms: whoever walks goes from the key at 100, and the view four frames after.
  const seen = Array.from({ length: 60 }, (_, i): Seen => {
    const t = i * 16, gone = Math.max(0, t - 112) / 100, late = Math.max(0, t - 176) / 100;
    return { shown: t + 16, when: t, took: 1, place: 'hall', paints: i, words: '', light: 1, points: 10, view: [late, 0],
      at: [gone, 0], swing: 0, bolts: 0, rings: 0, outlined: '' };
  });
  const reads = new HandToEyeReads(seen, 100), walker = reads.starts('at', [1, 0]), view = reads.starts('view', [1, 0]);
  expect([walker.sign, walker.whole]).toEqual([44, 44]);
  expect([view.sign, Math.round(view.behind!)]).toEqual([108, 6]);
  expect(reads.reads({ does: 'goes', to: 'run' })).toMatchObject({ sign: undefined, whole: undefined });
});
test('an opening is read from its first picture to the first step, and for how evenly it goes from then on', () => {
  // A picture laid at 400 that stands until 1,400; then they walk, a frame each 16 ms but for one of 90 and one of 30.
  const gaps = [1000, 16, 16, 90, 16, 30, ...Array.from({ length: 400 }, () => 16)];
  let shown = 400;
  const seen = [0, ...gaps].map((ms, i): Seen => ({ shown: shown += ms, when: shown, took: 1, place: 'hall', paints: i + 1,
    words: '', light: 1, points: 10, view: [0, 0], at: [i && 5 + i / 10, 0], swing: 0, bolts: 0, rings: 0, outlined: '' }));
  const { shown: first, longest, late } = new HandToEyeReads(seen, 0).opening();
  expect([first.sign, first.whole, longest.sign, late.sign]).toEqual([400, 1400, 90, 2]);
  const kept = { [`opening: ${HandToEyeKept.many}`]: { sign: 4 } };
  expect(HandToEyeKept.over(kept, { [`opening: ${HandToEyeKept.many}`]: { sign: 8 } })).toHaveLength(1);
});
test('what is kept of the measure only goes down, and whatever is slower is told', () => {
  const kept = { 'castle: a door': { sign: 40, whole: 200 }, 'castle: a stair': { sign: 30 } };
  const now = { 'castle: a door': { sign: 30, whole: 400 }, 'castle: a stair': { sign: 50 }, 'title: the sword': { sign: 20 } };
  expect(HandToEyeKept.over(kept, now)).toEqual(['castle: a door: whole 400, kept at 200']);
  expect(HandToEyeKept.lowered(kept, now)).toEqual({ 'castle: a door': { sign: 30, whole: 200 },
    'castle: a stair': { sign: 30 }, 'title: the sword': { sign: 20 } });
});
describe('the pictures of things', () => {
  // A card of four rows at once that says what was put on it, and a page that may be fetched from.
  const fetched = globalThis.fetch, bitmap = globalThis.createImageBitmap, place = globalThis.location,
    canvas = globalThis.HTMLCanvasElement;
  const closed: number[] = [];
  beforeAll(() => {
    Object.assign(globalThis, { location: { protocol: 'http:' }, fetch: async () => Promise.resolve(new Response('')),
      HTMLCanvasElement: globalThis.HTMLCanvasElement ?? class {},
      createImageBitmap: async () => Promise.resolve({ width: 9, height: 9, close: () => { closed.push(1); } }) });
  });
  afterAll(() => { again({ location: place, fetch: fetched, createImageBitmap: bitmap, HTMLCanvasElement: canvas }); });
  const painter = () => {
    const told: string[] = [];
    return { told, bitmaps: true, comes: async (key: string) => { told.push(`comes ${key}`); return Promise.resolve(); },
      dropped: (key: string) => { told.push(`dropped ${key}`); } };
  };
  test('are put on the card once for all the arenas that have them, and let go with the last', async () => {
    const by = painter(), pictures = ArenaPictures.of(by);
    expect(ArenaPictures.of(by)).toBe(pictures);
    const both = await Promise.all([pictures.takes('urn'), pictures.takes('urn')]);
    expect([both[0], by.told]).toEqual([both[1], ['comes urn']]);
    pictures.lets('urn');
    expect([by.told.length, closed.length]).toEqual([1, 0]);
    pictures.lets('urn');
    expect([by.told.at(-1), closed.length]).toEqual(['dropped urn', 1]);
  });
  test('that are let go before they have come are not held', async () => {
    const by = painter(), pictures = ArenaPictures.of(by), coming = pictures.takes('urn');
    pictures.lets('urn');
    expect([await coming, by.told]).toEqual([undefined, ['dropped urn']]);
  });
});
test('a great picture goes to the card some rows at a time, with a turn of the page before each, and all of it once', async () => {
  const put: number[][] = [], gl = new Proxy({}, { get: (_, name) => name === 'texSubImage2D'
    ? (...all: number[]) => { put.push([all[3]!, all[5]!]); } : typeof name === 'string' && /^[A-Z]/.test(name) ? name : () => ({}) });
  let turns = 0;
  const card = { gl, read: () => undefined }, of = { width: 2 ** 16, height: 10 } as HTMLCanvasElement;
  await GlCard.prototype.spread.call(card as unknown as GlCard, of, async () => { turns++; return Promise.resolve(); });
  expect([put, turns]).toEqual([[[0, 4], [4, 4], [8, 2]], 3]);
});
