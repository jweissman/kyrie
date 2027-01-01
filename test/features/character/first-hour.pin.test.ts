import { describe, expect, it, spyOn } from 'bun:test';
import { FirstHour, type Moves } from '../../support/first-hour';
import { PlaySession } from '../../../src/session/play-session';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › Each calling's first hour (the owner, 28
// November, "really dialing things back … make sure the game is interesting and plays on this basis"; register
// OR-2090). On the reference seed, a life made by the engine's own creation as each of the core's callings (no
// ancestry asked, the perk asked last since 28 December, OR-153; the reason for coming the world's own) and followed by
// the page's leads alone: it stands in the founder's vault under the village's church, whose broken wall opens on the
// deep, within a dozen moves, and by the end of its hour at the stair under the fallen stones, come to by that wall
// (DR-510, 28 December: until then the stair itself was the dozen moves', by the old woods), and is still standing
// through the village, the crypt and the barrow's first rooms. In its fights the monk strikes in flurries and kicks
// round; the mage is offered Light in the dark. What each alone can
// do with the barrow's locks, traps and dark is pinned in a fragment beside this one (the thief's, the
// monk's, the mage's and the warrior's first hours, the warrior's sweeping and cleaving in the last). The mage is
// walked on through the robbers' captain in a side recess (34 moves). The thief and the monk, for whom the captain's
// parley failed is a fight that could end them, are walked forty moves with any words to a band the page leads with
// made to fail: the page had led them into her parley at an even chance, and failed, she killed either at one blow
// (OR-2091). Now it leads the way back from her, the parley there to be chosen, said to be a fight if it fails
// (Conflict › Words that could cost a life).
// The thief and the ranger are pinned by the property, not by one life: walked in four countries, how many of the four
// stand. A life begun on the road into its first town (28 December, OR-10895) comes to the barrow alone, with none of
// the oubliette's fights behind it, and on s0 two robbers at the back-stone fell either of them. Over twenty-four led
// lives as many fall as before (four; five without the new beginnings), another here and another there: that any fall
// is OR-11007's, and the one allowed here comes down to none with it.
// The ranger is allowed two since 25 December (DR-424): a fight that should be won now leads, so a life at the first
// level fights more of them, and of fourteen led lives five fell in forty moves where about two had (s0 and s4 of these
// four), each in one fight reckoned at 96 in a hundred or better, or in the band that came at its noise (OR-11339).
const made = (calling: string, moves: Moves, failing = false, seed?: string) =>
  FirstHour.walk(calling, moves, failing, seed);
const countries = ['s0', 's1', 's4', 's7'], falls = 1, rangersFall = 2;
const walked = async (calling: string, moves: Moves, failing = false) => {
  const lives: [string, Awaited<ReturnType<typeof made>>][] = [];
  for (const seed of countries) { lives.push([seed, await made(calling, moves, failing, seed)]); }
  return lives;
};
const fallen = (lives: Awaited<ReturnType<typeof walked>>) =>
  lives.filter(([, h]) => !h.standing).map(([seed]) => seed);
// Never led into words to a band at odds below likely (the page's lead, by its words).
const unled = (h: Awaited<ReturnType<typeof made>>) => h.log
  .filter(l => /\] (Ask .+ to let you by|Warn .+ off|Tell .+ you are after)/.test(l) && !/ · (sure|likely)\b/.test(l));
const begun = (h: Awaited<ReturnType<typeof made>>) => { found(h); expect(h.standing).toBe(true); };
const found = (h: Awaited<ReturnType<typeof made>>) => {
  expect([h.asked.includes('you'), h.asked.at(-1)]).toEqual([false, 'perk']);
  expect(h.callings).toEqual(['warrior', 'mage', 'thief', 'cleric', 'ranger', 'monk']);
  expect(h.deep, h.log.join('\n')).not.toBeNull();
  expect(h.deep!).toBeLessThanOrEqual(12);
  expect(h.stair, h.log.join('\n')).not.toBeNull();
  // The barrow is named as it is seen, never "the old dead" as a place one goes into (OR-2760).
  expect([...h.offered].filter(l => /\bthe old dead\b/.test(l))).toEqual([]);
};
describe('Character › Each calling\'s first hour', () => {
  // Walked by the session alone: the host that made the life does nothing more beside it, or the fights it reckons
  // ahead for a reader, and the countries it draws, are paid for on every move of every walk here (OR-14283).
  it('is walked with nobody else at work on it', async () => {
    const beside = spyOn(PlaySession.prototype, 'spend');
    try {
      await FirstHour.walk('mage', 0);
      beside.mockClear();
      await Bun.sleep(1500);
      expect(beside.mock.calls.map(([spent]) => spent)).toEqual([]);
    } finally { beside.mockRestore(); }
  }, 60000);
  // Eighty moves in four countries, his own aim kept to: since an aim that waits leads on to the rest of its own site
  // (OR-11621), he fights his way through the first level of it and goes down to the second. On s0 the burned men at
  // the back-stone could fell one of the three who stand before them, and he is led off to other work (OR-11676); it
  // had been held to the king's grave there, by a reckoning that a candle turned (OR-11623). Each life is walked
  // until he stands on his second level, or its eighty moves are done, for the moves after it are the slowest
  // (OR-14283): that he stands is read there, and not of what befalls him further down. How he fights is held in the
  // fragment beside this one.
  it('as a warrior: by his own aim to the second level under the stones, in three countries of four', async () => {
    const levels = (places: readonly string[]) =>
      new Set(places.flatMap(p => /_ud_([a-z]+)_/.exec(p)?.[1] ?? [])).size;
    const lives = await walked('warrior', { most: 80, until: places => levels(places) >= 2 }, true);
    for (const [, h] of lives) { begun(h); }
    const gone = lives.map(([seed, h]) => `${seed}: ${levels(h.places)} in ${h.places.length}`);
    expect(lives.filter(([, h]) => levels(h.places) >= 2).length, gone.join(', ')).toBeGreaterThanOrEqual(3);
  }, 300000);
  it('as a mage: down under the stones, with Light to see by', async () => {
    const h = await made('mage', 34);
    begun(h);
    // Cast, or known and waiting on a rest: since she sets out with a blow to throw (28 December, OR-10937; her three
    // spells had been wards), her two slots may be spent before the dark is come to.
    const light = /use Light|cast Light|prepare Light .+ ready after the next rest/i;
    expect([...h.offered].some(l => light.test(l))).toBe(true);
  }, 60000);
  it('as a thief: down under the stones, never led into words that could cost her life, three of four standing', async () => {
    const lives = await walked('thief', 40, true);
    for (const [, h] of lives) { found(h); }
    expect(lives.flatMap(([seed, h]) => unled(h).map(l => `${seed}: ${l}`))).toEqual([]);
    // She meets such words (the goblins on s4): offered, and hers to choose. In one life of the four since a company is
    // led to the fights it should win, and past more of the bands it would have talked to (DR-397).
    expect(lives.filter(([, h]) => [...h.offered].some(l => FirstHour.words.test(l))).length).toBeGreaterThan(0);
    expect(fallen(lives).length, `fallen: ${fallen(lives).join(', ')}`).toBeLessThanOrEqual(falls);
  }, 240000);
  // Fifty moves in four countries, as the thief's and the ranger's are forty (24 December, OR-11018: a foe's blow lands
  // as often as the SRD says). How she fights is read of the lives that fight, a candle lit or a camp made no blow
  // (on s4 she meets no fight in the fifty, since a floor's coins are had before other work): nine hit points
  // are led into no band that could fell them, and since the levels are drawn with their worlds and held at their gates
  // (25 December, OR-11175, OR-11176) three of the four turn back from the first band they meet, to the town for hands.
  it('as a monk: down under the stones, in flurries and kicks, three of four standing', async () => {
    const lives = await walked('monk', 50, true);
    for (const [, h] of lives) { found(h); }
    expect(lives.flatMap(([seed, h]) => unled(h).map(l => `${seed}: ${l}`))).toEqual([]);
    const fought = lives.filter(([, h]) => [...h.used.keys()].some(x => !x.startsWith('item-') && x !== 'camp_recovery'));
    expect(fought.length).toBeGreaterThan(0);
    expect(fought.filter(([, h]) => !['flurry_of_blows', 'roundhouse'].some(x => h.used.has(x))).map(([seed]) => seed))
      .toEqual([]);
    expect(fallen(lives).length, `fallen: ${fallen(lives).join(', ')}`).toBeLessThanOrEqual(falls);
  }, 240000);
  // The ranger, offered since the owner's six figures (29 November), as far as the thief.
  it('as a ranger: down under the stones, two of four standing', async () => {
    const lives = await walked('ranger', 40);
    for (const [, h] of lives) { found(h); }
    expect(fallen(lives).length, `fallen: ${fallen(lives).join(', ')}`).toBeLessThanOrEqual(rangersFall);
  }, 240000);
});
