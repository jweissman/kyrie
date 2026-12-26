import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Folded } from '../../web/reader/stage/folded-rail';
import { Surfaces } from '../../src/presentation/surfaces';
import type { Attested } from '../../src/presentation/attest';
import type { Lensed, Rail } from '../../src/presentation/glance-types';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ReaderApp } from '../../web/reader/reader-app';

// The rail as the owner set it (27 November, late; OR-1880), refining the lenses folded at rest (OR-1084): the engine
// says it of the resting scene, for every client (Glance.rail). The compass from the start; every
// lens out from the start (the owner, 15 December, OR-8629), none earned, folded behind the diamond, which is lit by
// what they hold and dim with nothing; and the lenses kept folded into it, lit or not, the player unfolding them at the
// diamond (the owner's playtest, 13 December, OR-8423: unfolded whenever lit, it had never absorbed them). The diamond
// drawn only with a lens that adds a row to the menu (the owner's play of 28 November, OR-2108: Rail.drawn).
const yard = `
  Place yard "the yard" is room outdoors.
  Company party "You" of 1 at yard.`;
const wenna = (more: { level?: number; perk?: string } = {}) => ({ name: 'Wenna', raceId: 'human', classId: 'warrior',
  level: 1, backgroundId: 'soldier', ...more });
describe('the rail', () => {
  // Where waiting is all there is to do, the page offers one wait and the Time lens holds the others (OR-11616): the
  // diamond is drawn for them, unlit, where the four had held every one and no lens added a row.
  it('is, in act I, the compass, every lens folded, the diamond drawn unlit for what a lens adds', async () => {
    const first = await Tiny.start(yard, { horizon: [], party: [wenna()] });
    expect(first.leaf.glance?.rail).toEqual({ fold: 'folded', lenses: ['talk', 'look', 'wait', 'search'],
      tools: ['compass'], diamond: [], unfolded: false, drawn: true });
  });
  it('is the same with a perk that once earned a lens early: every lens is out already', async () => {
    const keen = await Tiny.start(yard, { horizon: [], party: [wenna({ perk: 'keen_eyed' })] });
    const plain = await Tiny.start(yard, { horizon: [], party: [wenna()] });
    expect(keen.leaf.glance?.rail).toEqual(plain.leaf.glance?.rail);
  });
  it('holds every lens but the compass\'s once act I is over, folded into the diamond', async () => {
    const later = await Tiny.start(yard, { horizon: [], party: [wenna({ level: 4 })] });
    expect(later.leaf.glance?.rail).toMatchObject({ lenses: ['talk', 'look', 'wait', 'search'],
      tools: ['compass'] });
    const rail = later.leaf.glance!.rail!;
    expect(rail.unfolded).toBe(false);
  });
  // The diamond from the folded lenses' own rows (Lensed.aspects), never the compass's; folded, lit or not.
  it('is lit by what the folded lenses hold, and keeps them folded while it is', () => {
    const lensed = (...aspects: Lensed['aspects']) => ({ promoted: [], rest: [], aspects }) as Lensed;
    const screen = { surfaces: ['lens_look' as const], party: [{ level: 1 }] } as never;
    const look = { choice: 'look:t__well', label: 'Look at the well', command: 'look(t__well)' };
    const things = (...aspects: Lensed['aspects']) => ({ ...lensed(...aspects), rest: [look] }) as Lensed;
    expect(Surfaces.rail(screen, { things: things('knowledge', 'exploration'), places: lensed('undertaking') }))
      .toMatchObject({ lenses: ['talk', 'look', 'wait', 'search'], diamond: ['knowledge'], unfolded: false, drawn: true });
    // The people's lens out as every lens is (OR-8629): what it holds lights the diamond too.
    expect(Surfaces.rail(screen, { things: things('exploration'), people: lensed('danger') }))
      .toMatchObject({ diamond: ['danger'], unfolded: false, drawn: true });
  });
  // The owner's play of 28 November (OR-2108): "We shouldn't even show the Diamond unless there are (a) lenses
  // available and (b) lenses that change/add an action to the list."
  it('draws the diamond only with a lens had whose acts are not all among the four', () => {
    const look = { choice: 'look:t__well', label: 'Look at the well', command: 'look(t__well)' };
    const things = { promoted: [], rest: [look], aspects: ['knowledge'] } as unknown as Lensed;
    const screen = (surfaces: string[]) => ({ surfaces, party: [{ level: 1 }] }) as never;
    const four = (...choices: string[]) => ({ primary: choices.map(choice => ({ choice, label: choice, type: 'act',
      aspects: [], marks: [] })), rest: [] }) as never;
    // A lens had, its one act already among the four (by its id, or by its command): it changes nothing.
    expect(Surfaces.rail(screen(['lens_look']), { things }, four('look:t__well')).drawn).toBe(false);
    expect(Surfaces.rail(screen(['lens_look']), { things }, four('look(t__well)')).drawn).toBe(false);
    // A lens had with nothing in it: none.
    expect(Surfaces.rail(screen(['lens_look']), {}, four()).drawn).toBe(false);
    // A lens had that adds a row: drawn, lit, and folded into it.
    expect(Surfaces.rail(screen(['lens_look']), { things }, four('wait')))
      .toMatchObject({ drawn: true, unfolded: false, diamond: ['knowledge'] });
    expect(Surfaces.rail(screen(['lens_look']), { things }, four('look:t__well')).unfolded).toBe(false);
  });
  // The owner, 29 November: "The diamond shouldn't be blue unless it actually has investigation/perception/knowledge
  // checks you can do": lit only by the colours of what the lens would add, never by a row the four already draw.
  it('takes no colour from an act the four already draw', () => {
    const led = (choice: string, ...aspects: Lensed['aspects']) => ({ choice, label: choice, aspects }) as never;
    const things = { promoted: [led('look:t__well', 'knowledge'), led('take:t__rope', 'exploration')], rest: [],
      aspects: ['knowledge', 'exploration'] } as unknown as Lensed;
    const screen = { surfaces: ['lens_look'], party: [{ level: 1 }] } as never;
    const four = (...choices: string[]) => ({ primary: choices.map(choice => ({ choice, label: choice, type: 'act',
      aspects: [], marks: [] })), rest: [] }) as never;
    // The well's look among the four: the lens adds only the rope, and the diamond holds no blue.
    expect(Surfaces.rail(screen, { things }, four('look:t__well'))).toMatchObject({ drawn: true, diamond: [] });
    // Neither among them: both its colours.
    expect(Surfaces.rail(screen, { things }, four('wait')).diamond).toEqual(['knowledge']);
  });
});
describe('the diamond', () => {
  it('is filled with the tones of what it holds, one or a still gradient, and none without', () => {
    const fill = (...diamond: Lensed['aspects']) => Folded.fill(Surfaces.diamond({ fold: 'folded', lenses: ['look'],
      tools: [], diamond, unfolded: false, drawn: true }).tones);
    expect(fill()).toBeUndefined();
    expect(fill('companionship')).toBeUndefined();
    expect(fill('knowledge')).toBe('var(--tone-blue)');
    expect(fill('knowledge', 'undertaking')).toBe('linear-gradient(135deg in oklab, var(--tone-gold), var(--tone-blue))');
  });
  it('folds a place-mark\'s leaves by the same rule', () => {
    const mark = (tone?: string) => ({ tone, words: tone ?? 'nothing', icons: [], companion: false, faint: false,
      witnesses: [] }) as unknown as Attested;
    expect(Folded.glint([mark()])).toBeUndefined();
    expect(Folded.glint([mark('gold'), mark('blue'), mark('gold')]))
      .toBe('linear-gradient(135deg in oklab, var(--tone-gold), var(--tone-blue))');
  });
});
describe('the rail\'s marks on the page', () => {
  const app = (rail: Partial<Rail>) => ({ state: { options: { guide: 'shown' }, frame: { screen: { place: { id: 'p' } },
    leaf: { glance: { rail: { fold: 'folded', lenses: ['look'], tools: ['compass'], diamond: [],
      unfolded: false, drawn: true, ...rail } } } } } }) as unknown as ReaderApp;
  const mark = (rail: Partial<Rail>) => renderToStaticMarkup(createElement(Folded.Mark,
    { app: app(rail), open: false }));
  // OR-8296 (the owner, 12 December: "We seem to have lost the diamond that was supposed to gather up the lenses"):
  // wherever two lenses or more are offered (RailMarks.gathered), not only where one adds a row (Rail.drawn, OR-2108).
  it('draws the diamond wherever two lenses or more are offered, lit only with a pip in it', () => {
    expect(mark({ drawn: true })).toBe('');
    expect(mark({ drawn: false, lenses: ['look', 'wait'] })).toContain('lenses-mark dim');
    // Lit by its lenses' pips alone (OR-9215): what the lenses hold with no lens's pip showing it leaves it dim; lit
    // by a pip, test/small/diamond-takes-pips.
    expect(mark({ lenses: ['look', 'wait'], diamond: ['knowledge'] })).toContain('lenses-mark dim');
  });
  // The owner's play of 28 November (OR-2108): "Rail items with no active pips … shouldn't have an on-hover action
  // that highlights them." Its name said under it is no highlight (the owner, 13 December, DR-228: "at the least a
  // hover names the kind of thing it marks"): the words alone, the mark itself unchanged.
  it('gives a hover only to a mark with an active pip', () => {
    const css = ['web/reader/rest.css', 'web/reader/row.css', 'web/reader/frame.css']
      .map(f => readFileSync(f, 'utf8')).join('\n');
    const hovers = [...css.matchAll(/([^{}]*\.rail-mark[^{}]*):hover[^{}]*\{/g)].map(m => m[0]);
    expect(hovers.length).toBeGreaterThan(0);
    for (const h of hovers) {
      const each = h.split(',').filter(x => x.includes('.rail-mark') && x.includes(':hover')
        && !x.includes('[data-names]:hover::after'));
      for (const x of each) { expect(x).toMatch(/\.rail-mark:is\(\.lit, \.glinting, :has\(/); }
    }
  });
});
