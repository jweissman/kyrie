import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { HonestPlayer } from '../support/honest-player';

// The walker who follows the page (HonestPlayer) takes a moment's pause where a journey stops, to be told of the place;
// not where somebody there warns the company off, whose patience a pause spends. On owner10 a commoner stopped so by
// three bailiffs on the Rim had been set on for a pause that no page led to, and her life ended in it.
const row = `
  Place stones "the fallen stones" is room outdoors.
  Place ride "the old ride" is room outdoors.
  Place store "the store" is room indoors.
  Passage slope "the slope" is path between stones and ride.
  Passage door "the door" is doorway between ride and store.
  Company party "You" of 1 at stones.
  Place kennel "the kennel" is room indoors.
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
    expect(h.paused).toBe(0);
  });
  it('counts the moment it stands at a journey\'s end apart from the way, which no page asked of it (OR-12461)', async () => {
    const t = await Tiny.start(row, { horizon: ['inhabitants'] });
    for (const step of ['go(t__slope,t__ride)', 'go(t__door,t__store)', 'go(t__door,t__ride)', 'go(t__slope,t__stones)']) {
      await t.perform(step);
    }
    const h = new HonestPlayer(t.session), command = 'travel:t__store', from = t.campaign.elapsed;
    Object.defineProperty(h, 'lead', { value: { choice: command, command, label: 'Set out for the store', why: 'named' } });
    expect(await h.step()).toBe(true);
    expect(t.world.one('at', 'party')).toBe('t__store');
    expect(h.paused).toBe(1);
    expect(t.campaign.elapsed - from).toBeGreaterThanOrEqual(h.paused);
  });
  it('takes of what someone says the act the page puts first: what pays the company, before their wares', async () => {
    const t = await Tiny.start(`
  Place green "the green" is room outdoors.
  Company party "You" of 1 at green.
  Person ulf "Ulf" at green { Role "a hiring-man". Ancestry human. Peaceable. Pronouns he.
    Sells torch for 1 coin from 4. }
  Relation signed(group).
  Topic ulf_weather with ulf "Ask about the weather" when true { Says "'Wet,' says Ulf.". }
  Topic ulf_sign with ulf "Sign on" when not signed(actor) {
    Says "'Four coin,' says Ulf.". On discuss { Assert signed(actor). Increase quantity(actor, gold) by 4. }
  }
  Goal false.`, { horizon: ['inhabitants', 'belongings', 'services'] });
    t.journey.coin(10);
    const h = new HonestPlayer(t.session), command = 'talk_to(t__ulf)';
    Object.defineProperty(h, 'lead', { value: { choice: command, command, label: 'Ulf', why: 'owed', subject: 't__ulf' } });
    expect(await h.step()).toBe(true);
    // Thorn's life had bought a rope of Ulf four times, his four coin for signing on never taken (OR-11692).
    expect(h.log.at(-1)).toMatch(/Sign on$/);
    expect(t.world.test(ModuleWriter.call('t__signed', 'party'))).toBe(true);
  });
});
