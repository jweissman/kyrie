import { afterAll, beforeAll, expect, test } from 'bun:test';
import { HallHands, type Asked } from '../web/arenas/hall/hall-hands';

// One key for two things (DR-741, OR-14379): pressed, the signature; and held, the great spell, where there is one.
class Box extends EventTarget { getBoundingClientRect(): { left: number; top: number } { return { left: 0, top: 0 }; } }
const was = Reflect.get(globalThis, 'window') as unknown, button = Reflect.get(globalThis, 'HTMLButtonElement') as unknown;
const view = new EventTarget();
beforeAll(() => { Object.assign(globalThis, { window: view, HTMLButtonElement: Box }); });
afterAll(() => { Object.assign(globalThis, { window: was, HTMLButtonElement: button }); });
const key = (what: 'keydown' | 'keyup', at: number): void => {
  const e = Object.assign(new Event(what), { code: 'KeyQ', key: 'q' });
  Object.defineProperty(e, 'timeStamp', { value: at });
  view.dispatchEvent(e);
};
const hands = (great: boolean): HallHands => new HallHands({ box: new Box() as unknown as HTMLElement, square: at => at,
  stands: () => [0, 0], uses: () => false, great: () => great, nearer: () => { /* As it is. */ },
    other: () => { /* No other. */ },
  tabs: () => false });
const asked = (one: HallHands, at: number): readonly Asked[] => one.read(at).asked;
test('where there is no great spell the signature goes off as the key goes down', () => {
  const one = hands(false);
  key('keydown', 100);
  expect(asked(one, 101)).toEqual([{ does: 'signature', at: undefined }]);
  key('keyup', 900);
  expect(asked(one, 901)).toEqual([]);
  one.lets();
});
test('where there is one a short press is the signature, and the key held is the great spell, once', () => {
  const one = hands(true);
  key('keydown', 100);
  expect(asked(one, 150)).toEqual([]);
  key('keyup', 180);
  expect(asked(one, 181)).toEqual([{ does: 'signature', at: undefined }]);
  key('keydown', 1000);
  expect(asked(one, 1100)).toEqual([]);
  expect(asked(one, 1400)).toEqual([{ does: 'signature', at: undefined, great: true }]);
  key('keyup', 1500);
  expect(asked(one, 1501)).toEqual([]);
  one.lets();
});
