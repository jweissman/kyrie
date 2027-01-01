import { describe, expect, it } from 'bun:test';
import { AimRoute } from '../../src/presentation/aim-route';
import { Tiny } from '../support/tiny';

// The aim's own next step has a place among what the scene leads with, though dangers and the way back have taken the
// three (M21's playability list, PL-19): at Gefeohtgaet's door the hobs' parley and slipping past them and the way back
// had filled them, and the search under the door-stone the dead man's map marks was only under `all`, while the gold
// went to the parley for standing at the aim's place. A door with a box under its stone, and three dangers watching it,
// the boar warning the company off (an engagement: what is in front of it is answered first, OR-163).
const door = `
  Place moor "the moor" is room outdoors.
  Place keep "Gefeohtgaet" is site.
  Place gate "the door of Gefeohtgaet" is room within keep outdoors.
  Passage track "the moor track" is path between moor and gate.
  Company party "You" of 1 at moor.
  Person rats "the rats in the gate" at gate { Role "rats, watching". Species rat. Numbers 2. Level 1. Lair gate. }
  Person wolf "a grey wolf" at gate { Role "a wolf that lairs in the gate". Species wolf. Lair gate. }
  Person boar "a boar" at gate { Role "a boar rooting by the wall". Species boar. Lair gate. }
  Discovery cache_found "Under the stone at the door the earth has been dug and filled again." { Found by searching gate. }
  Item cache "the dead man's box" is jeweled_box at gate hidden until cache_found.
  Objective marked when not carries(party, cache) toward gate "The dead man's map marks {gate}, with a cross at its door. Search there.".
  Goal false.`;

describe('the aim\'s next step among dangers', () => {
  it('waits while the boar warns the company off, and is led, and gold, among the dangers once it is answered', async () => {
    const t = await Tiny.start(door, { horizon: ['inhabitants'] });
    await t.follow('marked').play('Into Gefeohtgaet');
    // Warned off by the boar, the company answers it first (OR-163: Engaged): the search is neither an act on it nor a
    // way out, and is not led until the boar is answered; nor are the rats and the wolf, which do not warn, fought.
    expect(t.glance.acts.map(a => a.label)).toEqual(['Attack a boar', 'Out to the moor']);
    await t.play('^Attack');
    // Hurt by the boar, she could lose a fight with what is left: the way back is led in the wolf's place (OR-11018).
    const led = t.glance.acts;
    expect(led.filter(a => a.aspects.includes('danger') || a.why === 'retreat').length).toBeGreaterThanOrEqual(2);
    expect(led.filter(a => a.continues).map(a => a.label)).toEqual([expect.stringMatching(/^Search/)]);
  }, 60000);
});

// Two rooms down in a site, a room of it still unseen, the walk out stands whole beside the ways and has no reason of
// its own. It had been taken for the way to the aim itself, so that the first step home was not looked for: at the
// spring-head under Palelake a page said how far off the inn was, and by where, with nothing gold (kite's mage and
// cleric, OR-12498).
const springs = `
  Place town "Glenwatch" is settlement.
  Place green "the green" is room within town outdoors.
  Place inn "the inn" is room within town indoors.
  Place drowned "Palelake" is site.
  Place lake "the lake shore" is room outdoors.
  Place hall "the pillared hall" is room within drowned indoors.
  Place spring "the spring-head" is room within drowned indoors.
  Place wheel "the wheel-room" is room within drowned indoors.
  Passage door "the inn door" is door between green and inn.
  Passage road "the lake road" is road between green and lake taking 2 hours.
  Passage stair "the long stair" is path between lake and hall.
  Passage arch "the arch" is path between hall and spring.
  Passage ledge "the ledge" is path between hall and wheel.
  Company party "You" of 1 at inn.
  Goal false.`;

describe('the way home from two rooms down', () => {
  it('has its first step, the walk out whole beside it', async () => {
    const t = await Tiny.start(springs, { horizon: [], unread: true });
    await t.through(...['door,t__inn,t__green', 'road,t__green,t__lake', 'stair,t__lake,t__hall',
      'arch,t__hall,t__spring'].map(go => `go(party,t__${go})`));
    expect(t.screen.around?.filter(d => d.out).map(d => d.id)).toEqual(['t__lake']);
    // What the aim names, and the shore, the first place outside on the way there.
    expect(AimRoute.door(t.campaign, t.screen, new Set(['t__inn', 't__lake']))).toBe('exit:t__hall');
  });
});
