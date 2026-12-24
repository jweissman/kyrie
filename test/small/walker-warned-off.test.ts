import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { HonestPlayer } from '../support/honest-player';

// The walker who follows the page (HonestPlayer) takes a moment's pause where a journey stops, to be told of the place;
// not where somebody there warns the company off, whose patience a pause spends. On owner10 a commoner stopped so by
// three bailiffs on the Rim had been set on for a pause that no page led to, and her life ended in it.
const row = `
  Place stones "the fallen stones" is room at 0, 0 outdoors.
  Place ride "the old ride" is room at 1, 0 outdoors.
  Place store "the store" is room at 2, 0 indoors.
  Passage slope "the slope" is path between stones and ride.
  Passage door "the door" is doorway between ride and store.
  Company party "You" of 1 at stones.
  Place kennel "the kennel" is room at 5, 5 indoors.
  Person dogs "the dogs" at kennel { Role "dogs, watching". Species wolf. Numbers 2. Temperament territorial. Lair ride. }
  Goal false.`;
describe('the walker who follows the page', () => {
  it('stands no moment where a journey is stopped by a warning', async () => {
    const t = await Tiny.start(row, { horizon: ['inhabitants'] });
    // The ways walked once, so that they are known; then the dogs come to the ride.
    for (const step of ['go(t__slope,t__ride)', 'go(t__door,t__store)', 'go(t__door,t__ride)', 'go(t__slope,t__stones)']) {
      await t.perform(step);
    }
    t.campaign.commitWorld(t.world.apply([{ kind: 'assert', call: ModuleWriter.call('at', 't__dogs', 't__ride') }]));
    t.campaign.refreshProjection();
    const h = new HonestPlayer(t.session), command = 'travel:t__store';
    Object.defineProperty(h, 'lead', { value: { choice: command, command, label: 'Set out for the store', why: 'named' } });
    expect(await h.step()).toBe(true);
    expect(t.world.one('at', 'party')).toBe('t__ride');
    expect(h.glanced.screen.warned?.id).toBe('t__dogs');
    expect(t.world.test(ModuleWriter.call('assails', 't__dogs', 'party'))).toBe(false);
  });
});
