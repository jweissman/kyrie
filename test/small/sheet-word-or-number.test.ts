import { describe, expect, it } from 'bun:test';
import pcs from '../../data/paintings/pcs.json';
import { Tiny } from '../support/tiny';
import { LikenessFrames } from '../../src/presentation/likeness-frame';

// The character page says each quality by its word or by its number, never both (the owner, 3 December: "We
// shouldn't present both the eco-humanized description of the attribute and the number here. Maybe there's a more
// advanced version of the character sheet you get at act II along with the map"; OR-7410): the engine's sheet as every
// client draws it (QualityRow.said: the page's values, the Spectrum's statbox) says its graded word until the figures
// are earned at act II (Earned's the_figures), its score and what a check on it adds after, and the word no longer.
const rooms = 'Place yard "the yard" is room at 0, 0 outdoors. Company party "You" of 1 at yard.';
const company = (level: number) => Tiny.start(rooms, { horizon: [], party: [{ name: 'Wenna', raceId: 'human',
  classId: 'warrior', level, backgroundId: 'soldier' }] });

describe('a quality said by its word or by its number', () => {
  it('says each by its graded word alone on the ordinary sheet, no figure in it', async () => {
    const sheet = (await company(1)).screen.party[0]!.sheet!;
    expect(sheet.figures).toBe(false);
    expect(sheet.qualities.map(q => q.said)).toEqual(sheet.qualities.map(q => q.word));
    expect(sheet.qualities.filter(q => /\d/.test(q.said)).map(q => q.id)).toEqual([]);
  });
  it('says each by its score and what a check on it adds once the figures are earned, the word no longer', async () => {
    const sheet = (await company(4)).screen.party[0]!.sheet!;
    expect(sheet.figures).toBe(true);
    expect(sheet.qualities.map(q => q.said)).toEqual(sheet.qualities.map(q =>
      `${q.score} · ${q.check >= 0 ? '+' : '−'}${Math.abs(q.check)}`));
    expect(sheet.qualities.filter(q => q.said.includes(q.word)).map(q => q.id)).toEqual([]);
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
