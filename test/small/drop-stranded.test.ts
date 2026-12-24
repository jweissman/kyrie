import { describe, expect, it } from 'bun:test';
import { DeepSounds } from '../../src/world/deep/deep-sounds';
import { Tiny } from '../support/tiny';

// A drop is never led into ground the company could not leave (OR-8094): owner10's commoner, no aim followed, was led
// down the mine's ore pass feet first into a level whose way up wanted a rope it had not got, and the gold went round
// at the bottom. With no other way up, the chute is not led; with a rope carried, the climb back is a way out, and the
// chute is led as any way not yet taken.
const shaft = (rope: string) => `
  Place top "the top of the shaft" is room at 0, 0 underground.
  Place pit "the bottom of the shaft" is room at 1, 0 underground.
  Place gallery "the gallery" is room at 0, 1 underground.
  Passage chute "the chute" is shaft between top and pit one way.
  Passage wall "the rough wall" is climb between pit and top needing climbing or rope.
  Passage stair "the stair" is passage between top and gallery.
  Company party "You" of 1 at top.
  ${rope}
  Goal false.`;
const party = [{ name: 'Ilse', raceId: 'human' as const, classId: 'mage' as const }];
const chute = (t: Tiny): string[] => t.glance.acts.filter(a => /chute/i.test(a.label)).map(a => a.label);
describe('a drop into ground with no way out', () => {
  it('is not led', async () => {
    const t = await Tiny.start(shaft(''), { party, horizon: ['probing', 'belongings'] });
    expect(chute(t)).toEqual([]);
  });
  it('is led with a rope taken up', async () => {
    const t = await Tiny.start(shaft('Item coil "a coil of rope" is rope at top.'),
      { party, horizon: ['probing', 'belongings'] });
    const take = t.journey.choices().find(c => /^take_item\(.*coil/.test(c.command ?? ''));
    await t.perform(take!.command!);
    expect(chute(t).length).toBe(1);
  });
  // Something seen in wait at the foot, for an aim set aside: a thief and her hurt friend had been led so, and fell.
  it('is not led for an aim set aside where something lies in wait below, the stair up or no', async () => {
    const aim = `Objective look when not been(party, gallery) toward gallery "See the gallery.".
  Objective low when not been(party, pit) toward pit "See the bottom of the shaft.".`;
    const back = 'Passage ladder "the ladder" is stair between pit and top.';
    const spider = `Person spider "the spider" at pit { Role "a spider". Species spider. Numbers 1. Level 1. Temperament ambush. Lair pit. }
  ${DeepSounds.lines({ site: 's', levels: [], links: [{ id: 'chute', a: 'top', b: 'pit', kind: 'shaft', name: 'the chute',
    minutes: 2 }] }, { id: 'spider', room: 'pit', temperament: 'ambush' }).join('\n')}`;
    const inhabited = { party, horizon: ['probing', 'belongings', 'inhabitants', 'canon'] };
    const led = async (more: string[]) => chute(await Tiny.start(shaft([aim, back, ...more].join('\n  ')), inhabited));
    expect((await led([])).length).toBe(1);
    expect(await led([spider])).toEqual([]);
  });
});
