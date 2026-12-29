import { describe, expect, it } from 'bun:test';
import { KyrTemplates } from '../src/world/kyr-template';
import { Village } from '../src/world/village';
import { Tiny } from './support/tiny';

// The village's six places tell lives apart (OR-13433): each calling and each birth has something it alone is told of
// there, and the healer looks at another thing in each before she asks what brings it. A life of a town had been told
// apart by news its keepers gave by lot and by what a full purse could buy in its store, and a village has neither (the
// world gate's `differs`: 20 in the last town, 13 in the village). The lines are the village's own (village.kyrt's
// seen and look), over the places alone.
const t = 'oak', places = Village.places.map(p => `${t}_${p}`);
const seen = KyrTemplates.group(Village.template, 'seen', { t }, 'village sees');
const asking = KyrTemplates.group(Village.template, 'look', { t, w: 'below' }, 'village look');
const fragment = [
  ...places.map(p => `Place ${p} "the ${p.slice(4)}" is room.`),
  ...places.slice(1).map(p => `Passage ${p}_way "the way to the ${p.slice(4)}" is path between ${p} and ${places[0]}.`),
  'Place below "the stair" is room.',
  `Person ${t}_priest "Samwise" at ${t}_shrine { Role "a priest". Ancestry human. Peaceable. Pronouns he. }`,
  `Person ${t}_innkeeper "Finnan" at ${t}_taproom { Role "a herb-wife". Ancestry human. Peaceable. Pronouns she. }`,
  `Topic rain with ${t}_innkeeper "Ask Finnan about the rain" when true { Says "'Rain by dark,' says Finnan.". }`,
  ...seen, ...asking,
  `Company party "You" of 1 at ${places[0]}.`, 'Goal false.'];
// What a life is told in each of the six, and what the healer looks at as it is turned to.
const life = async (classId: string, station = '', ...known: string[]) => {
  const tiny = await Tiny.start([...fragment, ...station ? [`Initially Assert stationOf(party, ${station}).`] : [], ...known]
    .join('\n'), { horizon: ['conflict', 'care', 'station', 'roles'], party: [{ name: 'Wenna', raceId: 'human', classId }] });
  const told: Record<string, string[]> = {}, lines = seen.flatMap(l => /"([^"]+)"\.$/.exec(l)?.[1] ?? [])
    .map(l => l.replace(`{${t}_priest}`, 'Samwise').replaceAll('\'', '’').slice(0, 24));
  const read = (place: string) => {
    tiny.look();
    const here = tiny.leaf.situation.join(' ');
    told[place] = lines.filter(l => here.includes(l));
  };
  const act = (schema: string, id: string) => tiny.campaign.offered()
    .find(o => o.schema === schema && o.id.includes(id))!.id;
  read(places[0]!);
  let look = '';
  for (const p of places.slice(1)) {
    await tiny.perform(act('go', `${p}_way`));
    read(p);
    if (p === `${t}_taproom`) {
      await tiny.perform(act('talk_to', `${t}_innkeeper`));
      look = /Finnan looks at ([^.]*)\./.exec(tiny.leaf.exchange!.lines.map(l => l.text).join(' '))?.[1] ?? '';
    }
    await tiny.perform(act('go', `${p}_way`));
  }
  return { told, look };
};
describe('the village\'s own places', () => {
  it('tell each calling of something the others are not told of, never two of its own in one place', async () => {
    const lives = { warrior: await life('warrior'), mage: await life('mage'), thief: await life('thief'),
      cleric: await life('cleric'), monk: await life('monk'), ranger: await life('ranger') };
    const all = Object.entries(lives).map(([name, l]) => [name, Object.values(l.told).flat()] as const);
    for (const [name, had] of all.slice(1)) {
      expect([name, had.filter(l => !all[0]![1].includes(l)).length > 0]).toEqual([name, true]);
    }
    expect(Object.entries(lives).flatMap(([name, l]) => Object.entries(l.told).filter(([, x]) => x.length > 1)
      .map(([p]) => `${name} at ${p}`))).toEqual([]);
    expect(new Set(Object.values(lives).map(l => l.look)).size).toBe(6);
    expect(lives.warrior.look).toBe('your boots');
    // The wager paid over the bell, she had looked at the boots of a life whose errand she knew (OR-13526).
    expect((await life('warrior', '', `Initially Assert toldReason(party, ${t}_innkeeper).`)).look).toBe('');
  });
  it('tell one of no station, and one of a great house, of what their own sort has been there', async () => {
    const [none, low, high] = [await life('warrior'), await life('warrior', 'station_commoner'),
      await life('warrior', 'station_aristocrat')];
    const more = (l: typeof none) => Object.entries(l.told)
      .flatMap(([p, x]) => x.filter(y => !none.told[p]!.includes(y)));
    expect(more(low)).toEqual(['The paving by the door i']);
    expect(more(high)).toEqual(['The curtain by the cot i']);
  });
});
