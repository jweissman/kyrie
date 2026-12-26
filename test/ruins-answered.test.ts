import { describe, expect, it } from 'bun:test';
import { Content } from '../src/content';
import { KyrTemplates } from '../src/world/kyr-template';
import { RegionHomecoming } from '../src/world/region-homecoming';
import { RegionWriter } from '../src/world/region-writer';
import { WorldAssembler } from '../src/world/world-assembler';
import { Tiny } from './support/tiny';

// What a finished undertaking leaves is answered by somebody (OR-11793; DR-467). A ruin's aim is to go and see, over
// in its far room, and nobody had heard what was found there: s8's warrior went twenty-seven pages with nothing held
// after one tower, and kite's four lives thirteen to thirty after two others.
const values = { w: 'w1', far: 'top', hearer: 'keeper', town: 't', rich: 'moonstone', richname: 'a moonstone',
  price: '30', wanted: 'yes', next: 'w2', nextwhere: 'the north fells', n: '1', open: 'not been(party, w2)',
  known: 'If not been(party, w2) { Assert knows(actor, w2_named). Assert knows(actor, w2_found). }' };
const told = ['told', 'next'].flatMap(of => KyrTemplates.fill(KyrTemplates.met(RegionHomecoming.template, of, values),
  values)).join('\n');
const tower = `
  Place region "the fells" is region.
  Place town "Hythe" is settlement within region.
  Place t_green "the green" is room within town outdoors.
  Place w1 "Light Tower" is site within region.
  Place w2 "the Long Barrow" is site within region.
  Place foot "the foot of the tower" is room within w1 outdoors.
  Place top "the ring-room" is room within w1.
  Passage up "the stair" is stair between foot and top.
  Passage road "the track" is path between t_green and foot.
  Person keeper "Orsik" at t_green { Role "the innkeeper". Ancestry human. Peaceable. }
  Entity moonstone: itemkind "a moonstone".
  Entity w1_named: fact "Light Tower". Entity w2_named: fact "the Long Barrow". Entity w2_found: fact "where it lies".
  Initially Assert established(w1_named).
  Initially Assert knows(party, w1_named).
  Objective w1_sought when knows(party, w1_named) and not been(party, top) toward top "Climb {w1}.".
  Objective w2_sought when knows(party, w2_named) and not been(party, w2) toward w2 "Go to {w2}.".
  Company party "You" of 1 at foot.
${told}
  Goal false.`;
const aims = (t: Tiny) => (t.screen.aims ?? []).map(a => a.id.replace('t__', ''));
describe('the end of a ruin', () => {
  it('is brought home to who told of it, who pays for its treasure and knows of the next', async () => {
    const t = await Tiny.start(tower, { horizon: ['belongings'] });
    expect(aims(t)).toEqual(['w1_sought']);
    await t.perform('go(party,t__up,t__foot,t__top)');
    expect(aims(t)).toEqual(['w1_word']);
    await t.perform('go(party,t__up,t__top,t__foot)');
    await t.perform('go(party,t__road,t__foot,t__t_green)');
    await t.perform('t__w1_home(party,t__t_green)');
    expect(aims(t)).toEqual(['w2_sought']);
    expect(t.campaign.world.number({ kind: 'call', name: 'pays', args: ['t__keeper', 'moonstone'] })).toBe(30);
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
