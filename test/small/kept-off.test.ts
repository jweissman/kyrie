import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';

// Warned off the one way it knows on toward its aim's place (OR-12553): an owlbear in the heather turned s7's cleric
// back from the track to the Swallow, the workings under it. From the track below, and in the village, the page had
// said that the way to the Foreman's office was not known, and no more: led to bed each night, and by day nowhere,
// three other aims held and none of them offered. The same in miniature: a village, a wild upland, and the workings.
const upland = (more = '') => `
  Place village "Swallet" is settlement.
  Place green "Swallet green" is room within village outdoors.
  Place inn "the inn" is room within village indoors.
  Place wild "the upland" is wilderness.
  Place track "the upland track" is room within wild outdoors.
  Place scrub "the heather scrub" is room within wild outdoors.
  Place rim "the rim of the Swallow" is room within wild outdoors.
  Place works "the old works" is site.
  Place office "the Foreman's office" is room within works.
  Passage inn_door "the inn's door" is door between green and inn.
  Passage climb "the upland climb" is path between green and track taking 1 hour.
  Passage scrub_path "the track through the scrub" is path between track and scrub taking 30 minutes.
  Passage rim_path "the track to the Swallow" is path between scrub and rim taking 20 minutes
    opening when tolerates(owlbear, party) or not able(owlbear) "The owlbear stands across the track.".
  Passage shaft "the shaft" is steps between rim and office.
  Person owlbear "the owlbear" at scrub { Role "a she-owlbear". Species bear. Level 9. Temperament territorial.
    Lair scrub. }
  Company party "You" of 1 at green.
  Entity letter: fact "What the letter says". Relation asked(group).
  Objective find when not knows(party, letter) toward office "Read the letter the Foreman left in his office.".
  ${more}
  Goal false.`;
const other = `Person jory "Jory" at inn { Role "an old miner". Ancestry human. Peaceable. Pronouns he. }
  Topic jory_ask with jory "Ask about the mill" when not asked(actor) { Says "'Gone,' says Jory.".
    On discuss { Assert asked(actor). } }
  Objective ask when not asked(party) toward jory "Ask Jory about the mill.".`;
const turned = async (more?: string) => {
  const t = (await Tiny.start(upland(more), { party: [{ name: 'Moll', raceId: 'human', classId: 'cleric' }],
    horizon: ['services', 'needs', 'inhabitants', 'care', 'probing', 'belongings'] })).follow('find');
  for (const s of ['climb,t__track', 'scrub_path,t__scrub', 'scrub_path,t__track']) { await t.perform(`go(t__${s})`); }
  return t;
};
const kept = 'The heather scrub: the owlbear is there, and beyond the company as it is; more hands, or more seasoning, first.';
describe('warned off the one way on it knows', () => {
  it('is told what keeps it from there wherever it stands, and led to other work in hand', async () => {
    const t = await turned(other), read = [[t.gold.map(a => a.label), t.glance.continuance?.said]];
    for (const s of ['climb,t__green', 'inn_door,t__inn', 'inn_door,t__green']) {
      await t.perform(`go(t__${s})`);
      read.push([t.gold.map(a => a.label), t.glance.continuance?.said]);
    }
    expect(read).toEqual(Array.from({ length: 4 }, () =>
      [['Resolve to ask Jory about the mill'], `${kept} There is other work in hand meanwhile.`]));
  });
  it('is told so with nothing else in hand, and offered the way back to the village, plain', async () => {
    const t = await turned();
    expect([t.gold, t.glance.continuance?.said]).toEqual([[], kept]);
    expect(new Set(t.glance.acts.map(a => a.label))).toEqual(new Set(['Enter Swallet']));
  });
  // The Fool's holder forgets each place as she leaves it (arcana.kyr), and not who warned her off it: kite's cleric
  // was led down to the vault's keeper and up again for eighteen pages (OR-12843).
  it('is told so by one who forgets each place as it is left', async () => {
    const t = await turned(`${other}
  Rule forgets when been(party, ?p) and not at(party, ?p) { Retract been(party, ?p). }`);
    expect(t.world.test(ModuleWriter.call('been', 'party', 't__scrub'))).toBe(false);
    expect([t.gold.map(a => a.label), t.glance.continuance?.said])
      .toEqual([['Resolve to ask Jory about the mill'], `${kept} There is other work in hand meanwhile.`]);
  });
  it('is led to another way in, where there is one', async () => {
    const t = await turned(`Place fen "the fen" is room within wild outdoors.
  Passage fen_path "the fen path" is path between track and fen taking 20 minutes.
  Passage adit "the old adit" is tunnel between fen and office.`);
    const by = `${kept} There is another way to try.`;
    expect([t.gold.map(a => a.label), t.glance.continuance?.said]).toEqual([['To the fen'], by]);
    await t.perform('go(t__climb,t__green)');
    expect([t.gold.map(a => a.label), t.glance.continuance?.said]).toEqual([['To the upland track'], by]);
    await t.play('To the upland track', 'To the fen');
    expect(t.gold[0]?.command).toBe('go(t__adit,t__office)');
  });
  it('is led on by it again, once she lets the company by', async () => {
    const t = await turned(other);
    t.campaign.commitWorld(t.world.apply([{ kind: 'assert', call: ModuleWriter.call('tolerates', 't__owlbear', 'party') }]));
    t.campaign.refreshProjection(); t.look();
    for (const s of ['climb,t__green', 'climb,t__track']) { await t.perform(`go(t__${s})`); }
    expect(t.gold.map(a => a.label)).toEqual(['To the heather scrub']);
    await t.play('To the heather scrub');
    expect(t.gold.map(a => a.label)).toEqual(['To the rim of the Swallow']);
  });
});
