import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { KnownWays } from '../../src/presentation/known-ways';
import { Tiny } from '../support/tiny';
import { LedAgain } from '../../src/presentation/led-again';
import { LedPages } from '../../src/presentation/led-pages';
import type { Promoted } from '../../src/presentation/glance-types';
import type { Candidate } from '../../src/presentation/promotion';

// A journey led goes round as any lead does (OR-417, OR-9574): taken twice from one place for the same reason, nothing
// happened since, it is not led a third time. On s7 the page had led a commoner from Garret's store to the fallen
// stones for one held aim and from the stones back to the store for another, for good: the journey back began with the
// step up the slope that the place led beside it as "onward", and its first leg had been counted as that step, so the
// journey was never counted at all. A journey's first leg, gone on with by its next with nothing led between, is the
// journey led.
const row = `
  Place stones "the fallen stones" is room outdoors.
  Place ride "the old ride" is room outdoors.
  Place store "the store" is room indoors.
  Passage slope "the slope" is path between stones and ride.
  Passage door "the door" is doorway between ride and store.
  Company party "You" of 1 at stones.
  Initially Assert been(party, stones). Initially Assert been(party, ride). Initially Assert been(party, store).
  Goal false.`;
const lead = (command: string, why: string) =>
  ({ choice: command, command, label: command, why }) as unknown as Promoted;
describe('a journey led', () => {
  it('reads an old step as one public invocation, with no trailing choice or hidden arguments', () => {
    expect(KnownWays.recordedWay('go(t__door,t__store)')).toEqual({ passage: 't__door', destination: 't__store' });
    for (const text of ['go(t__door,t__store)/0:Ask', 'go(party,t__door,t__ride,t__store)', 'go(', 'take(x,y)']) {
      expect(KnownWays.recordedWay(text)).toBeUndefined();
    }
  });
  it('keeps the step the engine committed even when the recorded command is misleading', async () => {
    const t = await Tiny.start(row, { horizon: ['inhabitants'] });
    await t.perform('go(t__slope,t__ride)');
    const step = t.campaign.history.at(-1)!;
    expect(step.act?.declaration).toBe('go');
    expect(LedAgain.step(t.campaign, { ...step, action: 'turn' })).toBe(true);
    expect(LedAgain.step(t.campaign, { ...step, act: { ...step.act!, declaration: 'turn' } })).toBe(false);
  });
  it('is counted as the journey, not as the step of the place it begins with', async () => {
    const t = await Tiny.start(row, { horizon: ['inhabitants'] });
    const up = 'go(t__slope,t__ride)';
    // The ways walked once, so that each journey is planned over ways known (Itineraries.plan).
    for (const step of [up, 'go(t__door,t__store)', 'go(t__door,t__ride)', 'go(t__slope,t__stones)']) {
      await t.perform(step);
    }
    for (let round = 0; round < 2; round++) {
      // At the stones the journey to the store, and the step up the slope beside it; the journey taken, leg by leg.
      LedPages.keep(t.campaign, { again: LedAgain.page(t.page, [lead('travel:t__store', 'held'), lead(up, 'onward')], []) });
      await t.perform('travel:t__store');
      expect(t.where()).toBe('t__store');
      LedPages.keep(t.campaign, { again: LedAgain.page(t.page, [lead('travel:t__stones', 'held')], []) });
      await t.perform('travel:t__stones');
    }
    const led = LedAgain.of(t.campaign);
    expect(t.where()).toBe('t__stones');
    expect(led.again('t__stones', 'travel:t__store', ['held'])).toBe(true);
    // The step up the slope was never taken for itself: it may still be led.
    expect(led.again('t__stones', up, ['onward'])).toBe(false);
  });
  // Two aims only held, each with something at the place the other leads from, had walked the company between them
  // twice over (gold-rounds, life 5): one walk there and back is enough. The followed aim's own walk may go round once.
  it('is led once for an aim only held, and twice for the one followed', async () => {
    const rounds = async (why: 'held' | 'toward') => {
      const t = await Tiny.start(row, { horizon: ['inhabitants'] });
      for (const step of ['go(t__slope,t__ride)', 'go(t__door,t__store)', 'go(t__door,t__ride)', 'go(t__slope,t__stones)']) {
        await t.perform(step);
      }
      for (let n = 1; n < 4; n++) {
        for (const to of ['travel:t__store', 'travel:t__stones']) {
          LedPages.keep(t.campaign, { again: LedAgain.page(t.page, [lead(to, why)], []) });
          await t.perform(to);
        }
        if (LedAgain.of(t.campaign).again('t__stones', 'travel:t__store', [why])) { return n; }
      }
      return 0;
    };
    expect({ held: await rounds('held'), followed: await rounds('toward') }).toEqual({ held: 1, followed: 2 });
  });
  // Led down to the back-stone for a held aim, a mage was led out of it by the way out, nothing there to do, and
  // straight down again (World › The first level led on). The aim followed may ask it there again.
  it('is not led, for an aim only held, back to a place the page has just led the company out of', async () => {
    const again = async (why: 'held' | 'toward') => {
      const t = await Tiny.start(row, { horizon: ['inhabitants'] }), out = 'go(t__slope,t__ride)';
      for (const step of [out, 'go(t__slope,t__stones)']) { await t.perform(step); }
      LedPages.keep(t.campaign, { again: LedAgain.page(t.page, [lead(out, 'out')], []) });
      await t.perform(out);
      const way = { choice: 'back', command: 'travel:t__stones', label: 'back', kind: 'travel', whys: [why] };
      return LedAgain.hold(t.campaign, 't__ride', [way as unknown as Candidate])[0]!.held ?? false;
    };
    expect({ held: await again('held'), followed: await again('toward') }).toEqual({ held: true, followed: false });
  });
  // Nor from somewhere else, once it has been led for the aim held: the store had been led to from the green, from the
  // woods' edge and from the shrine in turn, once from each (gold-rounds-b, a commoner of pufopude: OR-10869). The aim
  // followed may be led on from wherever the company stands.
  it('is led once from anywhere for an aim only held, with nothing done since', async () => {
    const held = async (why: 'held' | 'toward') => {
      const t = await Tiny.start(row, { horizon: ['inhabitants'] });
      for (const step of ['go(t__slope,t__ride)', 'go(t__door,t__store)', 'go(t__door,t__ride)', 'go(t__slope,t__stones)']) {
        await t.perform(step);
      }
      LedPages.keep(t.campaign, { again: LedAgain.page(t.page, [lead('travel:t__store', why)], []) });
      await t.perform('travel:t__store');
      await t.perform('go(t__door,t__ride)');
      const way = { choice: 'x', command: 'travel:t__store', kind: 'travel', whys: [why] } as unknown as Candidate;
      return LedAgain.hold(t.campaign, 't__ride', [way])[0]!.held === true;
    };
    expect({ held: await held('held'), followed: await held('toward') }).toEqual({ held: true, followed: false });
  });
  // The company's meals are no part of its story: a ration eaten on each day's walk had counted as something come of
  // it, and the landing and the barrow led to each other three times over (a mage's first hour on s0).
  it('is counted as led again though a ration was eaten on the way', async () => {
    const t = await Tiny.start(row.replace('Goal false.', 'Initially Set quantity(party, rations) to 5.\n  Goal false.'),
      { horizon: ['needs'] });
    const walk = ['go(t__slope,t__ride)', 'go(t__slope,t__stones)'];
    for (const step of walk) { await t.perform(step); }
    const { mark } = LedAgain.of(t.campaign), watch = t.world.number(ModuleWriter.call('watch', 'clock'));
    t.campaign.commitWorld(t.world.apply([{ kind: 'set', call: ModuleWriter.call('nextMeal', 'party'),
      value: ModuleWriter.number(watch) }]));
    t.campaign.refreshProjection();
    for (const step of walk) { await t.perform(step); }
    expect(t.world.number(ModuleWriter.call('quantity', 'party', 'rations'))).toBe(4);
    expect(LedAgain.of(t.campaign).mark).toBe(mark);
  });
  // The page of the Maing road, an hour out: a journey to the town and one to the hut by it, the aim's own, and the
  // gold had gone to the town (OR-12903).
  it('goes to the aim\'s own place, and not to the town that place is in', async () => {
    const t = await Tiny.start(`
      Place fen "Fenholt" is settlement.
      Place green "the green" is room within fen outdoors.
      Place moss "the moss" is room within fen outdoors.
      Place hut "the turf hut" is room within fen indoors.
      Place road "the old road" is room outdoors.
      Place bend "the bend" is room outdoors.
      Passage edge "the edge" is path between road and green taking 60 minutes.
      Passage planks "the planks" is path between green and moss taking 10 minutes.
      Passage door "the hut door" is door between moss and hut.
      Passage verge "the verge" is path between bend and road taking 60 minutes.
      Entity lamp: fact "There is a lamp in the turf hut.".
      Initially Assert established(lamp). Initially Assert leadsTo(lamp, hut). Initially Assert knows(party, lamp).
      Relation asked(group).
      Objective call when not asked(party) toward hut "Call at {hut}.".
      Company party "You" of 1 at green.
      Goal false.`, { horizon: ['inhabitants'] });
    for (const step of ['planks,t__moss', 'planks,t__green', 'edge,t__road',
      'verge,t__bend']) {
      await t.perform(`go(t__${step})`);
    }
    t.follow('call');
    const listed = [...t.screen.destinations ?? [], ...t.screen.around ?? []].map(d => d.name);
    expect(listed).toEqual(expect.arrayContaining(['Fenholt', 'the turf hut']));
    expect(t.gold.map(a => a.label)).toEqual(['Set out for the turf hut']);
  });
});
