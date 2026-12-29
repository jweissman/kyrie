import { describe, expect, it } from 'bun:test';
import { LoopCensus, type LoopLife } from '../../scripts/census/loop';

// Whether the bare loop closes, read every night (DR-508): the reading of lives already walked; the walk is the
// nightly's own job (LoopWalk).
class Walked {
  static one(over: Partial<LoopLife>): LoopLife {
    return { life: 's0 warrior', presses: 60, uses: { does: 20, turns: 4, talks: 12, leaves: 3, goes: 21 },
      stages: { down: 12, fight: 14, home: 40, served: 44, again: 60 },
      needs: { met: ['sale', 'mending'], unmet: ['rest'] }, ...over };
  }
  static readonly lives: LoopLife[] = [this.one({}), this.one({ life: 's0 mage', stages: { down: 10, home: 30, served: 31, again: 40 } }),
    this.one({ life: 's4 thief', stages: { down: 9, fight: 12 }, ended: 'fell at the_hall' }),
    this.one({ life: 'kite mage', stages: { down: 9 }, ended: 'led nowhere at the_mouth: ' }),
    this.one({ life: 's0 warrior', read: true, stages: { down: 90, home: 150 }, ended: 'presses' })];
}
describe('whether the loop closes, read every night', () => {
  it('counts the lives that went down again, and the presses of a middling one of them, reading ones apart', () => {
    expect(LoopCensus.read(Walked.lives)).toEqual({ closed: 50, presses: 50, homecoming: 15, 'read closed': 0,
      'read presses': 600, turning: 7, nowhere: 1, unmet: 33, 'to company': 600, 'to down': 90, 'to fight': 600,
      'to prize': 600, 'to full': 600 });
  });
  it('fails a night on which fewer close, by more than a tenth, or one more is led nowhere, and says where each ended', () => {
    const now = LoopCensus.read(Walked.lives);
    expect(LoopCensus.short(now, now)).toEqual([]);
    expect(LoopCensus.short(now, { ...now, closed: 60, nowhere: 0 })).toEqual(['closed: 50, kept 60', 'nowhere: 1, kept 0']);
    const table = LoopCensus.table(Walked.lives, now, now);
    expect(table).toContain('| s4 thief |  | 9 | 12 |  |  |  |  |  | 4 | 3 | rest | fell at the_hall |');
    // And the opening's milestones beside their budget (DR-510): 600 presses where a middle life never came to one.
    expect(table).toContain('| company | 10 | 600 | 4 of 4 | 600 | 1 of 1 |');
    expect(table).toContain('| down | 20 | 9.5 | 0 of 4 | 90 | 0 of 1 |');
  });
  it('names beside what a life still wants whatever would have paid it and is counted as no debt', () => {
    const offered = Walked.one({ needs: { met: ['sale'], unmet: ['owed'], offers: ['howe__hirer_sign'] } });
    const now = LoopCensus.read([offered]);
    expect(now.unmet).toBe(50);
    expect(LoopCensus.table([offered], now, now)).toContain('| owed, (on offer: howe__hirer_sign) |');
  });
  it('fails a night on which whoever looks about comes later to a milestone of the opening (DR-529)', () => {
    const now = LoopCensus.read(Walked.lives);
    expect(LoopCensus.short(now, { ...now, 'to down': 60 })).toEqual(['to down: 90, kept 60']);
  });
  it('gives every country its lives: the site\'s four led and read, the others led', () => {
    expect(LoopCensus.lives('talirawe')).toEqual(['talirawe:warrior', 'talirawe:warrior:read', 'talirawe:cleric', 'talirawe:cleric:read']);
    expect(LoopCensus.lives('kite')).toEqual(['kite:warrior', 'kite:cleric']);
  });
});
