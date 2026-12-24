import { describe, expect, it } from 'bun:test';
import { FirstHour } from '../../support/first-hour';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › Each calling's first hour (the owner, 28
// November, "really dialing things back … make sure the game is interesting and plays on this basis"; register
// OR-2090). On the reference seed, a life made by the engine's own creation as each of the core's callings (no
// ancestry asked, the perk asked last since 28 December, OR-153; the reason for coming the world's own) and followed by
// the page's leads alone: it stands at the stair under the fallen stones within the dozen moves every reason holds to
// (World › Every life finds the deep), and is still standing through the town, the old woods and the barrow's first
// rooms. In its fights the warrior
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
  expect([h.asked.includes('you'), h.asked.at(-1)]).toEqual([false, 'perk']);
  expect(h.callings).toEqual(['warrior', 'mage', 'thief', 'cleric', 'ranger', 'monk']);
  expect(h.stair, h.log.join('\n')).not.toBeNull();
  expect(h.stair!).toBeLessThanOrEqual(12);
  expect(h.standing).toBe(true);
  // The barrow is named as it is seen, never "the old dead" as a place one goes into (OR-2760).
  expect([...h.offered].filter(l => /\bthe old dead\b/.test(l))).toEqual([]);
};
describe('Character › Each calling\'s first hour', () => {
  // Sixty moves since OR-10361's keyed draw: the warrior's hour walks as the monk's had (above the monk), selling the
  // barrow's first finds in town at forty with no fight yet, and at sixty meets the back-stone's beetles.
  it('as a warrior: down under the stones, sweeping and cleaving', async () => {
    const h = await made('warrior', 60);
    begun(h);
    expect(['sweep', 'cleave', 'second_wind'].some(a => h.used.has(a))).toBe(true);
  }, 60000);
  it('as a mage: down under the stones, with Light to see by', async () => {
    const h = await made('mage', 34);
    begun(h);
    // Cast, or known and waiting on a rest: since she sets out with a blow to throw (28 December, OR-10937; her three
    // spells had been wards), her two slots are spent in the oubliette's yard before the walk begins.
    const light = /use Light on|cast Light on|prepare Light .+ ready after the next rest/;
    expect([...h.offered].some(l => light.test(l))).toBe(true);
  }, 60000);
  it('as a thief: down under the stones, still standing, never led into words that could cost her life', async () => {
    const h = await made('thief', 40, true);
    begun(h);
    expect(unled(h)).toEqual([]);
  }, 60000);
  // Sixty moves since 19 December (OR-8733): the oubliette's yard is talked round now where the gold leads, and the
  // monk comes out with Wenna, ten coin and no fight in it; at forty moves the hour sold the barrow's first finds in
  // town and had met no fight yet, at sixty it meets the robbers' camp and the back-stone's beetles.
  // Fifty since OR-10361's keyed draw: s0 redrawn, she fights in the halls by then, and at sixty the walk is past the
  // barrow's first rooms and three levels down, where two bands come along the passage to one fight (OR-10377).
  it('as a monk: down under the stones, in flurries and kicks', async () => {
    const h = await made('monk', 50, true);
    begun(h);
    expect(unled(h)).toEqual([]);
    expect(['flurry_of_blows', 'roundhouse'].some(a => h.used.has(a))).toBe(true);
  }, 60000);
  // The ranger, offered since the owner's six figures (29 November), to the recess's threshold as the thief.
  it('as a ranger: down under the stones, still standing', async () => {
    begun(await made('ranger', 24));
  }, 60000);
});
