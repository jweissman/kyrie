import { describe, expect, it } from 'bun:test';
import { EngineHost } from '../../web/engine/engine-host';
import { Fold } from '../../src/presentation/fold';
import { Emphasis } from '../../src/presentation/emphasis';
import type { Tiny } from '../support/tiny';
import { MillAlone } from '../support/mill-alone';

// Every Atlas colour is first met in the mill, one at a time, on a row that means it (DR-390, OR-8429): gold on the
// dark's one way to a light, blue on a word worth asking, red on black water, then on the roped steps from either end
// of them, green on the silver dug up and violet on the stone mouth in the pen. None is declared in the script: each is
// the engine's reading of what the act does (DR-009), the bell-weight's of a hazard on the way in plain sight.
class Page {
  // The rows the page draws, each with its colour.
  static drawn(t: Tiny): Record<string, string | undefined> {
    const place = new EngineHost(() => undefined).adopt(t.journey.session).question!.place!;
    return Object.fromEntries(place.rows.map(r => [r.label, Fold.mark(place.marks[r.id] ?? [], true)?.tone]));
  }
  static tones(t: Tiny): string[] {
    return [...new Set(Object.values(this.drawn(t)).flatMap(x => x ? [x] : []))].sort();
  }
  static tone(t: Tiny, row: RegExp): string | undefined {
    const drawn = Object.entries(this.drawn(t)).filter(([label]) => row.test(label));
    expect({ row, drawn: this.drawn(t), found: drawn.length }).toMatchObject({ found: 1 });
    return drawn[0]![1];
  }
}

describe('the colours met in the mill', () => {
  it('begins with gold alone, then blue, then red', async () => {
    const t = await MillAlone.start();
    expect(Page.tones(t)).toEqual(['gold']);
    expect(Page.tone(t, /^Turn your back/)).toBe('gold');
    await t.play('Turn your back');
    expect(Page.tones(t)).toEqual(['blue', 'gold']);
    expect(Page.tone(t, /^Talk to Wenna/)).toBe('blue');
    t.journey.roll('pass');
    await t.play('Strike a match', 'Say nothing', 'Take his word');
    expect(Page.tone(t, /^Swim the drain/)).toBe('red');
  });
  it('is red on the roped steps from below and from above, in the engine\'s own reading of them', async () => {
    const t = await MillAlone.freed(), roped = /risk the bell-rope/;
    await t.play('To the wheel cellar');
    expect(Page.tone(t, roped)).toBe('red');
    await t.play('Up to the grinding floor', 'To the mill yard');
    expect(Page.tone(t, roped)).toBe('red');
  }, 20_000);
  it('is violet on the stone mouth, and green on the silver', async () => {
    const t = await MillAlone.freed();
    await t.play('To the wet pen');
    expect(Page.tone(t, /^Clear the weed off the stone mouth/)).toBe('violet');
    // The wonder is told as it is seen, and never the face under the weed before it is cleared.
    expect(t.journey.seen()).not.toContain('A stone face');
    await t.play('Clear the weed');
    expect(t.journey.latest).toContain('A stone face, older than the mill.');
    await t.play('To the wheel-pit', 'To the wheel cellar', 'Up to the grinding floor', 'To the sack loft', 'To the sluice bank',
      'Wind the sluice shut', 'To the wheel-pit');
    for (let n = 0; n < 12 && t.journey.offers('Attack'); n++) { await t.play('Attack'); }
    await t.play('Lift the loose flag');
    expect(Page.tone(t, /the toll-silver/)).toBe('green');
  }, 20_000);
  it('leaves no colour of the Atlas unmet', () => {
    expect(new Set(Object.values(Emphasis.tones))).toEqual(new Set(['gold', 'blue', 'red', 'green', 'violet']));
  });
});
