import { describe, expect, it } from 'bun:test';
import { DeepPurposes } from '../../src/world/deep/deep-purposes';
import { DeepSites } from '../../src/world/deep/deep-sites';
import { KyrTemplates } from '../../src/world/kyr-template';
import { ModuleSource } from '../../src/world/kyr-values';
import type { Region, Site } from '../../src/world/region-writer';
import { Played } from '../support/played';
import { Tiny } from '../support/tiny';

// What went about a deep level and came on the company goes home again (OR-10660). Nothing had sent it back: on 15 of
// the careful lives' 33 later expeditions a band stood where it had last met them, most often at the foot of the stair
// every company comes and goes by (three at once on s10). At the first dawn the company is off the level it is in its
// own lair again. The rule itself, as every deep site is written it, over a level of three rooms; and, over eighty
// sites of each purpose, that whoever goes about a level has a lair on it to go home to.
const homeward = KyrTemplates.group(DeepSites.template, 'homeward', { site: 'mound', mouth: 'top' }, 'deep homeward')
  .join('\n');
const world = (rest = '') => `
  Place mound "the mound" is site at 0, 0.
  Place halls "the long halls" is level within mound.
  Place top "the way in" is room within mound at 0, 1 underground.
  Place foot "the foot of the stair" is room within halls at 0, 0 underground.
  Place gallery "the long gallery" is room within halls at 1, 0 underground.
  Passage stair "the stair" is stair between top and foot.
  Passage arch "the arch" is passage between foot and gallery.
  Relation deepLevelOf(place, place).
  Initially Assert deepLevelOf(foot, halls). Initially Assert deepLevelOf(gallery, halls).
  Person hounds "the bone hounds" at foot { Role "the hounds". Species zombie. Numbers 2. Level 1. Temperament wary.
    Lair gallery. }
  ${homeward}
  ${rest}
  Company party "You" of 1 at top.
  Goal false.`;
const party = [{ name: 'Odile', raceId: 'human', classId: 'warrior' }];
// Where the hounds stand after a night, the company at the way in or, put there, on their level.
const morning = async (rest = '', at = 'top') => {
  const t = await Tiny.start(world(rest).replace('of 1 at top', `of 1 at ${at}`),
    { horizon: ['inhabitants', 'canon'], party });
  const from = t.world.one('at', 't__hounds');
  for (let i = 0; i < 24; i++) { await Played.leg(t.session, 'wait_hour'); }
  return [from, t.world.one('at', 't__hounds')].map(p => p?.replace('t__', ''));
};
describe('a band that went about its level', () => {
  it('is in its own lair again by the first dawn the company is off the level', async () => {
    expect(await morning()).toEqual(['foot', 'gallery']);
  }, 30000);
  it('stays where it is while the company is on the level, or where others hold its lair', async () => {
    const tame = 'Initially Assert tolerates(hounds, party).';
    expect(await morning(tame, 'gallery')).toEqual(['foot', 'foot']);
    expect(await morning(`Person rats "the rats" at gallery { Role "the rats". Species rat. Numbers 2. Level 1.
      Temperament wary. } Initially Assert deepHeld(rats, gallery).`)).toEqual(['foot', 'foot']);
  }, 30000);
  it('has a lair on the level it goes about, over eighty sites of each purpose', () => {
    const site: Site = { id: 'w', kind: 'deep', name: 'the old place', hours: 0 }, astray: string[] = [];
    const values = Object.fromEntries(['w', 'name', 'old', 'oldup', 'land', 'kingdom', 'kingdomup', 'kingdomkind',
      'fallen', 'fate', 'town', 'townname', 'keeper', 'priest', 'merchant', 'holy', 'where', 'keeperat']
      .map(k => [k, 't']));
    let bands = 0;
    for (const art of DeepPurposes.order) {
      for (let n = 0; n < 80; n++) {
        const region = { name: `home${n}`, key: `home${n}`, sites: [] } as unknown as Region;
        const text = ModuleSource.text(DeepSites.lines(region, site, { purpose: DeepPurposes.of(art)!, rivals: false,
          values: { ...values, x: '1', y: '8' } })).join('\n');
        const level = new Map([...text.matchAll(/deepLevelOf\((\w+), (\w+)\)\./g)].map(m => [m[1]!, m[2]!]));
        const lair = new Map([...text.matchAll(/^ *Person (\w+) .*Lair (\w+)\./gm)].map(m => [m[1]!, m[2]!]));
        if (text.split('_homeward when').length !== 2) { astray.push(`${art} ${n}: no way home`); }
        for (const [, id, of] of text.matchAll(/Rule (\w+)_wanders when .*?deepLevelOf\(\?o, (\w+)\)/g)) {
          bands++;
          if (level.get(lair.get(id!) ?? '') !== of) { astray.push(`${art} ${n}: ${id}`); }
        }
      }
    }
    expect(astray).toEqual([]);
    expect(bands).toBeGreaterThan(1000);
  }, 30000);
});
