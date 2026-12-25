import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LookbookColours } from '../../src/cli/lookbook-colours';
import { LookbookSite } from '../../src/cli/lookbook-site';
import { Emphasis } from '../../src/presentation/emphasis';
import { Colour } from '../../web/lookbook/colour';
import { Hands } from '../../web/lookbook/hands';
import { Specimens } from '../../web/lookbook/specimens';

// The sheet of colours (OR-11375; the owner, 25 December: "a clear lookbook if only for the atlas/foundations/indicator
// colors"): read from the page's sheets and the Atlas's own rows, so that it cannot fall behind them, and changes none.
const css = readFileSync(join(import.meta.dir, '../../web/reader/foundations.css'), 'utf8');
const facts = LookbookColours.facts(), tokens = facts.groups.flatMap(g => g.tokens);
const value = (name: string) => tokens.find(t => t.name === name)!.value;
describe('the sheet of colours', () => {
  it('has every colour of the foundations, and where each is used', () => {
    const set = [...css.replace(/\/\*[^]*?\*\//g, '').matchAll(/(--[\w-]+):\s*(#[0-9a-f]{3,6}|rgba?\([^)]*\));/gi)];
    expect(set.length).toBeGreaterThan(25);
    expect(set.filter(([, name]) => !tokens.some(t => t.name === name)).map(m => m[1])).toEqual([]);
    expect(tokens.find(t => t.name === '--hp')!.uses.map(u => u.sheet)).toContain('aside.css');
    expect(['--ivory', '--ground', '--edge', '--glow-chosen'].map(n => tokens.find(t => t.name === n)!.shown))
      .toEqual(['ink', 'ground', 'line', 'glow']);
  });
  it('has the Atlas\'s five as its rows have them, first of the hands and changed by none', () => {
    const atlas = Hands.find('atlas')!;
    expect(Object.entries(atlas.tones).map(([t, c]) => [t, [...c.rgb]])).toEqual(Hands.order.map(([, t]) =>
      [t, [...Emphasis.rgb[t]!]]));
    // The page's own token of each tone, which a specimen in another hand has set over it.
    for (const [tone, token] of Object.entries(Hands.tokens)) { expect(atlas.tones[tone]!.hex).toBe(value(token)); }
    // Every hand has the five, each strong enough to be seen as a mark on the ground.
    const ground = Colour.read(value('--ground'))!;
    for (const hand of Hands.all) {
      expect([hand.id, Object.keys(hand.tones)]).toEqual([hand.id, Hands.order.map(([, t]) => t)]);
      expect(Object.values(hand.tones).filter(c => c.against(ground) < 3).map(c => c.hex)).toEqual([]);
    }
  });
  it('ranks the hands by how surely anybody tells their colours apart', () => {
    const ranked = Hands.ranked({ ground: Colour.read(value('--ground'))!, light: facts.light,
      hurt: Colour.read(value('--hp'))! });
    expect(facts.light).toBe(.55);
    const apart = ranked.map(r => Hands.apart(r.reading));
    expect(apart).toEqual(apart.toSorted((a, b) => b - a));
    expect(ranked[0]!.hand.id).toBe('quiet');
  });
  it('is a page of the lookbook, each hand on the game\'s own rows', () => {
    const page = LookbookSite.colours(), rows = Specimens.find('tones')!;
    for (const hand of Hands.all) {
      expect(page).toContain(Specimens.handed(rows, hand.id));
      expect(Specimens.read(Specimens.handed(rows, hand.id).split('#')[1]!))
        .toEqual({ id: 'tones', dress: 'mono', outline: false, hand: hand.id });
    }
    expect(tokens.filter(t => !page.includes(`<code>${t.name}</code>`)).map(t => t.name)).toEqual([]);
  });
});
describe('a colour', () => {
  it('is read from a sheet\'s words, and is itself again by way of OKLCH', () => {
    const hexes = ['#F2BD4C', '#A63F43', '#0A0B0E', '#FFFFFF'];
    expect(hexes.map(hex => Colour.of(Colour.read(hex)!.lch).hex)).toEqual(hexes);
    expect(Colour.read('#fff')!.hex).toBe('#FFFFFF');
    expect(Colour.read('rgba(236, 230, 217, .5)')!.alpha).toBe(.5);
    expect(Colour.read('linear-gradient(red, blue)')).toBeUndefined();
  });
  it('is measured as the web measures it', () => {
    const [white, black] = [Colour.read('#fff')!, Colour.read('#000')!];
    expect(white.against(black)).toBeCloseTo(21, 5);
    expect(white.from(black)).toBeCloseTo(100, 1);
  });
});
