import { describe, expect, it, spyOn } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Runner } from '../../src/cli/runner';
import type { PlaySession } from '../../src/session/play-session';
import { CommandCoordinator } from '../../src/session/command-coordinator';
import { EngineTakeUp } from '../../web/engine/engine-take-up';

// The step a new life's first page leads with, carried out while the player reads and taken back whole, so that the
// step pressed runs no code for the first time (OR-13486). It is given to no one: the game is what it was; and that it
// goes on as one in which nothing was tried, test/small/page-ahead walks.
const kyr = `
  Place yard "the yard" is room outdoors. Place barn "the barn" is room indoors. Place den "the den" is room underground.
  Passage door "a door" is path between yard and barn.
  Passage hole "a hole" is passage between barn and den.
  Item crook "a crook" is torch at yard.
  Person wolves "the wolves" at den { Role "wolves". Species wolf. Numbers 3. Level 1. Temperament savage. Lair den. }
  Company party "You" of 1 at yard.
  Goal false.`;
// One start for them all, the last of them alone taking a step in it.
let started: Promise<PlaySession> | undefined;
const begun = () => started ??= Tiny.start(kyr, { horizon: ['inhabitants', 'belongings', 'canon'],
  party: [{ name: 'Wynn', raceId: 'human', classId: 'warrior' }] }).then(t => t.session);
const go = (way: string, from: string, to: string) => `go(party,t__${way},t__${from},t__${to})`;
const whole = (campaign: PlaySession['campaign']) => JSON.stringify(campaign.save(false, true));
const way = (r: Runner, to: string) => { const { offer } = r.said();
  return JSON.stringify({ act: [...offer.primary, ...offer.rest].find(o => o.id.includes(to))!.id }); };

describe('a step tried while the player reads', () => {
  it('leaves the game as it was', async () => {
    const { campaign } = await begun(), was = whole(campaign), { world } = campaign;
    CommandCoordinator.tried(campaign, go('door', 'yard', 'barn'));
    expect(whole(campaign)).toBe(was);
    expect(campaign.world).toBe(world);
  });
  it('is the way the page leads with, and tried once', async () => {
    const session = await begun(), tried = spyOn(CommandCoordinator, 'tried');
    new Runner(session).said();
    const up = new EngineTakeUp(() => ({ toward: [] }), () => undefined), taken = { campaign: session.campaign,
      told: session.told, soon: () => Promise.resolve(true), first: () => () => false,
      charging: () => () => undefined } as unknown as PlaySession;
    try {
      await up.soon(taken); await up.soon(taken);
      expect(tried.mock.calls.map(([, act]) => act)).toEqual([go('door', 'yard', 'barn')]);
    } finally { tried.mockRestore(); }
  });
  it('fights no one, though a fight falls in it', async () => {
    const session = await begun(), r = new Runner(session), { campaign } = session;
    await r.ask(way(r, 'barn'));
    const was = whole(campaign), execute = spyOn(campaign, 'execute');
    CommandCoordinator.tried(campaign, go('hole', 'barn', 'den'));
    expect(execute.mock.results.map(x => String(x.value))).toEqual(['Error: An act tried fights nobody']);
    expect(whole(campaign)).toBe(was);
  });
});
