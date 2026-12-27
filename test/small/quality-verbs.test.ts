import { describe, expect, it } from 'bun:test';
import { QualityBands } from '../../scripts/quality/bands';
import { SimplicityCensus, type Held } from '../../scripts/quality/simplicity-census';
import type { Choice } from '../../src/presentation/choice-list';

// The verbs a player is asked to hold, read of a page (DR-481, OR-12350): over all the pages of four first hours the
// count rose from 23 to 38 as the game had more in it, and no page asked more than it had.
describe('the verbs of one page', () => {
  const row = (label: string, more: Partial<Choice> = {}) => ({ id: label, label, ...more }) as Choice;
  const page = (at: string, ...labels: string[]) => ({ at, verbs: SimplicityCensus.asked(labels.map(l => row(l))) });
  it('counts each once, those a row unfolds to with it', () => {
    expect(SimplicityCensus.asked([row('Ask Hob about the mill'), row('Wenna: ask for a bed'), row('To the green',
      { tone: 'way' }), row('Explore…', { children: [row('Search the straw'), row('Down to the cellar', { tone: 'way' })] })]))
      .toEqual(['ask', 'go', 'explore', 'search']);
  });
  it('holds the most on any one and the middle one, and only says how many there are over them all', () => {
    const pages = [page('a', 'Ask', 'Buy'), page('b', 'Sell', 'Light', 'Take'), page('c', 'Rest')];
    const held: Held = { pages, verbs: new Map(pages.flatMap(p => p.verbs.map(v => [v, p.at]))), surfaces: new Map(),
      resources: new Map() };
    const r = SimplicityCensus.readings(held);
    expect([r.verbs.value, r.pageVerbs.value, r.pageVerbsMid.value]).toEqual([6, 3, 2]);
    expect(r.pageVerbs.note).toBe('at b: sell, light, take');
    expect(QualityBands.holds('verbs', 38, 23)).toBe(true);
    expect(QualityBands.holds('pageVerbs', 4, 3)).toBe(false);
    expect(QualityBands.holds('pageVerbsMid', 3, 2)).toBe(false);
  });
});
