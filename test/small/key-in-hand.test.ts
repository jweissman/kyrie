import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// A company holding the key to what bars a way is not offered to force it (cold play 5, CL-36's 14): "Wrench the
// padlock's hasp out of the old door" stood among the acts from the moment the key was given to the moment the
// store was done with. Without the key, the forcing is offered as before; and a change that needs nothing stays. And
// the key carried is held as the keyholder's word is (NP-19, OR-743's said vs held): the world said the door opened by
// the key in hand ("Unlock the cellar door with the black key"), and the menu offered it to the shoulder beside it.
const store = (held: string) => `
  Place green "the green" is room at 0, 0 outdoors.
  Place store "the corn-store" is room at 1, 0 indoors.
  Passage door "the corn-store door" is door between green and store.
  Thing lock "the corn-store padlock" on door {
    State locked blocking "".
    State open "The padlock hangs open on its hasp.".
    Change wrench "Wrench the padlock's hasp out of the old door" from locked to open needing brawn.
    Change knock "Knock on the corn-store door" from locked to locked.
  }
  Initially Assert state(lock, locked). ${held}
  Company party "You" of 1 at green.
  Goal false.`;
const party = [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }];
const acts = (t: Tiny) => [...t.screen.things, ...t.screen.exits].flatMap(r => r.acts ?? [])
  .flatMap(a => [a, ...a.children ?? []]);
const labels = (t: Tiny) => acts(t).map(a => a.label);
describe('a lock whose key is in hand', () => {
  it('is not offered to be forced', async () => {
    const without = await Tiny.start(store(''), { party, horizon: ['probing'] });
    expect(labels(without).some(l => /^Wrench the padlock/.test(l))).toBe(true);
    const held = await Tiny.start(store('Initially Assert keyholder(party, lock).'), { party, horizon: ['probing'] });
    expect(labels(held).some(l => /^Wrench the padlock/.test(l))).toBe(false);
    expect(labels(held).some(l => /^Knock on the corn-store door/.test(l))).toBe(true);
  });
  it('is not offered to be forced where the key is carried, and is offered its key', async () => {
    const door = (held: string) => `
      Place head "the stair head" is room at 0, 0 indoors.
      Place cellar "the cellar" is room at 1, 0 underground 1 down.
      Passage stair "the cellar stair" is stair between head and cellar.
      Thing gate "the cellar door" on stair {
        State shut blocking "A black iron door is shut, with a bird for a keyhole.".
        State unlocked "The cellar door stands open.".
        State splintered "The cellar door hangs off one hinge.".
        Change unlock "Unlock the cellar door with the black key" from shut to unlocked needing cell_key.
        Change pick "Work the cellar door's lock with picks" from shut to unlocked needing lockwork.
        Change force "Put your shoulder to the cellar door until the bar goes" from shut to splintered needing brawn.
      }
      Initially Assert state(gate, shut). ${held}
      Company party "You" of 1 at head.
      Goal false.`;
    const able = async (held: string) => acts(await Tiny.start(door(held), { party, horizon: ['probing', 'belongings'] }))
      .filter(a => !a.disabled).map(a => a.label);
    const without = await able('');
    expect(without.some(l => /^Put your shoulder/.test(l))).toBe(true);
    expect(without.some(l => /^Unlock the cellar door/.test(l))).toBe(false);
    const held = await able('Initially Give cell_key to party.');
    expect(held.some(l => /^Unlock the cellar door with the black key/.test(l))).toBe(true);
    expect(held.some(l => /^Put your shoulder|^Work the cellar door's lock/.test(l))).toBe(false);
  });
  // Only a means that opens it is a key: a thing held for some other change of it (a pole to bring a cutting down on a
  // wall it leaves barring still) hides nothing (the howe's face: test/bound-howe-week).
  it('is offered to be forced where what is held only changes it without opening it', async () => {
    const face = `
      Place cut "the cutting" is room at 0, 0 outdoors.
      Place hall "the hall" is room at 1, 0 underground 1 down.
      Passage gap "the way through the face" is passage between cut and hall.
      Thing wall "the face" on gap {
        State thin blocking "The face rings when struck.".
        State broken "The face is open.".
        State buried blocking "The cutting has come down on the face.".
        Change hurry "Break the last course of the face" from thin to broken needing brawn.
        Change bury "Pull down the props across the face" from thin to buried needing cell_key.
      }
      Initially Assert state(wall, thin). Initially Give cell_key to party.
      Company party "You" of 1 at cut.
      Goal false.`;
    const held = acts(await Tiny.start(face, { party, horizon: ['probing', 'belongings'] })).filter(a => !a.disabled)
      .map(a => a.label);
    expect(held.some(l => /^Break the last course/.test(l))).toBe(true);
    expect(held.some(l => /^Pull down the props/.test(l))).toBe(true);
  });
});
