import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ToldLines } from '../../src/presentation/told-lines';

// What a turn tells (the owner, 17 November: narration "should never cost more than 2-3 sentences in any case", and
// "we shouldn't redescribe something we've already said"; OR-69): an act's telling, three sentences at most, the rest
// held for a deliberate look with the dice; and something done where the company stands is told alone, the place it
// said on coming here held, not told again over it. A yard with a pump in it.
const yard = `
  Place yard "the yard" is room outdoors.
  Company party "You" of 1 at yard.
  Thing pump "the pump" at yard {
    State dry "A pump stands by the wall, its handle up. The yard is cobbled and swept. Hens pick at the gate.".
    State primed "The pump runs clear into the trough.".
    Change primed "Prime the pump" from dry to primed. }
  Goal false.`;

describe('what a turn tells', () => {
  it('says three sentences of an act at most: what came of it and what is said whole, description fills the rest', () => {
    const lines = [{ text: 'One. Two.', kind: 'telling' as const }, { text: 'Rolled 14.', kind: 'roll' as const },
      { text: 'Three. Four.', kind: 'telling' as const }, { text: 'You take the key.', kind: 'event' as const }];
    expect(ToldLines.said(lines).map(l => l.text)).toEqual(['One. Two.', 'You take the key.']);
    expect(ToldLines.said(lines, false, 2).map(l => l.text)).toEqual(['One. Two.', 'You take the key.']);
    expect(ToldLines.said([{ text: 'A. B. C. D.', kind: 'telling' as const }], false, 1).map(l => l.text))
      .toEqual(['A. B. C. D.']);
    expect(ToldLines.said(lines, true)).toEqual(lines);
    const said = [{ text: "'Not alone. Take someone with you.'", kind: 'speech' as const }, ...lines];
    expect(ToldLines.said(said).map(l => l.text)).toContain("'Not alone. Take someone with you.'");
    expect([ToldLines.more(lines), ToldLines.more(lines.slice(0, 1))]).toEqual([true, false]);
  });
  // A glyph unsaid with the eels at hand was told by how it was read alone, and not that it was made safe
  // (impatient-presser-v3-9, P28 and P70; OR-13054).
  it('keeps a sentence for the act\'s own words after how it was done, whatever else is told', () => {
    const how = { text: 'Emeny reads it slowly. It makes sense.', kind: 'telling' as const };
    const safe = { text: 'The glyph is made safe.', kind: 'telling' as const, source: 'act:change_thing' };
    const warned = { text: 'Stay, and in a few minutes the eels will be on you.', kind: 'event' as const };
    expect(ToldLines.said([how, safe, warned]).map(l => l.text)).toEqual(['Emeny reads it slowly.', safe.text, warned.text]);
    expect(ToldLines.said([how, safe]).map(l => l.text)).toEqual([how.text, safe.text]);
    expect(ToldLines.said([how, safe, warned, warned, warned]).map(l => l.text)).toContain(safe.text);
  });
  it('tells something done where the company stands alone, the place held', async () => {
    const t = await Tiny.start(yard, { horizon: ['probing'] });
    const placed = [...t.leaf.glanced!.situation, ...t.leaf.glanced!.presence];
    expect([placed.length > 0, t.leaf.glanced?.stayed]).toEqual([true, undefined]);
    await t.perform('change_thing(t__pump_primed)');
    expect([t.leaf.glanced?.situation, t.leaf.glanced?.presence, t.leaf.glanced?.stayed]).toEqual([[], [], true]);
    // What the act changed is told as what came of it, once (the pump runs clear), not as the place again.
    expect(t.leaf.exchange?.lines.map(l => l.text).join(' ')).toContain('The pump runs clear');
  });
});
