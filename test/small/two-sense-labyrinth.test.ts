import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// The Hologram Mage's labyrinth, its mechanism alone (OR-8573; the owner, 14 December: "only a light and sound mage
// working together can overcome it"): each wall lies to one sense and not the other. A wall that looks solid and gives
// back no echo is found by one who hears truly; a wall that sounds open and is stone, by one who sees truly. A company
// with both reaches the guru; one with a single sense is turned back where the other is wanted, and told why. The
// senses are the fragment's facts here; the light and sound spells give them later (OR-8334, OR-8348).
const kyr = (senses: string) => `
  Place hall "the hall of mirrors" is room at 0, 0.
  Place turning "the turning ways" is room at 1, 0.
  Place heart "the guru's chamber" is room at 2, 0.
  Company party "You" of 2 at hall.
  Entity hearing: fact "true hearing".
  Entity sight: fact "true sight".
  Relation attuned(member, entity).
  Relation found(entity).
  Entity mute_wall: fact "a wall that looks solid and gives back no echo".
  Entity singing_wall: fact "a wall that sounds like an opening and is stone".
  ${senses}
  Passage through_mute "through the wall that gives no echo" is door between hall and turning opening when found(mute_wall).
  Passage past_singing "the way the stone does not sing" is door between turning and heart opening when found(singing_wall).
  Action sound_walls(actor: group, who: member, site: place) "Sound the walls" at hall {
    Requires memberOf(who, actor) and attuned(who, hearing) and not found(mute_wall).
    On success { Assert found(mute_wall). } }
  Action glare_walls(actor: group, who: member, site: place) "Look hard at the walls" at turning {
    Requires memberOf(who, actor) and attuned(who, sight) and not found(singing_wall).
    On success { Assert found(singing_wall). } }
  Query sighted(c: group) means memberOf(?m, c) and attuned(?m, sight).
  Query hearing_true(c: group) means memberOf(?m, c) and attuned(?m, hearing).
  Observe lies_to_eye at hall when not found(mute_wall) and not hearing_true(party) "Every wall here looks whole. None of you has ears the walls cannot fool.".
  Observe lies_to_ear at turning when not found(singing_wall) and not sighted(party) "Every wall here sings like an opening. None of you has eyes the walls cannot fool.".
  Observe guru at heart when true "The guru stands where neither sight nor sound alone would put her.".
  Goal false.`;
const party = [{ name: 'Bram', raceId: 'human', classId: 'mage' }, { name: 'Ilse', raceId: 'human', classId: 'mage' }];
const hears = 'Initially Assert attuned(member_party_1, hearing).';
const sees = 'Initially Assert attuned(member_party_2, sight).';
type T = Awaited<ReturnType<typeof Tiny.start>>;
const take = async (t: T, act: RegExp) => {
  const c = t.journey.choices().find(x => act.test(x.command));
  if (!c) { throw new Error(`${act} is not offered at ${t.where()}`); }
  await t.perform(c.command);
};
describe('the two-sense labyrinth', () => {
  it('lets a company that hears and sees truly through both walls, to the guru', async () => {
    const t = await Tiny.start(kyr(`${hears} ${sees}`), { horizon: [], party });
    await take(t, /sound_walls/);
    await take(t, /through_mute/);
    await take(t, /glare_walls/);
    await take(t, /past_singing/);
    expect(t.where()).toBe('t__heart');
    expect(t.screen.observed.map(o => o.text)).toContain('The guru stands where neither sight nor sound alone would put her.');
  });
  it('turns back a company that only hears, told why', async () => {
    const t = await Tiny.start(kyr(hears), { horizon: [], party });
    await take(t, /sound_walls/);
    await take(t, /through_mute/);
    expect(t.journey.choices().map(c => c.command).filter(c => !/^wait/.test(c))).toEqual(['go(t__through_mute,t__hall)']);
    expect(t.screen.observed.map(o => o.text)).toContain('Every wall here sings like an opening. None of you has eyes the walls cannot fool.');
  });
  it('turns back a company that only sees at the first wall, told why', async () => {
    const t = await Tiny.start(kyr(sees), { horizon: [], party });
    expect(t.journey.choices().map(c => c.command).filter(c => !/^wait/.test(c))).toEqual([]);
    expect(t.screen.observed.map(o => o.text)).toContain('Every wall here looks whole. None of you has ears the walls cannot fool.');
  });
});
