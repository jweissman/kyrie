import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// A rope or a ladder changes which places join (the owner, 17 December: "deploy and use a ladder to change the topology
// of a space"; 25 December: "in the case of rope the literal topology of the space!"; OR-9862). Two wells, proved in
// one tiny world each. A shaft that wants climbing or a rope is no way for a mage with neither, and the page says what
// would open it; a coil of rope or a ladder carried makes it one. A shaft with nothing to hold is rigged with the rope,
// once: the rope hangs there after, so the way down and the way back stay for a company that has since set the rope
// down and never could climb.
const well = (way: string, more = '') => `
  Place rim "the rim of the well" is room outdoors.
  Place foot "the foot of the well" is room underground.
  Passage drop "the well shaft" is shaft between rim and foot${way}.
  Company party "You" of 1 at rim.
  ${more}
  Goal false.`;
const rigging = `Thing shaft "the well shaft" on drop {
    State sheer blocking "The shaft goes straight down, and there is not a handhold in it.".
    State rigged "A rope hangs down the shaft, tied off round the well-head.".
    Change rig "Tie a rope off round the well-head and let it down" from sheer to rigged needing rope.
  }`;
const coil = 'Item coil "a coil of rope" is rope at rim.', ladder = 'Item rungs "a ladder" is ladder at rim.';
const party = [{ name: 'Ilse', raceId: 'human' as const, classId: 'mage' as const }];
const start = (kyr: string) => Tiny.start(kyr, { party, horizon: ['probing', 'belongings'] });
const down = (t: Tiny) => t.screen.exits.find(e => e.id === 'exit:t__foot')!;
const commands = (t: Tiny) => t.journey.choices().map(c => c.command);
const take = async (t: Tiny) => t.perform(commands(t).find(c => c?.startsWith('take_item('))!);

describe('a shaft that wants climbing or a rope', () => {
  it('is no way for a company with neither, and says what would open it', async () => {
    const t = await start(well(' needing climbing or rope'));
    expect(down(t).blocked).toBe('You would need climbing or a coil of rope.');
    expect(commands(t)).not.toContain('go(t__drop,t__foot)');
  });
  it('is a way down and back for whoever carries a coil of rope, or a ladder', async () => {
    for (const thing of [coil, ladder]) {
      const t = await start(well(' needing climbing or rope', thing));
      expect(commands(t)).not.toContain('go(t__drop,t__foot)');
      await take(t);
      expect(down(t).blocked).toBeUndefined();
      await t.perform('go(t__drop,t__foot)');
      expect(t.where()).toBe('t__foot');
      await t.perform('go(t__drop,t__rim)');
      expect(t.where()).toBe('t__rim');
    }
  });
  // OR-13010: down a chain by the one of them who climbed, who fell there, a warrior stood in three rooms of a choir
  // with no way up it and nowhere to rest until her climber came round.
  it('once climbed is climbed again with the means of it gone, and by nobody who has not climbed it', async () => {
    const t = await start(well(' needing climbing or rope', coil));
    await take(t);
    await t.perform('put_item(t__coil)');
    expect(down(t).blocked).toBe('You would need climbing or a coil of rope.');
    await take(t);
    await t.perform('go(t__drop,t__foot)');
    await t.perform('put_item(t__coil)');
    expect(t.screen.exits.map(e => e.blocked)).toEqual([undefined]);
    await t.perform('go(t__drop,t__rim)');
    expect(t.where()).toBe('t__rim');
  });
  it('wants the rope itself where a rope is all that will do: a ladder does not reach', async () => {
    const t = await start(well(' needing rope', ladder));
    await take(t);
    expect(down(t).blocked).toBe('You would need a coil of rope.');
  });
});

describe('a shaft rigged with a rope', () => {
  it('is refused to a company without one, the act shown with what it needs', async () => {
    const t = await start(well('', rigging));
    const rig = down(t).acts.find(a => a.does === 'change_thing')!;
    expect(rig.disabled).toBe('Needs a coil of rope, and the company has none.');
    expect(commands(t)).not.toContain('go(t__drop,t__foot)');
  });
  it('stays a way, down and back, after the rope that made it is set down', async () => {
    const t = await start(well('', `${rigging}\n  ${coil}`));
    await take(t);
    await t.perform('change_thing(t__shaft_rig)');
    expect(down(t).blocked).toBeUndefined();
    // The coil set down at the rim: the rope in the shaft is the world's now, not the pack's.
    await t.perform('put_item(t__coil)');
    await t.perform('go(t__drop,t__foot)');
    expect(t.where()).toBe('t__foot');
    await t.perform('go(t__drop,t__rim)');
    expect(t.where()).toBe('t__rim');
    expect(t.world.one('state', 't__shaft')).toBe('t__rigged');
  });
});
