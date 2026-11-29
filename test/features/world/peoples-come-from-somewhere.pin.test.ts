import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { Canon } from '../../../src/canon/canon';
import { CanonVocabulary } from '../../../src/canon/canon-vocabulary';
import { EncyclopediaOrigins } from '../../../src/handbook/encyclopedia-origins';
import { BestiaryOrders } from '../../../src/handbook/bestiary-orders';
import type { CreatureGenerationContext } from '../../../src/content';

// Everyone comes from somewhere (the owner, 29 November): the peoples belong to the planes. The world holds where each
// people came from as Kyr facts (data/imbar/origins.kyr), not as the encyclopedia's prose alone: the plane it came out
// of (cameFrom), or the time it fell from (the catfolk, from the Tethys continuity), and its own legend of its coming,
// a fact framed as told, pointing where following it up would lead. Come there with one of that people, the company
// recognises the place from the old songs. The encyclopedia reads the same facts.
describe('World › Where the peoples come from', () => {
  const origins = EncyclopediaOrigins.read(process.cwd(), CanonVocabulary.context());
  const of = (people: string) => origins.find(o => o.people === people);
  it('gives every people of the catalog (and every species that can take up a calling) a plane or a time it came from, and its legend framed as told', () => {
    const missing = [...Object.keys(Canon.ancestries), ...BestiaryOrders.peoples]
      .filter(id => !of(id)?.plane && !of(id)?.when);
    expect(missing).toEqual([]);
    const untold = origins.filter(o => !/\b(say|says|tell|tells|told|tale|songs?)\b/.test(o.legend ?? ''));
    expect(untold.map(o => o.people)).toEqual([]);
  });
  it('holds the owner\'s rulings: the dwarves out of the rock, the elves out of Arcadia, the cruel out of Cthelll', () => {
    expect([of('dwarf')?.plane, of('elf')?.plane, of('goblin')?.plane, of('troll')?.plane, of('catfolk')?.when])
      .toEqual(['inner_earth', 'outer_arcadia', 'outer_cthell', 'outer_cthell', 'the Tethys continuity']);
    expect(of('dwarf')?.legend).toContain('of their own accord');
  });
  it('holds the fishfolk\'s hatred of the catfolk as a fact, unexplained, and the catfolk\'s legend room for Felix-9000',
    () => {
      expect([of('fishfolk')?.loathes, of('catfolk')?.disregards]).toEqual([['catfolk'], ['fishfolk']]);
      expect(of('catfolk')?.legend).toContain('Felix-9000');
    });
  it('lets a company with a dwarf among it recognise the threshold of Earth from the old songs', async () => {
    const brokk: CreatureGenerationContext = { name: 'Brokk', raceId: 'dwarf', classId: 'warrior', level: 3 };
    const t = await Tiny.start('Company party "You" of 1 at inner_earth_threshold.',
      { party: [brokk], canon: ['imbar', 'inner_earth_threshold'], horizon: ['canon'] });
    await t.play('Wait a while');
    expect(JSON.stringify(t.campaign.events)).toContain('Brokk knows this place from the old songs of their people.');
    expect(t.campaign.world.related('canon__recognised').map(r => r.args[1])).toContain('comings_dwarf');
  });
});
