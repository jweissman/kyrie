import { describe, expect, it } from 'bun:test';
import { HonestPlayer } from '../support/honest-player';
import { Tiny } from '../support/tiny';

// The walk out of a site goes by ways the company can take (OR-12212). In the halls under Riverview a thief with no
// rope, a band come in behind her, was led three times running to walk "Out to the old quarry pit" by the king's
// chimney, refused at its foot ("You would need climbing or a coil of rope"), and nothing said a rope was wanting.
const mound = (extra = '') => `
  Place town "Riverview" is settlement.
  Place green "the green" is room within town outdoors.
  Place store "Mik's store" is room within town indoors.
  Passage store_door "the store door" is door between green and store.
  Place pit "the old pit" is room outdoors.
  Passage lane "the lane" is path between green and pit.
  Place mound "the mound" is site.
  Place mouth "the mouth" is room within mound underground.
  Place hall "the hall of bones" is room within mound underground.
  Place chamber "the antechamber" is room within mound underground.
  Passage way_in "the way in" is path between pit and mouth.
  Passage arch "the arch" is path between mouth and hall taking 5 minutes.
  Passage low "the low way" is path between hall and chamber taking 5 minutes.
  Passage chimney "the chimney" is climb between chamber and mouth taking 1 minutes needing climbing or rope.
  Person mik "Mik" at store { Role "a storekeeper". Ancestry human. Peaceable. Pronouns he.
    Sells rope for 2 coin from 6. }
  Company party "You" of 1 at green. Initially Set quantity(party, gold) to 20.
  ${extra}
  Goal false.`;
// A band that comes into the hall once the company is past it.
const band = `Place den "the den" is room within mound underground.
  Person wardens "the wardens" at den { Role "a band". Species bear. Numbers 3. Temperament territorial. Lair hall.
    Guards low. State wardens_holding blocking "The wardens stand across the way.". Warns "They watch you.".
    Comes "They come at you.". }
  Rule closed when at(party, chamber) once { Retract at(wardens, den). Assert at(wardens, hall). }`;
const horizon = ['inhabitants', 'services', 'probing', 'needs', 'belongings'];
const down = ['To the old pit', 'Into the mound', 'To the hall of bones', 'To the antechamber'];

describe('the walk out of a site', () => {
  it('is reckoned by the rooms it came by, not up a climb there is nothing to climb by', async () => {
    const t = await Tiny.start(mound(), { horizon, unread: true });
    await t.play(...down);
    const out = t.screen.around?.find(d => d.out);
    expect(out?.stops).toEqual(['t__hall', 't__mouth', 't__pit']);
    await t.perform('travel:t__pit');
    expect(t.where()).toBe('t__pit');
  });

  it('is not offered where the climb is the only way left, and the page says what it wants and who sells it',
    async () => {
      const t = await Tiny.start(mound(band), { horizon, unread: true });
      await t.play(...down, 'Wait a while');
      expect(t.glance.offer!.primary.map(o => o.label).filter(l => l.startsWith('Out to'))).toEqual([]);
      expect(t.glance.need).toContain(
        'The chimney: needs climbing or a coil of rope; Mik, a storekeeper, sells a coil of rope');
      // Led by the page alone, she is sent nowhere that refuses her.
      const led = new HonestPlayer(t.session);
      while (led.log.length < 6 && await led.step()) { expect(led.log.join('\n')).not.toContain('You would need'); }
    });

  it('says what the climb wants beside what bars the stair there', async () => {
    const slab = `Relation raised(group). Passage stair "the stair" is stair between chamber and mouth
      opening when raised(party) "A slab stands down across the stair.".`;
    const t = await Tiny.start(mound(`${band} ${slab}`), { horizon, unread: true });
    await t.play(...down, 'Wait a while');
    expect(t.glance.need).toContain('The stair: a slab stands down across the stair; or by the chimney: needs climbing '
      + 'or a coil of rope; Mik, a storekeeper, sells a coil of rope');
  });

  it('goes up the climb with a rope to climb by', async () => {
    const t = await Tiny.start(mound(band), { horizon, unread: true });
    await t.play("To Mik's store", 'Talk to Mik', 'Buy a coil of rope', 'To the green', ...down, 'Wait a while');
    expect(t.screen.around?.find(d => d.out)?.stops).toEqual(['t__mouth', 't__pit']);
    await t.perform('travel:t__pit');
    expect(t.where()).toBe('t__pit');
  });
});
