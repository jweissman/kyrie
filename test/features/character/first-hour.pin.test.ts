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
// captain in a side recess (34 moves: the warrior fights him there); the thief and the monk to the recess's threshold
// (24), since the captain's parley, led in gold at an even chance, kills either at the next move when it fails
// (OR-2091).
const made = (calling: string, moves: number) => FirstHour.walk(calling, moves);
const begun = (h: Awaited<ReturnType<typeof made>>) => {
  expect(h.asked.filter(id => id === 'you' || id === 'perk')).toEqual([]);
  expect(h.callings).toEqual(['warrior', 'mage', 'thief', 'ranger', 'monk']);
  expect(h.stair).not.toBeNull();
  expect(h.stair!).toBeLessThanOrEqual(12);
  expect(h.standing).toBe(true);
};
describe('Character › Each calling\'s first hour', () => {
  it('as a warrior: down under the stones, sweeping and cleaving', async () => {
    const h = await made('warrior', 34);
    begun(h);
    expect(['sweep', 'cleave', 'second_wind'].some(a => h.used.has(a))).toBe(true);
  }, 60000);
  it('as a mage: down under the stones, with Light to see by', async () => {
    const h = await made('mage', 34);
    begun(h);
    expect([...h.offered].some(l => /use Light on|cast Light on/.test(l))).toBe(true);
  }, 60000);
  it('as a thief: down under the stones, still standing', async () => {
    begun(await made('thief', 24));
  }, 60000);
  it('as a monk: down under the stones, in flurries and kicks', async () => {
    const h = await made('monk', 34);
    begun(h);
    expect(['flurry_of_blows', 'roundhouse'].some(a => h.used.has(a))).toBe(true);
  }, 60000);
  // The ranger, offered since the owner's six figures (29 November), to the recess's threshold as the thief.
  it('as a ranger: down under the stones, still standing', async () => {
    begun(await made('ranger', 24));
  }, 60000);
});
