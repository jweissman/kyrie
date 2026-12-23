import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// What the aim waits on lies unfound at the place it names, and the company has gone in past it: the gold leads back
// there, by a way open the whole of it, and never on down (OR-10863). In the old workings, the sister's pin unfound at
// the head of the air shaft, the lead had said deeper in every room while the gold led back up; in the Delvers' hall,
// a rune across the quick way back, it went on into the next room, whose gold led straight back to the hall
// (impatient-presser-v3-4, P78 and P79).
const works = `
  Place wood "the wood" is site at 0, 0.
  Place shaft "the air shaft" is room within wood at 0, 0 outdoors.
  Place workings "the workings" is site at 1, 0.
  Place level "the haulage way" is room within workings at 1, 0 underground.
  Place hall "the hall" is room within workings at 2, 0 underground.
  Place bottom "the shaft bottom" is room within workings at 2, 1 underground.
  Place long "the long level" is room within workings at 3, 0 underground.
  Place deep "the flooded gallery" is room within workings at 4, 0 underground.
  Passage rungs "the rungs" is path between shaft and level.
  Passage quick "the arch" is path between level and hall.
  Passage round "the drift" is path between level and bottom taking 10 minutes.
  Passage round2 "the drift's end" is path between bottom and hall taking 10 minutes.
  Passage on "the cutting" is path between hall and long.
  Passage on2 "the next cutting" is path between long and deep.
  Thing rune "a glowing rune" on quick { State lit dangerous "A rune is laid across the arch, glowing.".
    State dead "The rune is dead.". Change kill "Scratch out the rune" from lit to dead. }
  Discovery pin_found "In the dust at the door a cloak-pin catches the light." { Found by searching shaft. }
  Item pin "your sister's cloak-pin" is cloak_pin at shaft hidden until pin_found.
  Objective gone when not carries(party, pin) toward shaft "Your sister went into {shaft}, and did not come out. Search there for any sign of her.".
  Company party "You" of 1 at shaft.
  Goal carries(party, pin).`;
const rooms = ['level', 'bottom', 'hall', 'long'];
const inside = async (to: string) => {
  const t = (await Tiny.start(works, { horizon: ['probing', 'belongings'] })).follow('gone');
  for (const go of ['rungs,t__level', 'round,t__bottom', 'round2,t__hall', 'on,t__long'].slice(0, rooms.indexOf(to) + 1)) {
    await t.perform(`go(t__${go})`);
  }
  return t.follow('gone');
};
describe('the gold, gone in past what the aim waits on', () => {
  it.each(rooms.map(r => [r]))('leads from %s back to it, never twice to one room, and searches there', async from => {
    const t = await inside(from), been = [t.where()!];
    for (let n = 0; n < 8 && t.where() !== 't__shaft'; n++) {
      expect(t.gold.map(a => a.label), `at ${t.where()}`).toHaveLength(1);
      await t.perform(t.gold[0]!.command!);
      been.push(t.where()!);
    }
    expect(been.at(-1)).toBe('t__shaft');
    expect(new Set(been).size).toBe(been.length);
    expect(t.gold[0]?.command).toStartWith('search(');
  });
  it('never says that nothing is open beside its own way', async () => {
    for (const room of rooms) {
      const t = await inside(room);
      expect(t.glance.need ?? []).toEqual([]);
      expect(t.glance.continuance?.kind).toBe('step');
    }
  });
});
