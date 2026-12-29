import { describe, expect, it } from 'bun:test';
import { KyrTemplates } from '../../src/world/kyr-template';
import { RegionHomecoming } from '../../src/world/region-homecoming';
import { Village } from '../../src/world/village';
import { WorldAssembler } from '../../src/world/world-assembler';
import { Tiny } from '../support/tiny';

// Whoever told the company of a ruin hears what became of it, found by who they are (OR-13330). A teller had been the
// one to come home to where their id began with the nearest town's, and a stranger otherwise: with the town moved to
// the next settlement (DR-510), anybody of the village, and any traveller who had sent the company, was a stranger.
const region = WorldAssembler.region('s0', [0, 0]);
const village = region.settlements[0]!.id, town = Village.town(region)!.id;
const far = region.settlements.find(s => ![village, town].includes(s.id))!.id;
const hears = (told?: string) => RegionHomecoming.hearers(region, told, town);
const others = (told?: string) => hears(told).others.map(o => [o.as, o.id]);

// A tower, the town under it and the village a life set out from, with whoever of either tells of the tower.
const world = (teller: string) => {
  const w = 'w1', who = hears(teller), values = { w, far: 'top', town, known: 'Assert knows(actor, w2_named).',
    keeper: `${town}_innkeeper`, keeperat: `${town}_taproom`, ...RegionHomecoming.telling(w, who) };
  const kyr = (group: string, of: Record<string, string>) =>
    KyrTemplates.fill(KyrTemplates.met(RegionHomecoming.template, group, of), of);
  const lines = [...kyr('told', values), ...RegionHomecoming.others(w, who).flatMap(o => kyr('other', { ...values, ...o }))];
  const people = [...new Map([who.hearer, ...who.others].map(k => [k.id, k])).values()];
  const rooms = [...new Set(people.map(k => k.at))];
  return `
  Place region "the fells" is region. Place hythe "Hythe" is settlement within region.
  Place field "the fell" is room within hythe outdoors.
  Place w1_site "Light Tower" is site within region. Place w1 "Light Tower" is room within w1_site outdoors.
  Place top "the ring-room" is room within w1_site. Passage up "the stair" is stair between field and top.
  ${rooms.map(r => `Place ${r} "the house ${r.replaceAll('_', ' ')}" is room within hythe.
  Passage to_${r} "the way to ${r.replaceAll('_', ' ')}" is path between field and ${r}.`).join('\n')}
  ${people.map(k => `Person ${k.id} "${names[k.id] ?? 'Somebody'}" at ${k.at} { Role "one of the country". Ancestry human. Peaceable. }`)
    .join('\n')}
  Entity w1_named: fact "Light Tower". Entity w2_named: fact "the Long Barrow".
  Topic w1_hook with ${teller} "Ask about the tower" when not knows(actor, w1_named) once {
    Says "'There is a light in it.'". On discuss { Assert knows(actor, w1_named). } }
  Action read "Read the name over the door" at field { On success { Assert knows(actor, w1_named). } Result "Light Tower.". }
  Action slay "Let the winter take them" at field { On success { Slay ${who.hearer.id}. } Result "Word comes of a death.". }
  Action join "Let them come along" at field {
    On success { Assert travelsWith(${who.hearer.id}, actor). } Result "They come along.". }
  Company party "You" of 1 at field.
${lines.join('\n')}
  Goal false.`;
};
const names: Record<string, string> = { [`${village}_innkeeper`]: 'Finnan', [`${village}_priest`]: 'Samwise',
  [`${town}_innkeeper`]: 'Orsik', [`${town}_merchant`]: 'Tuck', [`${far}_traveller`]: 'Thea' };
const go = (to: string) => `go(party,t__to_${to},t__field,t__${to})`;
const back = (from: string) => `go(party,t__to_${from},t__${from},t__field)`;
const at = (id: string) => [hears(id).hearer, ...hears(id).others].find(k => k.id === id)!.at;
// A company told of the tower by its teller, or by the name over the door, that has been up it and come down.
const been = async (teller: string, how: 'told' | 'read' = 'told') => {
  const t = await Tiny.start(world(teller), { horizon: ['belongings', 'bonds'] });
  if (how === 'told') {
    await t.perform(go(at(teller))); await t.play('Ask about the tower'); await t.perform(back(at(teller)));
  }
  else { await t.perform('t__read(party,t__field)'); }
  await t.perform('go(party,t__up,t__field,t__top)'); await t.perform('go(party,t__up,t__top,t__field)');
  return t;
};
const aims = (t: Tiny) => (t.screen.aims ?? []).map(a => a.text);
const word = (who: string) => [`Take word of Light Tower to ${names[who]!}.`];
// The page has one aim, to take word to them, and leads by it to where they are; told, it is over.
const hearsIt = async (t: Tiny, who: string, room: string) => {
  expect(aims(t)).toEqual(word(who));
  t.follow(t.screen.aims![0]!.id.replace('t__', ''));
  expect(t.gold.map(a => a.choice)).toEqual([`exit:t__${room}`]);
  await t.perform(go(room));
  await t.play(`Tell ${names[who]!} you have been through Light Tower`);
  expect(aims(t)).toEqual([]);
};
describe('whoever hears of a deed', () => {
  it('is whoever of a settlement told of it, in the village as in the town', () => {
    expect(hears(`${village}_priest`).hearer).toMatchObject({ id: `${village}_priest`, at: `${village}_shrine` });
    expect(hears(`${town}_merchant`).hearer.id).toBe(`${town}_merchant`);
    expect(hears().hearer.id).toBe(`${town}_innkeeper`);
    expect([others(`${village}_innkeeper`), others()]).toEqual([[], [['home', `${village}_innkeeper`]]]);
    // A traveller of a third settlement hears of it where they told of it; the nearest town's innkeeper otherwise.
    expect([hears(`${far}_traveller`).hearer.id, others(`${far}_traveller`)]).toEqual([`${town}_innkeeper`,
      [['sender', `${far}_traveller`], ['home', `${village}_innkeeper`]]]);
  });
  it('hears it at home, in the village', async () => {
    const who = `${village}_innkeeper`;
    await hearsIt(await been(who), who, `${village}_taproom`);
  });
  it('hears it in the town, whether they told of it or only would have', async () => {
    const who = `${town}_merchant`;
    for (const how of ['told', 'read'] as const) { await hearsIt(await been(who, how), who, at(who)); }
  });
  it('is the traveller who sent the company, and who keeps the inn where nobody did', async () => {
    const who = `${far}_traveller`;
    await hearsIt(await been(who), who, at(who));
    await hearsIt(await been(who, 'read'), `${town}_innkeeper`, `${town}_taproom`);
  });
  it('is whoever keeps the house a life set out from, where the teller is dead or has come along', async () => {
    for (const gone of ['slay', 'join']) {
      const t = await been(`${town}_merchant`);
      await t.perform(`t__${gone}(party,t__field)`);
      await hearsIt(t, `${village}_innkeeper`, `${village}_taproom`);
    }
  });
});
