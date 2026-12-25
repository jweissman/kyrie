import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// Each calling has a way past some kind of band that no other has (OR-11383), a row of one table: offered with its
// odds to whoever is of the calling and before the kind it works on, and leaving the place other than it was.
const kyr = (sort: string, band: string) => `
  Place hall "the hall" is room at 0, 0.
  Place den "the den" is room at 1, 0.
  Passage arch "the arch" is doorway between hall and den taking 1 minute.
  Company party "You" of 1 at hall.
  ${band}
  Initially Assert bandSort(gang, sort_${sort}). Goal false.`;
const bands: Record<string, string> = {
  folk: 'Person gang "the gang" at den { Role "two cutpurses". Ancestry human. Calling commoner. Level 1. Numbers 2. Temperament territorial. }',
  beast: 'Person gang "the wolves" at den { Role "wolves". Species wolf. Numbers 2. Temperament territorial. }',
  dead: 'Person gang "the mourners" at den { Role "the dead". Species zombie. Numbers 2. Temperament territorial. }' };
const callings = ['warrior', 'mage', 'thief', 'cleric', 'monk', 'ranger'];
class Way {
  // Come in from the hall, as a company does: whoever holds the den warns it as it comes.
  static async start(sort: string, classId: string, seed = 's0'): Promise<Tiny> {
    const t = await Tiny.start(kyr(sort, bands[sort]!), { seed, horizon: ['inhabitants'],
      party: [{ name: 'Aud', raceId: 'human', classId, level: 2 }] });
    await t.perform(t.session.campaign.offered().find(o => o.id.startsWith('go('))!.id);
    return t;
  }
  static offered(t: Tiny, act = /^try_art\(/): string[] {
    return t.session.campaign.offered().filter(o => act.test(o.id)).map(o => o.id.split(',')[1]!);
  }
  static id(t: Tiny): string { return t.session.campaign.offered().find(o => o.id.startsWith('try_art('))!.id; }
  static holds(t: Tiny, relation: string): boolean { return t.world.related(relation).some(r => r.args[0] === 't__gang'); }
  // The first seed on which it comes off, or does not.
  static async made(sort: string, classId: string, well: boolean): Promise<Tiny> {
    for (let n = 0; n < 24; n++) {
      const t = await this.start(sort, classId, `w${n}`);
      await t.perform(this.id(t));
      if (this.holds(t, 'tolerates') === well) { return t; }
    }
    throw new Error(`${classId} before ${sort} never came out ${well ? 'well' : 'ill'}`);
  }
}
describe('a calling\'s own way past a band', () => {
  it('is offered to that calling alone, by the kind of band it is, one row and in the lie\'s place', async () => {
    // One world to a calling: a kind of band in each of three rooms, one beyond another.
    const rooms = Object.entries(bands).map(([sort, band], i) => `Place ${sort} "the ${sort} room" is room at ${i + 1}, 0.
      Passage to_${sort} "a way" is doorway between ${Object.keys(bands)[i - 1] ?? 'hall'} and ${sort} taking 1 minute.
      ${band.replace('Person gang', `Person g_${sort}`).replace('at den', `at ${sort}`)}
      Initially Assert bandSort(g_${sort}, sort_${sort}).`).join('\n');
    const had: Record<string, string[]> = {};
    for (const classId of callings) {
      const t = await Tiny.start(`Place hall "the hall" is room at 0, 0. Company party "You" of 1 at hall. ${rooms} Goal false.`,
        { horizon: ['inhabitants'], party: [{ name: 'Aud', raceId: 'human', classId, level: 2 }] });
      const go = (to: string) => t.perform(t.session.campaign.offered()
        .find(o => o.id.startsWith('go(') && o.id.endsWith(`,t__${to})`))!.id);
      for (const sort of Object.keys(bands)) {
        await go(sort);
        const arts = Way.offered(t);
        expect([sort, classId, arts.length <= 1]).toEqual([sort, classId, true]);
        if (sort === 'folk') { expect([classId, Way.offered(t, /^pass_off\(/).length]).toEqual([classId, arts.length ? 0 : 1]); }
        (had[classId] ??= []).push(...arts);
      }
    }
    expect(had).toEqual({ mage: ['art_wonder', 'art_wonder'], thief: ['art_sign', 'art_stone'], monk: ['art_sit', 'art_sit', 'art_sit'],
      warrior: ['art_drive'], ranger: ['art_gentle'], cleric: ['art_office'] });
  }, 20000);
  it('says its odds, longer against one that outranks the whole company', async () => {
    const t = await Way.start('dead', 'cleric');
    const chief = await Tiny.start(kyr('folk', bands.folk!.replace('Level 1. Numbers 2', 'Level 3')), { horizon: ['inhabitants'],
      party: [{ name: 'Aud', raceId: 'human', classId: 'monk', level: 2 }] });
    await chief.perform(chief.session.campaign.offered().find(o => o.id.startsWith('go('))!.id);
    expect([Way.id(t), Way.id(chief)].map(id => id.split(',')[4])).toEqual(['dc_fair', 'dc_hard']);
    expect(t.session.campaign.offered().find(o => o.id.startsWith('try_art('))!.name).toBe('Say the office for the mourners');
    expect(JSON.stringify(t.leaf)).toMatch(/"Say the office for the mourners · \w+ · one try"/);
  });
  it('is said by a cleric at the door of the dead who fall on whoever comes in, and ends or brings them', async () => {
    const met = new Set<string>();
    for (let n = 0; n < 24 && met.size < 2; n++) {
      const t = await Tiny.start(kyr('dead', bands.dead!.replace('territorial', 'savage')), { seed: `d${n}`,
        horizon: ['inhabitants'], party: [{ name: 'Aud', raceId: 'human', classId: 'cleric', level: 2 }] });
      const row = t.session.campaign.offered().find(o => o.id.startsWith('office_at('))!;
      expect(row.name).toBe('Say the office at the door of the den');
      await t.perform(row.id);
      const quit = Way.holds(t, 'quit');
      expect(t.world.one('at', 't__gang')).toBe(quit ? undefined : 't__hall');
      met.add(`${quit}`);
    }
    expect([...met].sort()).toEqual(['false', 'true']);
    const other = await Tiny.start(kyr('dead', bands.dead!.replace('territorial', 'savage')), { horizon: ['inhabitants'],
      party: [{ name: 'Aud', raceId: 'human', classId: 'warrior', level: 2 }] });
    expect(Way.offered(other, /^office_at\(/)).toEqual([]);
  });
  it('empties the place, or makes a peace there, that the world keeps', async () => {
    const gone = await Way.made('dead', 'cleric', true);
    expect([Way.holds(gone, 'quit'), Way.holds(gone, 'at')]).toEqual([true, false]);
    const stays = await Way.made('beast', 'ranger', true);
    expect([Way.holds(stays, 'quit'), Way.holds(stays, 'at')]).toEqual([false, true]);
    await stays.perform('wait_hour');
    expect([Way.holds(stays, 'tolerates'), Way.holds(stays, 'assails')]).toEqual([true, false]);
  });
  it('fails into a fight where it is bold, and into a warning where it is not, and is not tried twice', async () => {
    const bold = await Way.made('folk', 'thief', false);
    expect(Way.holds(bold, 'tolerates')).toBe(false);
    const meek = await Way.made('beast', 'monk', false);
    expect([Way.holds(meek, 'warned'), Way.holds(meek, 'assails'), Way.offered(meek).length]).toEqual([true, false, 0]);
  });
});
