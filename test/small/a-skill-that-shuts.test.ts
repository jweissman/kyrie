import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { PlayerFrame } from '../../src/presentation/player-frame';
import { SkillReading } from '../../src/presentation/skill-reading';

// What a skill the company lacks would open is told whatever another skill they lack would shut (OR-11193; the review
// of 24 December). A song in a church is anybody's to sing who can sing and is no priest (Gosse's company has it so),
// and beside it is an office for a priest: read as if they had both at once, the song had been gone, and only the
// office was told of.
describe('what a missing skill would open', () => {
  it('is told where another skill, missing too, would shut it', async () => {
    const t = await Tiny.start(`
  Place nave "the nave" is room at 0, 0.
  Company party "You" of 1 at nave.
  Relation sung(). Relation said().
  Action song "Sing the couplet as a song" at nave { Requires capable(actor, performance) and not capable(actor, rites)
    and not sung(). On success { Assert sung(). } Result "The rag stops.". }
  Action office "Say the office" at nave { Requires capable(actor, rites) and not said(). On success { Assert said(). }
    Result "It is said.". }
  Action hum "Hum it, not knowing the tune" at nave { Requires not capable(actor, performance) and not sung().
    On success { Assert sung(). } Result "It is hummed.". }
  Goal false.`, { horizon: ['inhabitants'], party: [{ name: 'Aud', raceId: 'human', classId: 'warrior' }] as never });
    const told = SkillReading.read(t.campaign).wanting.map(w => [w.choice.name, w.skill]).sort();
    expect(told).toEqual([['Say the office', 'rites'], ['Sing the couplet as a song', 'performance']]);
    expect(PlayerFrame.of(t.campaign).rows.map(r => r.choice.name)).toContain('Hum it, not knowing the tune');
  });
});
