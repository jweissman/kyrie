import { afterEach, describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Battle } from '../../../src/arena';
import { Content } from '../../../src/content';
import { CombatModel } from '../../../src/ui/combat-model';
import type { Fighter } from '../../../src/model';
import type { Frame } from '../../../src/creation/protocol';
import { ZxSides } from '../../../web/reader/spectrum/zx-sides';
import { ZxField } from '../../../web/reader/spectrum/zx-field';
import { ZxSprite } from '../../../web/reader/spectrum/zx-sprite';
import { ZxJuice } from '../../../web/reader/spectrum/zx-juice';
import { ZxGrids } from '../../../web/reader/spectrum/zx-grid';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The Spectrum's creature and juice (the
// owner, 29 November: "Combat needs to show the creature somehow … We should think of ways to do subtle versions of
// modern juice: screen shake etc."; OR-3052, OR-3057): the engine says whom each exchange struck, by how much, and
// whether heavily (CombatScreen's struck); a foe is drawn by its kind's painting as a two-colour sprite (ZxSprite), a
// struck foe's key once; the painting shakes once on a heavy blow taken; and all of it is off under reduced motion,
// none of it animating a row, the words, or a colour other than the neutral inks.
class Fight {
  static readonly c = new Content('juice');
  static fighter(id: string, team: Fighter['team'], hp: number): Fighter {
    return { ...Fight.c.character('warrior', id, team), level: 1, hp, maxHp: hp };
  }
  static battle(): Battle {
    return new Battle({ id: 'juice', combatants: [Fight.fighter('hero', 'fighters', 8),
      Fight.fighter('g1', 'goblins', 8)], abilities: Content.abilities }, 'juice', 200);
  }
  static frame(combat: Frame['combat']): Frame {
    return { combat, opening: [], screen: { place: { name: 'Here' } } } as unknown as Frame;
  }
  static readonly css = readFileSync(join(import.meta.dir, '../../../web/reader/spectrum.css'), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '');
}
describe('Interface › The Spectrum\'s creature and juice', () => {
  afterEach(() => { ZxJuice.reset(); delete (globalThis as { matchMedia?: unknown }).matchMedia; });
  it('says whom each exchange struck, by how much, heavily where it took a quarter or felled them', () => {
    const b = Fight.battle();
    for (let i = 0; i < 30 && !b.state.outcome; i++) { b.step(b.chosen()); }
    const exchanges = CombatModel.build(b).exchanges, struck = exchanges.flatMap(e => e.struck ?? []);
    expect(struck.length).toBeGreaterThan(0);
    const dealt = b.events.reduce((n, e) => n + (e.type === 'damage' && e.amount > 0 ? e.amount : 0), 0);
    expect(struck.reduce((n, s) => n + s.amount, 0)).toBe(dealt);
    const felled = (id: string) => b.state.combatants.find(f => f.id === id)!.hp <= 0;
    expect(struck.filter(s => s.heavy).every(s => s.amount * 4 >= 8 || felled(s.id)))
      .toBe(true);
  });
  it('draws a foe by its kind\'s painting as a sprite, and marks the one the last exchange struck', () => {
    const foe = { id: 'rat', name: 'rat', line: '', hp: 2, maxHp: 4, mana: 0, maxMana: 0, statuses: [], acting: false,
      down: false, face: { id: 'rat', src: 'paintings/animals/rat.webp', medium: 'paintings/animals/rat.webp' } };
    const combat = { turn: 3, order: [], foes: [foe], allies: [{ ...foe, id: 'ours', face: undefined }], exchanges: [{ n: 0,
      text: 'A bite.', detail: '', round: 1, struck: [{ id: 'rat', amount: 2 }, { id: 'ours', amount: 3, heavy: true }] }] };
    const field = ZxSides.field(Fight.frame(combat as unknown as Frame['combat']));
    expect(field.foes[0]).toMatchObject({ sprite: 'paintings/animals/rat.webp', struck: { amount: 2 } });
    expect(ZxSides.shake(Fight.frame(combat as unknown as Frame['combat'])).shake).toMatch(/^shake:3:0$/);
    const html = renderToStaticMarkup(createElement(ZxField.View, { grid: ZxGrids.of(1280, 800, 1), field,
      children: null }));
    // As large as its card lets it be (ZxStand): a rat alone a card, a great foe alone a third of the desk's height and
    // more (the owner, 29 December: only a great enemy has the whole height, OR-13519).
    const size = (drawn: string) =>
      /<canvas class="zx-sprite" width="(\d+)" height="(\d+)"/.exec(drawn)!.slice(1).map(Number);
    const large = size(renderToStaticMarkup(createElement(ZxField.View, { grid: ZxGrids.of(1280, 800, 1),
      children: null, field: ZxSides.field(Fight.frame({ ...combat, foes: [{ ...foe, great: true }] } as unknown as Frame['combat'])) })));
    const small = size(html);
    expect([large[0]! >= 128, large[1]! >= 160]).toEqual([true, true]);
    expect([small[0]! >= 64, small[1]! >= 64, small[1]! < large[1]!]).toEqual([true, true, true]);
    expect(html).toContain('data-sprite="paintings/animals/rat.webp"');
  });
  // The plate a parchment, on it a ring of the figure's dark with a pale robe inside it, and a ground let in between
  // its legs: the ground black wherever it is, the robe the figure's own.
  it('cuts a creature from its parchment, the ground between its legs too, and keeps a pale robe', () => {
    const drawn = ['..........', '..######..', '..#oooo#..', '..#oooo#..', '..######..', '..#....#..', '..######..', '..........'];
    const colour = { '.': [240, 220, 180], '#': [60, 40, 30], o: [205, 200, 190] } as Record<string, number[]>;
    const w = drawn[0]!.length, h = drawn.length, size = { width: w, height: h };
    const rgba = Uint8Array.from(drawn.flatMap(row => [...row].flatMap(c => [...colour[c]!, 255])));
    const ground = ZxSprite.ground(rgba, size), mask = ZxSprite.silhouette(rgba, ground, size);
    expect(ground).toEqual([240, 220, 180]);
    expect(Array.from({ length: h }, (_, y) => [...mask.slice(y * w, (y + 1) * w)].join('')))
      .toEqual(drawn.map(row => row.replace(/\./g, '0').replace(/[#o]/g, '1')));
    expect(ZxSprite.bounds(mask, size)).toEqual({ x: .2, y: 1 / 8, w: .6, h: 6 / 8 });
  });
  it('stands a figure whole in its box, however wide or tall, its feet at the foot', () => {
    const plate = { width: 640, height: 640 }, wolf = { x: .05, y: .2, w: .9, h: .6 }, box = { width: 80, height: 112 };
    for (const figure of [wolf, { x: .3, y: .05, w: .4, h: .9 }]) {
      const { x, y, k } = ZxSprite.stood(figure, plate, box);
      const left = x + figure.x * 640 * k, right = left + figure.w * 640 * k, top = y + figure.y * 640 * k;
      expect([left >= -1e-9, right <= 80 + 1e-9, top >= -1e-9]).toEqual([true, true, true]);
      expect(y + (figure.y + figure.h) * 640 * k).toBeCloseTo(112, 6);
    }
  });
  it('plays a moment once, and none of it under reduced motion', () => {
    expect(ZxJuice.once('a')).toBe(true);
    expect(ZxJuice.once('a')).toBe(false);
    (globalThis as { matchMedia?: unknown }).matchMedia = () => ({ matches: true });
    expect(ZxJuice.once('b')).toBe(false);
  });
  it('moves no row and no words: the sheet animates nothing, the painting shakes a quarter of a cell at most', () => {
    expect(Fight.css).not.toMatch(/@keyframes|animation\s*:\s*(?!none)/);
    expect(ZxJuice.shake.every(([x, y]) => Math.abs(x) <= 0.25 && Math.abs(y) <= 0.25)).toBe(true);
    // The shake dies away: each step no larger than the one before.
    const size = ZxJuice.shake.map(([x, y]) => Math.hypot(x, y));
    expect(size.every((s, i) => !i || s <= size[i - 1]! + 1e-9)).toBe(true);
  });
});
