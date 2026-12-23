import { describe, expect, it } from 'bun:test';
import { DangerSense } from '../../src/presentation/danger-sense';
import { ReckonSample } from '../../src/presentation/reckon-sample';
import type { Creature } from '../../src/creature';

// A forecast says its doubt and what the foe can do (OR-10020; the careful reader's second run, P64-89): "Gytha
// reckons you would likely beat Captain Morrow" over a fight the company won seven times in ten as it stood (Gytha at
// 9 of 12, her shortbow), with Morrow's Second Wind bringing back near half his strength in each; the company fled.
// Likely only at three in four or better; under it, the doubt is said, and a foe who heals in the fight is said to.
// The reckoning's words from what its fights played say (judge), no world.
const someone = (id: string, name: string, raceId = 'human') =>
  ({ id, name, raceId, base: { level: 1 }, state: { experience: 0, hp: 10 } }) as unknown as Creature;
const ours = [someone('gytha', 'Gytha'), someone('wenna', 'Wenna Hale'), someone('aled', 'Aled Hale')];
const morrow = [someone('captain', 'Captain Morrow, a sell-sword captain')];
const fight = (odds: number, mended = 0) => ({ odds, fallen: 0.4, hurt: 0.3, worst: 0.6, harmed: false, sure: false,
  mortal: false, blunted: 0, hurtBy: [], mended });
const judged = (f: ReturnType<typeof fight>) => (DangerSense as unknown as {
  judge(f: unknown, ours: Creature[], foes: Creature[]): { danger: string; text: string } }).judge(f, ours, morrow);
describe('a hard fight\'s forecast', () => {
  it('says likely only at three in four or better, and its doubt under that', () => {
    expect(judged(fight(0.83)).text).toMatch(/would likely beat Captain Morrow/);
    const doubted = judged(fight(0.69));
    expect(doubted.danger).toBe('hard');
    expect(doubted.text).not.toMatch(/likely/);
    expect(doubted.text).toMatch(/could beat Captain Morrow, but it could go against you/);
    // The word turns on a line the reckoning is played clear of, so it does not turn on the dice.
    expect(ReckonSample.lines).toContain(DangerSense.likely);
  });
  it('says a foe who wins back a quarter of his strength in the fight can heal in it', () => {
    expect(judged(fight(0.83, 0.44)).text).toMatch(/Captain Morrow can heal in the fight\./);
    expect(judged(fight(0.83, 0.1)).text).not.toMatch(/heal/);
    // Of a fight already said to be lost, nothing more.
    expect(judged(fight(0.3, 0.44)).text).not.toMatch(/heal/);
  });
  it('says you could fall by what fights won take, not by the one in two dozen that went worst (DR-367)', () => {
    expect(ReckonSample.worst([...Array<number>(47).fill(0.2), 1])).toBe(0.2);
    expect(ReckonSample.worst([...Array<number>(44).fill(0.2), 1, 1, 1, 1])).toBe(1);
    expect([ReckonSample.worst([0.2, 0.9]), ReckonSample.worst([])]).toEqual([0.9, 0]);
  });
});
