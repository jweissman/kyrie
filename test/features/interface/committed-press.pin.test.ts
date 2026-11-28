import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { CommitHold } from '../../../web/reader/commit-hold';
import { PressGuard } from '../../../web/reader/press-guard';
import type { HoldClock } from '../../../web/reader/press-hold';
import { ColourCensus } from '../../support/colour-census';

// Feature pins: see test/features/choice/consequence.pin.test.ts. A long press that commits visibly (the owner, 28
// November, evening, OR-2225: "Long-presses, if accepted, need to shift the row visibly into a 'committed' state, and
// arguably the whole menu into a disable state, although I don't want to invite any issues from timing there and not
// re-enabling it ... it's jarring to see the UI apparently 'lose' the progress you've made holding the thing"). Taken,
// the control keeps its fill full and stands committed; the page is held, drawn so, taking no press and no key's
// choosing; the engine's next screen lets it go, as does the control gone from the page; a timeout lets it go too, and
// says so; it is never left held. (The fill never emptied before the take: test/small/press-hold.)
const due = new Map<number, { at: number; go: () => void }>();
let now = 0, serial = 0;
const clock: HoldClock = { set: (go, ms) => { due.set(++serial, { at: now + ms, go }); return serial; },
  clear: id => { due.delete(id); } };
const pass = (ms: number) => {
  now += ms;
  for (const [id, d] of [...due].filter(([, x]) => x.at <= now)) { due.delete(id); d.go(); }
};
const root = { dataset: {} as Record<string, string> };
const keys = new Set<unknown>();
const was = { document: globalThis.document, window: globalThis.window, clock: CommitHold.clock };
const rows = readFileSync('web/reader/row.css', 'utf8'), creation = readFileSync('web/reader/creation.css', 'utf8');
const rule = (css: string, selector: string) => [...ColourCensus.rules(css)].find(r => r.selector === selector)?.body ?? '';

describe('Interface › A long press that commits visibly', () => {
  beforeEach(() => {
    Object.assign(globalThis, { document: { documentElement: root },
      window: { addEventListener: (_k: string, f: unknown) => keys.add(f),
        removeEventListener: (_k: string, f: unknown) => keys.delete(f) } });
    CommitHold.clock = clock;
  });
  afterEach(() => {
    CommitHold.free();
    Object.assign(globalThis, { document: was.document, window: was.window });
    CommitHold.clock = was.clock;
  });
  it('holds the page from the take until the engine\'s next screen, the keys\' choosing kept from it', () => {
    const row = {}, seen: string[] = [];
    CommitHold.hold(row, () => seen.push('released'));
    expect([CommitHold.held, 'held' in root.dataset, keys.size]).toEqual([true, true, 1]);
    pass(1200);
    expect(seen).toEqual([]);
    // The answer: a new screen (a frame, the making's next step).
    PressGuard.changed();
    expect([seen, CommitHold.held, 'held' in root.dataset, keys.size, CommitHold.late]).toEqual([['released'], false,
      false, 0, false]);
    pass(CommitHold.ms * 2);
    expect(seen).toEqual(['released']);
  });
  it('lets go when the control taken is gone, and not for another control gone', () => {
    const row = {}, other = {}, seen: string[] = [];
    CommitHold.hold(row, () => seen.push('released'));
    CommitHold.free(other);
    expect(CommitHold.held).toBe(true);
    CommitHold.free(row);
    expect([seen, CommitHold.held]).toEqual([['released'], false]);
  });
  it('is never left held: with no answer it lets go at its time, and says so for a while', () => {
    const seen: string[] = [], told: boolean[] = [];
    const unheard = CommitHold.listen(() => told.push(CommitHold.late));
    CommitHold.hold({}, () => seen.push('released'));
    pass(CommitHold.ms - 1);
    expect(CommitHold.held).toBe(true);
    pass(1);
    expect([seen, CommitHold.held, CommitHold.late, 'held' in root.dataset]).toEqual([['released'], false, true, false]);
    expect(CommitHold.said).toMatch(/^No answer came/);
    pass(CommitHold.told);
    expect(CommitHold.late).toBe(false);
    unheard();
    expect(told).toEqual([false, false, true, false]);
  });
  it('lets one take go as another is held, never two at once', () => {
    const seen: string[] = [];
    CommitHold.hold({}, () => seen.push('first'));
    CommitHold.hold({}, () => seen.push('second'));
    expect(seen).toEqual(['first']);
    PressGuard.changed();
    expect([seen, CommitHold.held]).toEqual([['first', 'second'], false]);
  });
  it('drops the click of a hand still down as the screen changes, as the making goes on to its next step', () => {
    const heard = new Map<string, (e: unknown) => void>();
    Object.assign(globalThis, { window: { addEventListener: (k: string, f: (e: unknown) => void) => heard.set(k, f),
      removeEventListener: () => undefined, setTimeout: () => 0 } });
    PressGuard.attach(() => 'company');
    const click = () => {
      const e = { stopped: false, preventDefault: () => undefined, stopPropagation: () => { e.stopped = true; } };
      heard.get('click')!(e);
      return e.stopped;
    };
    // A press made and let go on one step: its click is its own.
    heard.get('pointerdown')!({});
    expect(click()).toBe(false);
    // A long press taken, the next step drawn under the finger, the finger lifted: its click taps nothing there.
    heard.get('pointerdown')!({});
    PressGuard.changed();
    expect(click()).toBe(true);
    // And the next press on the new step is its own again.
    heard.get('pointerdown')!({});
    expect(click()).toBe(false);
  });
  it('draws the taken full, at once, and the held page faded and taking no press', () => {
    expect(rule(rows, ':root .choice-row.choice-row[data-press="hold"][data-committed]::after'))
      .toMatch(/transform: scaleX\(1\); transition: none/);
    expect(rule(creation, '.creation-cards .card[data-press="hold"][data-committed]::after'))
      .toMatch(/transform: scaleY\(1\); transition: none/);
    expect(rule(creation, '.obs-sign[data-committed] .obs-hold')).toMatch(/stroke-dashoffset: 0; transition: none/);
    expect(rule(rows, ':root[data-held] #page, :root[data-held] #page *')).toMatch(/pointer-events: none/);
    expect(rule(rows, ':root[data-held] #page :is(.choice-row, [data-press], .act-glyph):not([data-committed])'))
      .toMatch(/opacity: \.42/);
  });
});
