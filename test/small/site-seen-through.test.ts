import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { GoldBreach } from '../support/gold-breach';
import { AimAside } from '../../src/presentation/aim-aside';

// The last room of a site come to by the gold, and nothing there for the aim (OR-12485): a ranger's aim was to bring
// the heart of the vein up out of the old workings, from a depth no way was known to; the gold led her to the one room
// of them she had not seen, and there the page said that nothing that would further her aim could be done now. It says
// that she has been everywhere she knows a way to. Fragment: a hold of three rooms, and what is sought in a vault that
// no way is known to; the aim names the hold whole.
const hold = `
  Place moor "the moor" is room outdoors.
  Place hold "the hold" is site.
  Place door "the door of the hold" is room within hold outdoors.
  Place hall "the hall" is room within hold indoors.
  Place store "the store" is room within hold indoors.
  Place vault "the vault" is room within hold indoors.
  Passage track "the moor track" is path between moor and door.
  Passage way_in "the way in" is door between door and hall.
  Passage low "a low way" is path between hall and store.
  Company party "You" of 1 at door.
  Thing jar "the jar of day" at vault { State kept "A jar stands sealed.". }
  Relation brought(entity).
  Objective jar when not brought(jar) "Bring the jar of day up out of {hold}.".
  Goal false.`;

describe('a site seen through, for an aim that names it whole', () => {
  it('says that the company has been everywhere it knows a way to, where the gold led it', async () => {
    const t = await Tiny.start(hold, { horizon: ['probing'] });
    await t.follow('jar').play('To the hall');
    expect(t.gold.map(a => a.label)).toEqual([expect.stringMatching(/store/)]);
    const led = GoldBreach.led(t.campaign, t.glance);
    await t.play('To the store');
    expect(t.glance.continuance).toMatchObject({ kind: 'frontier',
      said: 'You have been everywhere in the hold that you know a way to. What your aim waits on is still to be found.' });
    expect(t.glance.need).not.toContain(AimAside.idled);
    expect(GoldBreach.denied(t.campaign, led, t.glance)).toBeUndefined();
  }, 30000);
});
