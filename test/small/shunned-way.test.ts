import { afterEach, describe, expect, it, spyOn } from 'bun:test';
import { DeepSounds } from '../../src/world/deep/deep-sounds';
import { DangerSense } from '../../src/presentation/danger-sense';
import { Tiny } from '../support/tiny';

// The aim's way on is a step from here, and its row is kept from what the page leads with, for the fight in there
// (AimLed.shunned, OR-13144). In the counting-room of Winebridge a warrior was told six times that the toll-house was
// still to be explored, the strongroom she was after behind the next door, and led out and in again until nothing was
// led at all. Its spiders were reckoned twice: by the first few fights, a fight she should win (Guarded.hostile); by
// all of them, on the row, one she might well not come out of (Marks.dreaded).
const hold = (beasts: string) => `
  Place yard "the yard" is room outdoors.
  Place hold "the toll-house" is site.
  Place counting "the counting-room" is room within hold indoors.
  Place strong "the strongroom" is room within hold indoors.
  Passage track "the track" is path between yard and counting.
  Passage door "the door" is doorway between counting and strong.
  Person spiders "the spiders" at strong { Role "spiders". Species ${beasts}. Temperament territorial. Lair strong. }
  Initially Assert drawable(spiders).
  ${DeepSounds.beside({ id: 'spiders', room: 'strong', temperament: 'territorial' }, ['counting']).join('\n')}
  Relation found(group).
  Objective toll when not found(party) toward strong "Get into {strong}.".
  Company party "You" of 2 at yard.
  Goal false.`;
const party = ['Sib', 'Car'].map(name => ({ name, raceId: 'human' as const, classId: 'warrior' as const }));
const shuns = spyOn(DangerSense, 'shuns');
afterEach(() => { shuns.mockRestore(); });
const before = async (beasts: string) => (await (await Tiny.start(hold(beasts),
  { horizon: ['probing', 'inhabitants', 'conflict'], party })).follow('toll').play('Into the toll-house'));
describe('the aim\'s way on, its row kept back for the fight in there', () => {
  it('is said to be that, and what is wanted first, where the first few fights say otherwise', async () => {
    shuns.mockReturnValue(false);
    const t = await before('bear. Numbers 3');
    expect([t.gold, t.glance.continuance?.said])
      .toEqual([[], 'In the strongroom is a fight you could fall in: more hands, or more seasoning, first.']);
    expect(t.glance.need).toContain(t.glance.continuance!.said!);
  });
  it('is led still where the fight is one they should win', async () => {
    const t = await before('rat. Numbers 1. Level 1');
    expect(t.gold.map(a => a.label)).toEqual(['To the strongroom']);
  });
});
