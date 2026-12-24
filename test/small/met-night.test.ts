import { describe, expect, it } from 'bun:test';
import type { Life } from '../../scripts/census/met';
import type { Fought } from '../../scripts/census/met-fights';
import { MetNight } from '../../scripts/census/met-night';

// What led lives meet, read every night (OR-11102): the reading of lives already walked; the walk itself is the
// nightly's own job, minutes long.
class Lives {
  static of(life: string, over: Partial<Life>): Life {
    return { life, moves: 100, foes: [], things: [], places: 10, back: 0, sites: ['region__s1'], deeds: {}, known: [],
      field: [], cast: [], fieldCast: [], asked: {}, fights: [], ...over };
  }
  static fight(foe: string, danger: string, cost: number, over: Partial<Fought> = {}): Fought {
    return { move: 1, place: 'region__s1_ud', ground: 'site', foes: [foe], danger, cost, outcome: 'fighters elimination', ...over };
  }
  static readonly three = [
    this.of('a mage', { foes: ['wolf'], things: ['rope', 'torch'], back: 30, deeds: { go: 60 }, known: ['cure', 'light'],
      cast: ['cure'], fieldCast: ['cure', 'light'], asked: { lore: 2 },
      fights: [this.fight('rat', 'slight', 0), this.fight('wolf', 'grave', 40, { ground: 'open', night: true })] }),
    this.of('a warrior', { foes: ['wolf', 'beetle'], things: ['torch'], back: 10, deeds: { go: 40 }, asked: { lore: 1, stealth: 1 },
      fights: [this.fight('beetle', 'fair', 20)], fell: true }),
    this.of('a thief', { foes: ['wolf', 'beetle', 'troll'], things: ['torch', 'rope', 'candle'], back: 20, deeds: { go: 50 },
      fights: [this.fight('troll', 'hard', 30), this.fight('rat', 'slight', 4)] })];
}
describe('what led lives meet, read every night', () => {
  it('counts the kinds a middling life meets, the kinds any did, and what of its acts was walking', () => {
    expect(MetNight.read(Lives.three)).toEqual({ fights: 1, 'fight cost': 25, 'fights beyond': 25,
      foes: 2, 'foes all': 3, things: 2, 'things all': 3, sites: 1,
      'spells known': 0, 'spells cast': 0, 'spells cast all': 2, walked: 50, 'crossed again': 20, 'ran out': 0, fell: 1 });
    expect(MetNight.asked(Lives.three)).toEqual([['lore', 3], ['stealth', 1]]);
  });
  it('tells a life\'s fights, but none easily won that cost nothing', () => {
    expect(Lives.three.map(l => MetNight.told(l))).toEqual(['1 fights, wolf (open, night, grave, 40%)',
      '1 fights, beetle (site, fair, 20%); fell', '2 fights, troll (site, hard, 30%); rat (site, slight, 4%)']);
  });
  it('fails a night on which lives meet fewer kinds or walk more, by more than a tenth, and names which', () => {
    const now = MetNight.read(Lives.three);
    expect(MetNight.short(now, now)).toEqual([]);
    expect(MetNight.short(now, { ...now, 'things all': 9, walked: 40 })).toEqual(['things all: 3, kept 9',
      'walked: 50, kept 40']);
    expect(MetNight.ledger(now)['met.walked']).toEqual({ direction: 'min', value: 50 });
    expect(MetNight.ledger(now)['met.foes']).toEqual({ direction: 'max', value: 2 });
  });
  it('names what is placed in the world and met by none of them', () => {
    const { things } = MetNight.unmet(Lives.three);
    expect(things.length).toBeGreaterThan(100);
    expect(things).not.toContain('torch');
  });
});
