import { describe, expect, it } from 'bun:test';
import { type Life, Met } from '../../scripts/census/met';
import { MetNight } from '../../scripts/census/met-night';
import { Tiny } from '../support/tiny';

// What led lives meet, read every night (OR-11102): the reading of lives already walked; the walk itself is the
// nightly's own job, minutes long.
class Lives {
  static of(life: string, over: Partial<Life>): Life {
    return { life, moves: 100, foes: [], things: [], places: 10, back: 0, sites: ['region__s1'], deeds: {}, known: [],
      field: [], cast: [], fieldCast: [], asked: {}, crossed: {}, trail: [], ...over };
  }
  static readonly three = [
    this.of('a mage', { foes: ['wolf'], things: ['rope', 'torch'], back: 30, deeds: { go: 60 }, known: ['cure', 'light'],
      cast: ['cure'], fieldCast: ['cure', 'light'], asked: { lore: 2 } }),
    this.of('a warrior', { foes: ['wolf', 'beetle'], things: ['torch'], back: 10, deeds: { go: 40 },
      crossed: { out: 10 }, asked: { lore: 1, stealth: 1 }, fell: true }),
    this.of('a thief', { foes: ['wolf', 'beetle', 'troll'], things: ['torch', 'rope', 'candle'], back: 20, deeds: { go: 50 },
      crossed: { 'advance gold': 12, out: 8 } })];
}
describe('what led lives meet, read every night', () => {
  it('counts the kinds a middling life meets, the kinds any did, and what of its acts was walking', () => {
    expect(MetNight.read(Lives.three)).toEqual({ foes: 2, 'foes all': 3, things: 2, 'things all': 3, sites: 1,
      'spells known': 0, 'spells cast': 0, 'spells cast all': 2, walked: 50, 'crossed again': 20, 'ran out': 0, fell: 1 });
    expect(MetNight.asked(Lives.three)).toEqual([['lore', 3], ['stealth', 1]]);
  });
  it('fails a night on which lives meet fewer kinds or walk more, by more than a tenth, and names which', () => {
    const now = MetNight.read(Lives.three);
    expect(MetNight.short(now, now)).toEqual([]);
    expect(MetNight.short(now, { ...now, 'things all': 9, walked: 40 })).toEqual(['things all: 3, kept 9',
      'walked: 50, kept 40']);
    expect(MetNight.ledger(now)['met.walked']).toEqual({ direction: 'min', value: 50 });
    expect(MetNight.ledger(now)['met.foes']).toEqual({ direction: 'max', value: 2 });
  });
  // Sixteen lives crossed their own ground more by a third in a day, and nothing said what had led them back.
  it('says what the page led them back over their own ground by, most first, and each life by itself', () => {
    expect(MetNight.crossed(Lives.three)).toEqual([['out', 18], ['advance gold', 12]]);
    const now = MetNight.read(Lives.three), said = MetNight.table(Lives.three, now, now);
    expect(said).toContain('Led back over their own ground by: out 18, advance gold 12.');
    expect(said).toContain('- a warrior: 100 moves, 10 in a hundred of them back, fell');
  });
  it('names what is placed in the world and met by none of them', () => {
    const { things } = MetNight.unmet(Lives.three);
    expect(things.length).toBeGreaterThan(100);
    expect(things).not.toContain('torch');
  });
  // What a life stood beside and did not fight (OR-11105): an animal seen in the open, a beast that warned it off.
  it('reads the kinds that stand where a life stands, a group by its members, people apart', async () => {
    const t = await Tiny.start(`
      Place stones "the fallen stones" is room at 0, 0 outdoors.
      Company party "You" of 1 at stones.
      Person beast "a rhinoceros" at stones { Role "a grey beast". Species rhino. Lair stones. }
      Person hinds "two hinds" at stones { Role "two hinds". Species deer. Numbers 2. Lair stones. }
      Person smith "Hob" at stones { Role "a smith". }
      Goal false.`, { horizon: ['inhabitants'] });
    expect(Met.beside(t.campaign, t.screen.people.map(p => p.id)).sort()).toEqual(['deer', 'deer', 'rhino']);
    expect(Met.beside(t.campaign, [])).toEqual([]);
  });
});
