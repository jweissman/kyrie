import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Glance } from '../../src/presentation/glance';
import { GlanceStage } from '../../web/reader/stage/glance';
import type { Glance as View } from '../../src/presentation/glance-types';
import type { ReaderApp } from '../../web/reader/reader-app';

// A journey's line is told (OR-246, the first blind cold play's P125, P130): "By the sea-bank at Gatesend and the
// gate-yard of Gatesend, to the guest-hall of Gatesend: Day 1, 11:48 a.m." had been a disclosure's summary, a line of
// the log the player was to press. Its legs are the journey's own part of the telling, drawn as it went (the frame's
// travel), and in Look about: the quiet word that opened them under the line ("The way here…") was still a fold of the
// page's own, and is gone (OR-2081: the page invents no controls).
const legs = [{ place: 'the sea-bank at Gatesend', at: 'Day 1, 11:40 a.m.' },
  { place: 'the gate-yard of Gatesend', at: 'Day 1, 11:44 a.m.' }, { place: 'the guest-hall of Gatesend', at: 'Day 1, 11:48 a.m.' }];
const travel = { to: 'the guest-hall of Gatesend', arrived: true, legs: legs.map(l => ({ ...l, journey: [], lines: [] })) };
const app = (t?: typeof travel) => ({ state: { frame: { travel: t } } }) as unknown as ReaderApp;
describe('a journey just made', () => {
  it('is told in a line, with nothing to open beside it', () => {
    const g = Glance.came({} as View, { ...travel, legs }), line = 'By the sea-bank at Gatesend and the gate-yard of '
      + 'Gatesend, to the guest-hall of Gatesend: Day 1, 11:48 a.m.';
    expect(g.came).toBe(line);
    expect(Object.keys(g)).toEqual(['came']);
    const html = renderToStaticMarkup(createElement(GlanceStage.Came, { app: app(travel), came: g.came! }));
    expect(html).toBe(`<p class="came">${line}</p>`);
  });
  it('is told in a line where it went in one leg', () => {
    const one = { ...travel, legs: travel.legs.slice(-1) }, g = Glance.came({} as View, one);
    expect(g.came).toBe('To the guest-hall of Gatesend: Day 1, 11:48 a.m.');
    expect(renderToStaticMarkup(createElement(GlanceStage.Came, { app: app(one), came: g.came! }))).not.toContain('<details');
  });
  // The gold follower's journey of 24 December ended in a wood with "You are weary" alone (OR-11211).
  it('says where it was bound, and why it stopped short of it', () => {
    const short = { ...travel, arrived: false, stopped: 'You are weary', legs: travel.legs.slice(0, 1) };
    expect(Glance.came({} as View, short).came).toBe('You stopped short of the guest-hall of Gatesend. You are weary.');
    // A reason the page tells of the place itself is said once, there (Gatesend's thanks: GR-07).
    const thanks = { ...short, stopped: 'Doors are open all along the lane' };
    const leaf = { situation: ['Doors are open all along the lane. A wave is chalked on each.'], changed: [] };
    expect(Glance.came({} as View, thanks, leaf).came).toBe('You stopped short of the guest-hall of Gatesend.');
    const lines = [{ kind: 'event' as const, text: leaf.situation[0]! }];
    expect(Glance.came({} as View, thanks, { situation: [], changed: [], exchange: { lines, notes: [], tone: 'act' } }).came)
      .toBe('You stopped short of the guest-hall of Gatesend.');
  });
  // "You stopped short of Aiden's house." had stood alone over four paragraphs, the last of them what it had stopped
  // for (impatient-presser-v3-11, P146; OR-13390).
  it('says that it stopped to listen, or to look, where the page tells what for further down', () => {
    const by = 'rule:called', short = { ...travel, arrived: false, stopped: 'A wave is chalked on each', by };
    const came = (kind: 'event' | 'speech') => Glance.came({} as View, short, { situation: [], changed: [],
      exchange: { lines: [{ kind, text: 'They wave you over.', source: by }], notes: [], tone: 'act' } }).came;
    expect([came('speech'), came('event')]).toEqual(['You stopped short of the guest-hall of Gatesend to listen.',
      'You stopped short of the guest-hall of Gatesend to look.']);
  });
});
