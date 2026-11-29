import { describe, expect, it } from 'bun:test';
import { FirstHour } from '../../support/first-hour';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › Each calling's first hour (the owner, 28
// November, "really dialing things back … make sure the game is interesting and plays on this basis"; register
// OR-2090). On the reference seed, a life made by the engine's own creation as each of the core's callings (no
// ancestry asked and no perk; the reason for coming the world's own) and followed by the page's leads alone: it stands
// at the stair under the fallen stones within the dozen moves every reason holds to (World › Every life finds the
// deep), and is still standing through the town, the old woods and the barrow's first rooms. In its fights the warrior
// sweeps and cleaves, and the monk strikes in flurries and kicks round; the mage is offered Light in the dark. What
// each alone can do with the barrow's locks, traps and dark is pinned in a fragment beside this one (the thief's, the
// monk's, the mage's and the warrior's first hours). The warrior and the mage are walked on through the robbers'
// captain in a side recess (34 moves: the warrior fights him there; 40 for the warrior since the page also leads a hand
// at the fire in Trader 2's house, the arcana's table, on the way: OR-2582). The thief and the monk, for whom the
// captain's parley failed is a fight that could end them, are walked forty moves with any words to a band the page
// leads with made to fail: the page had led them into her parley at an even chance, and failed, she killed either at
// one blow (OR-2091). Now it leads the way back from her, the parley there to be chosen, said to be a fight if it fails
// (Conflict › Words that could cost a life).
const made = (calling: string, moves: number, failing = false) => FirstHour.walk(calling, moves, failing);
// Never led into words to a band at odds below likely (the page's lead, by its words).
const unled = (h: Awaited<ReturnType<typeof made>>) => h.log
  .filter(l => /\] (Ask .+ to let you by|Warn .+ off|Tell .+ you are after)/.test(l) && !/ · (sure|likely)\b/.test(l));
const begun = (h: Awaited<ReturnType<typeof made>>) => {
  expect(h.asked.filter(id => id === 'you' || id === 'perk')).toEqual([]);
  expect(h.callings).toEqual(['warrior', 'mage', 'thief', 'ranger', 'monk', 'mystic']);
  expect(h.stair).not.toBeNull();
  expect(h.stair!).toBeLessThanOrEqual(12);
  expect(h.standing).toBe(true);
  // The barrow is named as it is seen, never "the old dead" as a place one goes into (OR-2760).
  expect([...h.offered].filter(l => /\bthe old dead\b/.test(l))).toEqual([]);
};
describe('Character › Each calling\'s first hour', () => {
  it('as a warrior: down under the stones, sweeping and cleaving', async () => {
    const h = await made('warrior', 40);
    begun(h);
    expect(['sweep', 'cleave', 'second_wind'].some(a => h.used.has(a))).toBe(true);
  }, 60000);
  it('as a mage: down under the stones, with Light to see by', async () => {
    const h = await made('mage', 34);
    begun(h);
    expect([...h.offered].some(l => /use Light on|cast Light on/.test(l))).toBe(true);
  }, 60000);
  it('as a thief: down under the stones, still standing, never led into words that could cost her life', async () => {
    const h = await made('thief', 40, true);
    begun(h);
    expect(unled(h)).toEqual([]);
  }, 60000);
  it('as a monk: down under the stones, in flurries and kicks', async () => {
    const h = await made('monk', 40, true);
    begun(h);
    expect(unled(h)).toEqual([]);
    expect(['flurry_of_blows', 'roundhouse'].some(a => h.used.has(a))).toBe(true);
  }, 60000);
  // The ranger, offered since the owner's six figures (29 November), to the recess's threshold as the thief.
  it('as a ranger: down under the stones, still standing', async () => {
    begun(await made('ranger', 24));
  }, 60000);
  // The mystic (OR-2440), its way drawn as a life set out at once draws it: down under the stones and still standing,
  // its mind thrust in its fights, and its points never below none nor above their most (test/support/first-hour).
  it('as a mystic: down under the stones, thrusting with the mind', async () => {
    const h = await made('mystic', 34);
    begun(h);
    expect(h.used.has('mind_thrust')).toBe(true);
    expect(h.points.every(([n, most]) => n >= 0 && n <= most)).toBe(true);
  }, 60000);
});
