import { describe, expect, it } from 'bun:test';
import { PlayerView } from '../src/presentation/player-view';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from './support/tiny';
import { Played } from './support/played';

// Work at the inn, and a song for the supper: there had been no work at the inn, and no performance for a bard (the
// play-structure investigation's PT-14). An evening's work earns the night's bed and supper on the house; one who can
// hold a room sings, once an evening, for what the room throws. In a taproom of its own (OR-9510: it had drawn kite
// and stood in its first town's taproom), the host letting a bed as an inn's keeper does.
const taproom = `
  Place taproom "the taproom" is room at 0, 0 indoors.
  Company party "You" of 1 at taproom.
  Person keeper "Wat" at taproom { Profession innkeeper. Peaceable.
    Offers lodging "a bed upstairs" for 2 coin. }
  Goal false.`;
class Inn {
  static async at(classId: string): Promise<Tiny> {
    return Tiny.start(taproom, { horizon: ['services'], party: [{ name: 'Aud', raceId: 'human', classId }] as never });
  }
  static find(t: Tiny, pattern: RegExp) {
    return PlayerView.choices(t.campaign).find(c => pattern.test(c.choice.name));
  }
  static gold(t: Tiny) { return t.campaign.world.number(ModuleWriter.call('quantity', 'party', 'gold')); }
}

describe('at the inn', () => {
  it('lets the company work for its keep, and then sleep on the house', async () => {
    const t = await Inn.at('warrior');
    const work = Inn.find(t, /^Work for .+ for your keep$/)!;
    await Played.leg(t.session, work.choice.id);
    expect(Inn.find(t, /, on the house$/)).toBeDefined();
    expect(Inn.find(t, /^Sing for your supper/)).toBeUndefined();
  });
  it('lets a bard sing for the supper, for coin, once an evening', async () => {
    const t = await Inn.at('bard'), before = Inn.gold(t);
    await Played.leg(t.session, Inn.find(t, /^Sing for your supper at /)!.choice.id);
    expect([1, 5]).toContain(Inn.gold(t) - before);
    // A song is a performance, the bard's own skill, not a persuasion (RI-03, from R11-03).
    expect(t.campaign.events.at(-1)!.combat.filter(e => e.type === 'check').map(e => e.type === 'check' && e.skill))
      .toEqual(['performance']);
    expect(Inn.find(t, /^Sing for your supper at /)).toBeUndefined();
  });
});
