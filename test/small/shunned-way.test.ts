import { afterEach, describe, expect, it, mock, spyOn } from 'bun:test';
import { DeepSounds } from '../../src/world/deep/deep-sounds';
import { DangerSense } from '../../src/presentation/danger-sense';
import { LedFight } from '../../src/presentation/led-fight';
import { Tiny } from '../support/tiny';

// The aim's way on is a step from here, and its row is kept from what the page leads with, for the fight in there: by
// one reading of the fight, the lead's, by the few of its fights that settle it (LedFight.never, OR-13144). In the
// counting-room of Winebridge a warrior was told six times that the toll-house was still to be explored, the strongroom
// she was after behind the next door, and led out and in again until nothing was led at all. Its spiders had been
// reckoned twice: by the first few fights, a fight she should win, for the lead (Guarded.hostile); by all of them, one
// she might well not come out of, and the row was held back.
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
afterEach(() => { mock.restore(); DangerSense.forget(); });
const before = async (beasts: string) => (await (await Tiny.start(hold(beasts),
  { horizon: ['probing', 'inhabitants', 'conflict'], party })).follow('toll').play('Into the toll-house'));
describe('the aim\'s way on, its row kept back for the fight in there', () => {
  it('is said to be held, and what is wanted first', async () => {
    const t = await before('bear. Numbers 3');
    expect([t.gold, t.glance.continuance?.said]).toEqual([[],
      'What is left of the toll-house lies past more than the company can take as it stands: more hands, or more seasoning, first.']);
  });
  it('is led at a risk, on the page, where the lead reads a fight they should win and the row\'s words doubt it', async () => {
    spyOn(LedFight, 'never').mockReturnValue(false);
    const t = await before('bear. Numbers 3');
    expect(t.glance.acts.map(a => a.label)).toEqual(['To the strongroom']);
    expect([t.gold, t.glance.continuance?.said]).toEqual([[], 'Your aim\'s way on is to the strongroom, at a risk.']);
  });
  it('is led still where the fight is one they should win', async () => {
    const t = await before('rat. Numbers 1. Level 1');
    expect(t.gold.map(a => a.label)).toEqual(['To the strongroom']);
  });
});
