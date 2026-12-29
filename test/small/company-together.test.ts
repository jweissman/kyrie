import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { CombatantRow } from '../../src/presentation/screen-types';
import { CompanySitters } from '../../src/paintings/company-sitters';
import { FightCard } from '../../web/reader/stage/fight-card';
import { Together } from '../../web/reader/together';
import { ZxCompany } from '../../web/reader/spectrum/zx-company';

// The company as one picture (DR-487, OR-12617): a company of one to six is drawn by one component wherever it stands,
// in the fight and backstage, each of them the sitter's own figure and nobody in a frame of their own; whoever acts, or
// whose page it is, marked and nobody else; and the Spectrum stands the same figures side by side.
const sitters = Object.keys(CompanySitters.stands).slice(0, 6);
const face = (id: string) => ({ id, src: `s/${id}`, medium: `m/${id}`, figure: `figure/${id}.webp` });
const html = (e: ReactElement) => renderToStaticMarkup(e);
const pictures = (h: string) => [...h.matchAll(/(?:src|data-sprite)="([^"]+)"/g)].map(m => m[1]);
describe('a company standing together', () => {
  const figures = (n: number) => sitters.slice(0, n).map(id => `figure/${id}.webp`);
  it('is the same picture in the fight and backstage, of one to six, each a sitter\'s figure', () => {
    for (let n = 1; n <= sitters.length; n++) {
      const names = sitters.slice(0, n).map((id, i) => ({ id, name: `Wenna ${i}`, face: face(id) }));
      const fighters = names.map((m, i): CombatantRow => ({ ...m, line: '', hp: 4, maxHp: 10, mana: 0, maxMana: 0,
        statuses: [], acting: i === n - 1, down: false }));
      const fight = html(createElement(FightCard.Side, { fighters }));
      const sheet = html(createElement(Together.View, { company: names, here: sitters[0] }));
      for (const h of [fight, sheet]) {
        expect(pictures(h)).toEqual(figures(n));
        expect([/class="[^"]*\btogether\b/.test(h), h.includes(`--many:${n}`)]).toEqual([true, true]);
        expect(h.match(/class="face figure"/g)?.length).toBe(n);
      }
      expect(fight.match(/class="fighter[^"]*\bacting\b/g)?.length).toBe(1);
      expect(sheet.match(/\bforward\b/g)?.length).toBe(1);
      const ours = names.map(m => ({ id: m.id, name: m.name, value: '4/10', figure: m.face.figure }));
      const zx = html(createElement(ZxCompany.View, { ours, at: { left: 0, top: 0, width: 7 * n, height: 11 } }));
      expect(pictures(zx)).toEqual(figures(n));
    }
  });
  it('stands shoulder to shoulder, no face behind another, and each wide enough to press (OR-13515)', () => {
    const css = (file: string) => readFileSync(`web/reader/${file}.css`, 'utf8'), together = css('together');
    const cols =
      /--side-cols: repeat\(var\(--many\), minmax\(0, max\(calc\(var\(--stand\) \* ([\d.]+)\), (\d+)px\)\)\)/;
    const [, place, least] = cols.exec(together)!.map(Number);
    const wide = Number(/\.face img \{[^}]*?width: calc\(var\(--stand\) \* ([\d.]+)\)/.exec(together)![1]);
    // Of a figure's picture the head is a third across, and the shoulders at the middling three fifths (measured of the
    // sitters' 212 figures): a place no wider than the shoulders and a good deal wider than the head.
    expect(place! / wide).toBeLessThan(.6);
    expect(place! / wide).toBeGreaterThan(.45);
    expect(least!).toBeGreaterThanOrEqual(44);
    // The threshold's ground is as wide as they are so, and no wider.
    expect(css('fight')).toContain(`calc((var(--many) * ${String(place).replace(/^0/, '')} + `);
  });
  it('are named in the letters there is room for, by whole words (OR-12809)', () => {
    const at = { left: 0, top: 0, width: 18, height: 11 };
    const named = (name: string) => /zx-gauge-name">([^<]*)</.exec(html(createElement(ZxCompany.View, { at,
      ours: ['a', 'b', 'c'].map(id => ({ id, name, value: '4/4' })) })))![1];
    expect(['Sabine', 'the woodcutter', 'Colin Brook', 'a man with a very long cart', 'Bartholomew-Ann'].map(named))
      .toEqual(['Sabine', 'woodcutter', 'Colin Brook', 'man', 'Bartholomew']);
  });
  it('has somebody of a people nobody has sat for by their portrait, held at their face, and no frame', () => {
    const at: [number, number] = [.4, .3], face = { id: 'w', src: 's/w', medium: 'm/warrior-dwarf-woman', at };
    const h = html(createElement(Together.View, { company: [{ id: 'h', name: 'Hulda', face }] }));
    expect(h).toMatch(/class="face"[^>]*><img src="m\/warrior-dwarf-woman"[^>]*object-position:40% 0%/);
  });
});
