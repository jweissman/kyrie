import { describe, expect, it } from 'bun:test';
import { Readied } from '../../src/presentation/readied';
import type { Mark, Promoted, Why } from '../../src/presentation/glance-types';
import type { Candidate } from '../../src/presentation/promotion';

// What comes before a hard fight ahead (OR-11151, DR-397): of rows as the page leads them, by their own marks.
const row = (label: string, why: Why, o: Partial<Promoted> = {}): Promoted =>
  ({ choice: label, label, why, facets: [], tier: 1, aspects: [], marks: [], ...o });
const fight = (danger: 'slight' | 'fair' | 'hard'): Mark[] =>
  [{ kind: 'fight', said: danger, danger, ...danger === 'hard' ? { ask: true as const } : {} } as Mark];
const led = (...acts: Promoted[]) => Readied.led(acts).map(a => a.label);
describe('a hard fight ahead', () => {
  const stair = row('Down to the foot of the stair', 'opened', { exit: 'stair', marks: fight('hard') });
  const beetles = row('Attack the beetles', 'danger', { marks: fight('slight') });
  const dagger = row('Look at a broken dagger', 'spoils'), hall = row('To the mourners\' hall', 'deeper', { exit: 'hall' });
  it('is led to after a fight here that should be won, or else another way on with none', () => {
    expect(led(stair, dagger, hall, beetles)).toEqual([beetles, stair, dagger, hall].map(a => a.label));
    expect(led(stair, dagger, hall)).toEqual([hall, stair, dagger].map(a => a.label));
  });
  it('is led to as it was where nothing here makes ready for it', () => {
    const glyph = row('To the adit, by the glyph', 'unvisited', { exit: 'adit',
      marks: [{ kind: 'trap', said: 'It could kill.', ask: true } as Mark] });
    expect(led(stair, dagger, glyph)).toEqual([stair, dagger, glyph].map(a => a.label));
    const captain = row('Attack the captain', 'danger', { marks: fight('hard') });
    const back = row('Back to the forecourt', 'out', { exit: 'out' });
    expect(led(stair, dagger, captain, back)).toEqual([stair, dagger, captain, back].map(a => a.label));
  });
  it('comes after a ward the page would have raised, and so does the aim\'s own way on (OR-11120)', () => {
    const ward = row('Cast Mage Armor', 'ward'), gold = { ...hall, continues: true as const };
    expect(led(gold, dagger, ward)).toEqual([ward, gold, dagger].map(a => a.label));
    expect(led(dagger, gold, ward)).toEqual([dagger, gold, ward].map(a => a.label));
  });
  it('that somebody could fall in, led here, comes after a ward on the page beside it (OR-13075)', () => {
    const ward = row('Cast Mage Armor', 'ward'), gold = { ...hall, continues: true as const };
    const bats = row('Attack the bats', 'danger', { marks: [{ ...fight('hard')[0]!, ask: undefined } as unknown as Mark] });
    expect(led(bats, gold, ward)).toEqual([ward, bats, gold].map(a => a.label));
    expect(led(gold, bats, ward)).toEqual([ward, bats, gold].map(a => a.label));
    expect(led(gold, beetles, ward)).toEqual([beetles, gold, ward].map(a => a.label));
  });
  it('moves nothing where the first row is no way, or no such fight', () => {
    const fair = { ...stair, marks: fight('fair') };
    for (const first of [fair, dagger]) { expect(led(first, hall, beetles)[0]).toBe(first.label); }
  });
  it('a danger that should be won is dealt with before the aim\'s way goes on past it (OR-11334)', () => {
    const gold = { ...hall, continues: true as const }, look = row('Look at the wall', 'advance', { continues: true });
    for (const first of [gold, look]) {
      expect(led(first, dagger, beetles)).toEqual([beetles, first, dagger].map(a => a.label));
    }
    // Not one that could be lost; nor before a talk of the aim's, the way back, or a bed.
    const captain = row('Attack the captain', 'danger', { marks: fight('hard') });
    expect(led(gold, dagger, captain)[0]).toBe(gold.label);
    const talk = row('Talk to the delver', 'named', { continues: true });
    expect(Readied.led([talk, beetles], [{ choice: talk.choice, kind: 'talk', marks: [] } as unknown as Candidate])[0])
      .toBe(talk);
    const others = [
      row('Out to the green', 'retreat', { continues: true, exit: 'out' }),
      row('To the inn', 'night', { continues: true, exit: 'inn' })];
    for (const first of others) { expect(led(first, dagger, beetles)[0]).toBe(first.label); }
  });
  it('and a snare across the way after what is safe to do at it, or else another way with none', () => {
    const snare: Mark[] = [{ kind: 'trap', said: 'About 7 harm to whoever goes first.', ask: true } as Mark];
    const glyph = row('To the adit: risk the glyph', 'unvisited', { exit: 'adit', marks: snare });
    const act = (label: string, does: string, o: Partial<Candidate> = {}): Candidate =>
      ({ choice: label, label, command: `${does}(glyph)`, does, exit: 'adit', kind: 'way', whys: [], order: 1, marks: [], ...o }) as Candidate;
    const risk = act(glyph.label, 'risk', { marks: snare }), look = act('Look closely at the glyph', 'look_closely');
    const at = (...cands: Candidate[]) => Readied.led([glyph, hall], cands).map(a => a.label);
    expect(at(risk, look)).toEqual([look, glyph, hall].map(a => a.label));
    expect(at(risk, { ...look, spent: true })).toEqual([hall, glyph].map(a => a.label));
    expect(at(risk, { ...look, spent: true }, act('Unsay the glyph', 'change_thing'))[0]).toBe('Unsay the glyph');
    // And where the way first led has the fight, the look at the snare on the other before either.
    expect(Readied.led([stair, glyph], [risk, look]).map(a => a.label)).toEqual([look, stair, glyph].map(a => a.label));
  });
});
