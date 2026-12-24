import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Prologue, type Meeting, type Told } from '../../src/presentation/prologue';
import type { ExchangeLine } from '../../src/presentation/narrator';
import { OpeningQuestion } from '../../src/frame/opening-question';
import { PrologueStage } from '../../web/reader/stage/prologue-stage';
import { ZxOpening } from '../../web/reader/spectrum/zx-opening';
import type { ReaderApp } from '../../web/reader/reader-app';

// Whoever is met on the opening's road is told as narration, prose of what is perceived (the owner's play, 1 December,
// OR-6401: "The 'Pedlar' opening presents him as a portrait within the narration area (already forbidden) but then
// also does so poorly -- his subtitle isn't centered beneath his portrait"). The engine's meeting carries no likeness,
// and neither client sets a portrait, a ring or a name over the words: the painted page draws the meeting's text and
// its answers, the Spectrum the way in's painting behind them. Whoever is present has their likeness among the scene's
// portraits of those present, once the place is come to.
const meeting: Meeting = { who: 'origin__pedlar', name: 'the pedlar', text: 'Two men are robbing a pedlar.',
  choices: [{ label: 'Stand up to the robbers', command: 'origin__pedlar_stand' },
    { label: 'Leave the pedlar to them', command: 'origin__pedlar_leave' }] };
const told: Told = { title: 'Over the hills', beats: ['You have come over the hills.'], meeting, on: Prologue.onward };
const app = { state: { phase: 'play', seed: 's1', approach: 'paintings/way-in.webp', frame: {
  screen: { dark: false, objectives: [], place: { id: 'road', name: 'the road' } }, leaf: {},
  question: { focus: { kind: 'opening', told, page: 1 }, opening: OpeningQuestion.of({ kind: 'opening', told, page: 1 }) } } },
props: { query: new URLSearchParams() } } as unknown as ReaderApp;
describe('the opening\'s meeting', () => {
  it('carries no likeness from the engine, though the one met has one in the scene', () => {
    // The one met as the scene has them (a likeness and an emblem among the portraits of those present), and the
    // meeting said near them (Prologue.meeting, read as the opening is told).
    const pedlar = { id: 'origin__pedlar', name: 'the pedlar', emblem: 'elf', portrait: { src: 'paintings/pedlar.webp',
      focus: 40 }, acts: [{ label: 'Stand up to the robbers', command: 'origin__pedlar_stand',
      does: 'origin__pedlar_stand' }] };
    const campaign = { module: { observations: [{ id: Prologue.meetingId, place: 'origin__pedlar',
      when: { kind: 'not', value: { kind: 'call', name: 'answered', args: ['party'] } } }],
      actions: [{ id: 'origin__pedlar_stand', success: [{ kind: 'assert', call: { kind: 'call', name: 'answered',
        args: ['actor'] } }] }] } };
    const met = (Prologue as unknown as { meeting(c: unknown, s: unknown, seen: Map<string, string>): Meeting })
      .meeting(campaign, { people: [pedlar], things: [], unplaced: [] },
        new Map([[Prologue.meetingId, 'Two men are robbing a pedlar.']]));
    expect(met).toEqual({ who: 'origin__pedlar', name: 'the pedlar', text: 'Two men are robbing a pedlar.',
      choices: [{ label: 'Stand up to the robbers', command: 'origin__pedlar_stand' }] });
  });
  it('is drawn on the painted page as prose and its answers, no portrait or name set over it', () => {
    const html = renderToStaticMarkup(createElement(PrologueStage.View, { app }));
    expect(html).toContain('Two men are robbing a pedlar.');
    expect(html).toContain('Stand up to the robbers');
    expect(html).not.toMatch(/<img|<figure|portrait-ring|figcaption/);
    expect(html).not.toContain('the pedlar<');
  });
  it('is drawn in the Spectrum as prose over the way in\'s painting, no sitter and no name for a title', () => {
    const parts = ZxOpening.parts(app);
    expect(parts.lines?.map(l => l.text)).toEqual(['Two men are robbing a pedlar.']);
    expect(parts.title).toBeUndefined();
    expect(JSON.stringify(parts.picture ?? {})).toContain('way-in');
    expect(parts.rows?.map(r => r.label)).toEqual(['Stand up to the robbers', 'Leave the pedlar to them']);
  });
  // The way on had stood 739 px down in a window of 650 (OR-11152): the fight's blows told again above it.
  it('told out: of a fight it came to, what the world says of it alone; of anything else, its own telling', () => {
    const line = (text: string, kind: ExchangeLine['kind'], o: Partial<ExchangeLine> = {}): ExchangeLine => ({ text, kind, ...o });
    const blow = line('You hit the bigger robber, for 6.', 'fight'), won = line('The fight is won.', 'fight', { concluded: true });
    const run = line('The two of them break and run over the field.', 'event');
    const said = (...lines: ExchangeLine[]) => OpeningQuestion.came(lines).map(l => l.text);
    expect(said(blow, blow, won, run)).toEqual([run.text]);
    expect(said(blow, won)).toEqual([won.text]);
    expect(said(line('17, needed 9', 'roll'), line('The cart comes out of the ditch.', 'telling'), line('The cart is on the road.', 'change')))
      .toEqual(['The cart comes out of the ditch.']);
  });
});
