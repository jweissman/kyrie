import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import pcs from '../../data/paintings/pcs.json';
import { Tiny } from '../support/tiny';
import { LikenessFrames } from '../../src/presentation/likeness-frame';
import { CharacterPage } from '../../web/reader/character-page';
import type { MemberRow } from '../../src/presentation/screen-types';

// The sheet says each quality by its modifier and its word, the number the figure and the word its caption
// (doc/design/character-page-2026-12-11.md (archived: docs-prune-2026-12-28), slice 1; OR-8189, reversing OR-7410 for
// the sheet alone: the owner's 3
// December objection, "We shouldn't present both the eco-humanized description of the attribute and the number here",
// was to the two said as equals in one line, "robust 13"). The engine's sheet as every client draws it holds both
// from one score (QualityRow.mod, the check's; said, its graded word), the same before act II and after (the sheet
// no longer reads the figures earned); the page draws the modifier large with the word under it, never the score
// beside the word (the score is the quality's focus, read on a press).
const rooms = 'Place yard "the yard" is room at 0, 0 outdoors. Company party "You" of 1 at yard.';
const company = (level: number) => Tiny.start(rooms, { horizon: [], party: [{ name: 'Wenna', raceId: 'human',
  classId: 'warrior', level, backgroundId: 'soldier' }] });
const signed = (n: number) => `${n >= 0 ? '+' : '−'}${Math.abs(n)}`;

describe('a quality said by its modifier, its word the caption', () => {
  for (const level of [1, 4]) {
    it(`holds each quality's modifier and graded word from one score at level ${level}`, async () => {
      const sheet = (await company(level)).screen.party[0]!.sheet!;
      expect('figures' in sheet).toBe(false);
      expect(sheet.qualities.map(q => q.said)).toEqual(sheet.qualities.map(q => q.word));
      expect(sheet.qualities.map(q => q.mod)).toEqual(sheet.qualities.map(q => q.check));
      expect(sheet.qualities.filter(q => /\d/.test(q.said)).map(q => q.id)).toEqual([]);
    });
  }
  it('draws the modifier large and the word under it, never the score beside the word', async () => {
    const m = (await company(1)).screen.party[0]!;
    const html = renderToStaticMarkup(createElement(CharacterPage.Qualities, { member: m as MemberRow }));
    const cell = /<dt>([A-Z]{3})<\/dt><dd>.*?<b class="figure-of">([^<]+)<\/b><i class="word">([^<]+)<\/i>/g;
    const cells = [...html.matchAll(cell)].map(x => [x[1], x[2], x[3]]);
    expect(cells).toEqual(m.sheet!.qualities.map(q => [q.short, signed(q.mod), q.word]));
    expect(m.sheet!.qualities.filter(q => html.includes(`${q.word} ${q.score}`) || html.includes(`${q.score} · `))
      .map(q => q.id)).toEqual([]);
  });
});

// A member's likeness is held round by its face (the owner, 4 December: "Please be sure party member's portraits are
// aligned with their containers"; OR-7412): for every portrait of a calling and people the company can be drawn by, the
// frame is covered whole (the origin it is drawn larger about lies within it) and the face comes within a sixth of its
// middle; an old master's painting, held at its focus, the same.
describe('a likeness held round by its face', () => {
  const portraits = (pcs as { portraits: { id: string; medium: string; at: number[] }[] }).portraits;
  const off = (f: [number, number]) => Math.max(Math.abs(f[0] - 0.5), Math.abs(f[1] - 0.5));
  const within = (origin: string) => origin.split(' ').map(parseFloat).every(v => v >= 0 && v <= 100);
  it('covers its frame and brings every portrait\'s face near its middle', () => {
    const frames = portraits.map(p => ({ id: p.id, frame: LikenessFrames.of({ face: { id: p.id, src: p.medium,
      medium: p.medium, at: [p.at[0]!, p.at[1]!] } })! }));
    expect(frames.filter(f => !within(f.frame.origin)).map(f => f.id)).toEqual([]);
    expect(frames.filter(f => off(f.frame.face) > 1 / 6).map(f => `${f.id} ${f.frame.face.join(',')}`)).toEqual([]);
  });
  it('holds an old master\'s painting by its focus, near the middle however high the face', () => {
    for (const focus of [18, 30, 45]) {
      const f = LikenessFrames.of({ portrait: { src: 'paintings/abbess.webp', large: '', focus, across: 50 } })!;
      expect([within(f.origin), off(f.face) <= 1 / 6]).toEqual([true, true]);
    }
  });
});
