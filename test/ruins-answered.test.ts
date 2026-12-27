import { describe, expect, it } from 'bun:test';
import { Content } from '../src/content';
import { KyrTemplates } from '../src/world/kyr-template';
import { RegionHomecoming } from '../src/world/region-homecoming';
import { RegionWriter } from '../src/world/region-writer';
import { WorldAssembler } from '../src/world/world-assembler';
import { Tiny } from './support/tiny';

// What a finished undertaking leaves is answered by somebody (OR-11793; DR-467). A ruin's aim is to go and see, over
// in its far room, and nobody had heard what was found there: s8's warrior went twenty-seven pages with nothing held
// after one tower, and kite's four lives thirteen to thirty after two others. And it is answered by what was done
// (OR-12078; DR-471): what lived there dead, or left be, or never met; its treasure in hand, or not; and of the dead
// one thing more is asked, which may be refused, and is remembered as it was answered.
const values = { w: 'w1', far: 'top', hearer: 'keeper', keeper: 'keeper', keeperat: 't_green', town: 't', rich: 'moonstone', richname: 'a moonstone',
  price: '30', wanted: 'yes', treasure: 'gem', next: 'w2', nextwhere: 'the north fells', n: '1',
  open: 'not been(party, w2)', dweller: 'hounds', seen: 'den',
  lair: 'den', comers: 'panthers', told: 'The panthers', thanks: '40',
  known: 'If not been(party, w2) { Assert knows(actor, w2_named). Assert knows(actor, w2_found). }' };
const kyr = ['told', 'next'].flatMap(of => KyrTemplates.fill(KyrTemplates.met(RegionHomecoming.template, of, values),
  values)).join('\n');
const tower = `
  Place region "the fells" is region.
  Place town "Hythe" is settlement within region.
  Place t_green "the green" is room within town outdoors.
  Place elsewhere "somewhere else" is room.
  Place w1 "Light Tower" is site within region.
  Place w2 "the Long Barrow" is site within region.
  Place foot "the foot of the tower" is room within w1 outdoors.
  Place den "the guard-floor" is room within w1.
  Place top "the ring-room" is room within w1.
  Passage in "the door" is path between foot and den.
  Passage up "the stair" is stair between foot and top.
  Passage road "the track" is path between t_green and foot.
  Person keeper "Orsik" at t_green { Role "the innkeeper". Ancestry human. Peaceable. }
  Person hounds "the hounds" at den { Role "hounds". Peaceable. }
  Person panthers "the panthers" at elsewhere { Role "panthers". Peaceable. }
  Item gem "a moonstone" is moonstone at top.
  Entity w1_named: fact "Light Tower". Entity w2_named: fact "the Long Barrow". Entity w2_found: fact "where it lies".
  Relation w1_smoked(). Relation cameShort().
  Initially Assert established(w1_named).
  Initially Assert knows(party, w1_named).
  Objective w1_sought when knows(party, w1_named) and not been(party, top) toward top "Climb {w1}.".
  Objective w2_sought when knows(party, w2_named) and not been(party, w2) toward w2 "Go to {w2}.".
  Action fell "Fell the hounds" at den { On success { Slay hounds. } Result "They lie still.". }
  Action years "Let the weeks go by" at t_green { On success { Assert at(panthers, den). } Result "They pass.". }
  Company party "You" of 1 at foot.
${kyr}
  Goal false.`;
const aims = (t: Tiny) => (t.screen.aims ?? []).map(a => a.id.replace('t__', ''));
const go = (way: string, from: string, to: string) => `go(party,t__${way},t__${from},t__${to})`;
// Up to the ring-room, by the guard-floor where something is done there, and home again.
const down = [go('up', 'top', 'foot'), go('road', 'foot', 't_green')];
const been = async (t: Tiny, den?: string[]) => {
  for (const act of [...den ? [go('in', 'foot', 'den'), ...den, go('in', 'den', 'foot')] : [], go('up', 'foot', 'top'),
    ...down]) { await t.perform(act); }
};
const fell = 't__fell(party,t__den)', word = 'Tell Orsik you have ';
const told = (t: Tiny) => ['been through Light Tower', 'dealt with the hounds'].map(w => t.journey.offers(word + w));
const left = 'Tell Orsik you left the hounds be', done = 'Say you are done with the place';
const purse = (t: Tiny) => t.world.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] });
const start = (more = '') => Tiny.start(tower.replace('  Goal false.', `  ${more}\n  Goal false.`), { horizon: ['belongings'] });
const said = (t: Tiny) => JSON.stringify(t.leaf);
describe('the end of a ruin', () => {
  it('is brought home to who told of it, who would pay for its treasure and knows of the next', async () => {
    const t = await start();
    expect(aims(t)).toEqual(['w1_sought']);
    await been(t);
    expect([aims(t), told(t), t.journey.offers(left)]).toEqual([['w1_word'], [true, false], false]);
    await t.play(`${word}been through Light Tower`);
    expect(aims(t)).toEqual(['w2_sought']);
    expect(t.campaign.world.number({ kind: 'call', name: 'pays', args: ['t__keeper', 'moonstone'] })).toBe(30);
  });
  // Come away with the rest of it unseen, nobody at home had known the company was ever there (OR-12185: kite's debtor,
  // back from Winebridge with its strongroom shut).
  it('is seen on a company that came away short of it, once, and not on one that saw it all', async () => {
    // A ruin's own ground is where a company comes to it (region__w5): here a site, with its foot.
    const met = 'Initially Assert been(party, w1).', t = await start(met);
    const short = '‘Light Tower, by your boots,’ says Orsik. ‘And not the far end of it, by your face.’';
    await t.perform(down[1]!);
    expect(said(t)).toContain(short);
    await t.perform(go('road', 't_green', 'foot')); await t.perform(down[1]!);
    expect(said(t)).not.toContain(short);
    const all = await start(met);
    await been(all);
    expect(said(all)).not.toContain(short);
  });
  it('is answered by what still lives there, met and left be', async () => {
    const t = await start();
    await been(t, []);
    expect([told(t), t.journey.offers(left)]).toEqual([[false, false], true]);
    await t.play(left);
    expect(aims(t)).toEqual(['w2_sought']);
  });
  it('puts a price on what was never met there, to be earned or left', async () => {
    const t = await start();
    await been(t);
    await t.play(`${word}been through Light Tower`);
    expect(aims(t)).toEqual(['w2_sought']);
    await t.play('Say you will deal with the hounds');
    expect(aims(t)).toContain('w1_hunting');
    for (const act of [go('road', 't_green', 'foot'), go('in', 'foot', 'den'), fell]) { await t.perform(act); }
    expect(aims(t)).toContain('w1_hunt_over');
    for (const act of [go('in', 'den', 'foot'), go('road', 'foot', 't_green')]) { await t.perform(act); }
    const coin = purse(t);
    await t.play(`${word}dealt with the hounds`);
    expect(purse(t) - coin).toBe(40);
  });
  it('is answered by its treasure in hand, for which a price is said', async () => {
    const t = await start();
    await t.perform(go('up', 'foot', 'top'));
    await t.play('^Take$');
    for (const act of down) { await t.perform(act); }
    await t.play('Show Orsik a moonstone');
    expect(t.campaign.world.number({ kind: 'call', name: 'pays', args: ['t__keeper', 'moonstone'] })).toBe(30);
  });
  it('asks one thing more of whoever killed what lived there: done, it is paid, and nothing moves in', async () => {
    const t = await start();
    await been(t, [fell]);
    expect([told(t), t.journey.offers(left)]).toEqual([[false, true], false]);
    await t.play(`${word}dealt with the hounds`, 'Say you will smoke it out');
    expect(aims(t)).toContain('w1_smoking');
    for (const act of [go('road', 't_green', 'foot'), go('in', 'foot', 'den'), 't__w1_smoke(party,t__den)',
      go('in', 'den', 'foot'), go('road', 'foot', 't_green')]) { await t.perform(act); }
    expect(aims(t)).toContain('w1_smelt');
    const coin = purse(t);
    await t.play('Tell Orsik the guard-floor is smoked out');
    expect(purse(t) - coin).toBe(10);
  });
  it('may be left at that, and whoever asked remembers it when something has moved in', async () => {
    const t = await start();
    await been(t, [fell]);
    await t.play(`${word}dealt with the hounds`, done);
    expect(aims(t)).toEqual(['w2_sought']);
    await t.perform('t__years(party,t__t_green)');
    expect(t.leaf.exchange?.lines.map(l => l.text).join(' ')).toContain('You were done with the place');
  });
});
describe('a country drawn', () => {
  it('has every ruin with an aim of its own answered in the nearest town', () => {
    const region = WorldAssembler.region('s8', [0, 0]), files = RegionWriter.files(region, null, {}, Content.vocabulary());
    const text = Object.values(files).join('\n'), all = (of: RegExp) => [...text.matchAll(of)].map(m => m[1]).sort();
    const sought = all(/^ {2}Objective (w\d+)_sought/gm);
    expect(sought.length).toBeGreaterThan(4);
    expect(all(/^ {2}Objective (w\d+)_word .* toward s\d+_\w+ by s\d+_green/gm)).toEqual(sought);
  });
});
