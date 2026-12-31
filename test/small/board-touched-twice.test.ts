import { afterEach, describe, expect, it } from 'bun:test';
import { Vector2, Vector3 } from 'three';
import { BoardCamera } from '../../web/reader/board/board-camera';

// A hex of the land touched on the map stays under the hand, so that the second touch, which sets out for it, is on it
// too (OR-14088). It had none of a place's name to keep clear of the card that comes up beside it, and was cleared for
// one: with the card ten pixels taller, the map slid as a hex a hundred pixels off it was touched, and the second touch
// came down on the sign of a ruin. A place with a name is still brought out, name and all.
const view = { left: 0, top: 0, right: 1440, bottom: 900, width: 1440, height: 900 };
const card = { left: 752, top: 462, right: 1296, bottom: 750, width: 544, height: 288 };
class Stage {
  static readonly page = Object.getOwnPropertyDescriptor(globalThis, 'document');
  static camera(): BoardCamera {
    const document = { querySelectorAll: () => [{ getBoundingClientRect: () => card }] };
    Object.defineProperty(globalThis, 'document', { configurable: true, value: document });
    const el = Object.assign(new EventTarget(), { style: {}, clientWidth: 1440, clientHeight: 900,
      getRootNode: () => new EventTarget(), getBoundingClientRect: () => view });
    return new BoardCamera(el as unknown as HTMLElement, new Vector2(0, 0), true);
  }
  static restore(this: void) {
    if (Stage.page) { Object.defineProperty(globalThis, 'document', Stage.page); }
    else { Reflect.deleteProperty(globalThis, 'document'); }
  }
  // Where a point of the land is on the view, in the page's pixels.
  static at(c: BoardCamera, p: Vector2): number[] {
    c.camera.updateMatrixWorld(true);
    const v = new Vector3(p.x, 0.4, p.y).project(c.camera);
    return [(v.x + 1) * 720, (1 - v.y) * 450].map(Math.round);
  }
}
describe('a hex touched beside the map\'s card', () => {
  afterEach(Stage.restore);
  const hex = new Vector2(-0.8, -0.45);
  it('stays under the hand, where no place with a name stands on it', () => {
    const c = Stage.camera(), was = Stage.at(c, hex);
    // Beside the card, a little under a hundred pixels from it, and below its top.
    expect(was[0]).toBeWithin(card.left - 180, card.left - 50); expect(was[1]).toBeGreaterThan(card.top - 20);
    c.show(hex, new Vector2(0, 0), false);
    expect(Stage.at(c, hex)).toEqual(was);
  });
  it('is brought clear of it, name and all, where one does', () => {
    const c = Stage.camera(), was = Stage.at(c, hex);
    c.show(hex, new Vector2(0, 0));
    expect(Stage.at(c, hex)).not.toEqual(was);
  });
});
