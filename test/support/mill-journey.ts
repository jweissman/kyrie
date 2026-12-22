import { WorldReceipts, ModuleWriter, type World } from 'kyr-lang';
import { EventDelta } from '../../src/campaign/event-delta';
import { expect } from 'bun:test';
import type { Journey } from '../../src/session/journey';
import { Processes } from '../../src/process';
import { Pursuit } from '../../src/session/pursuit';
import { Glanced } from './glanced';

// The two ways through the mill grate and the company the player takes up to the yard.
export const beaten = (w: World) => w.test(ModuleWriter.call('routed', 'oubliette__captain'))
  || w.test(ModuleWriter.call('routed', 'oubliette__riders')) || w.test(ModuleWriter.call('dead', 'oubliette__captain'));
export const pit = (j: Journey) => j.holds('at', 'party', 'region__s1_oubliette_pit');
export const grate = (j: Journey, state: string) => j.holds('state', 'oubliette__pitgrate', `oubliette__${state}`);
export const aledFree = (j: Journey) => j.holds('freedBy', 'oubliette__miller', 'party');
export const has = (j: Journey, flag: string) => j.holds(`oubliette__${flag}`, 'party');
// A check's outcome forced for the steps that need it (Journey.roll), the die let fall again after.
export const rolled = async (j: Journey, outcome: 'pass' | 'fail', ...steps: string[]): Promise<void> => {
  j.roll(outcome);
  try { await j.play(...steps); } finally { j.roll(); }
};
// Three matches struck against the draught (none can beat twenty-five unsheltered), and Wenna's flint lights it.
export const dark = ['Strike a match, three left', 'Strike a match, two left', 'Strike a match, one left'];
// Lit, and Wenna asked how to get out: her plan is hers to tell when she is asked, the pit lit (OR-8721).
export const lit = [...dark, 'Ask Wenna how to get out'];
// Lit (Wenna tells her plan through the bars), the fire banked and Kell taken off the ladder, the grate open.
export const freed = async (j: Journey): Promise<void> => {
  await j.play(...lit, 'Bank the fire under the straw');
  expect(grate(j, 'descending')).toBe(true);
  expect(j.offers('Bank the fire under the straw')).toBe(false);
  await rolled(j, 'pass', 'Take Kell as he steps off the ladder');
};
// Out of the pit into the cellar, the gear taken back, the rats fought (OR-8733: the first fight, Wenna still below).
export const below = async (j: Journey): Promise<void> => {
  await freed(j);
  await j.play('To the wheel-race cellar', 'Gather up what lies here');
  for (let n = 0; n < 12 && j.offers('Attack'); n++) { await j.play('Attack'); }
};
// And Wenna freed from under the race-grating by Aled's iron bar.
export const armed = async (j: Journey): Promise<void> => {
  await below(j);
  expect(j.holds('recovered', 'oubliette__bar')).toBe(false);
  await j.play('Take the iron bar off the wheel-shaft', 'Lever up the race-grating');
  expect(j.holds('recovered', 'oubliette__bar')).toBe(true);
};

// A spent command still names its author and the requirement that now rules it out.
export const spent = async (j: Journey, declaration: string) => {
  const event = j.campaign.history.at(-1)!, count = j.session.transcript.steps.length;
  expect(event.act).toEqual(expect.objectContaining({ installation: 'oubliette', declaration }));
  await expect(j.session.command({ key: event.action })).rejects.toMatchObject({
    kind: 'unavailable', act: event.act, reason: { kind: 'requires' } });
  expect(j.session.transcript.steps.length).toBe(count);
  expect(j.campaign.history.at(-1)).toBe(event);
  return event;
};
// The captain sees the failed escape. Only a successful escape earns the act's receipt.
export const escapeMill = async (j: Journey, unseen: boolean) => {
  const declaration = 'slip_out_through_the_wheel_slot_to_the_ford';
  await rolled(j, unseen ? 'pass' : 'fail', 'Slip out through the wheel-slot to the ford');
  const event = await spent(j, declaration);
  const key = WorldReceipts.key('oubliette', declaration);
  expect(j.holds('receipt', key)).toBe(unseen);
  expect(j.holds('witnessed', 'oubliette__captain', 'oubliette__flight')).toBe(!unseen);
  expect(j.holds('knows', 'oubliette__captain', 'oubliette__ban')).toBe(!unseen);
  expect(EventDelta.of(event).changes).toContainEqual(unseen ? { sign: '+', name: 'receipt', args: [key] }
    : { sign: '+', name: 'witnessed', args: ['oubliette__captain', 'oubliette__flight'] });
};
export const ambush = async (j: Journey, caught: boolean) => {
  const event = await spent(j, 'take_kell_as_he_steps_off_the_ladder');
  const alarm = ['oubliette__captain', 'oubliette__kell', 'oubliette__alarm'];
  expect(grate(j, 'descending')).toBe(false);
  expect(grate(j, 'abandoned')).toBe(!caught);
  expect(j.holds('captured', 'party', 'oubliette__kell')).toBe(caught);
  expect(j.holds('toldBy', ...alarm)).toBe(!caught);
  expect(j.holds('knows', 'oubliette__captain', 'oubliette__alarm')).toBe(!caught);
  expect(grate(j, 'raised')).toBe(caught);
  const changes = EventDelta.of(event).changes;
  expect(changes).toContainEqual(caught ? { sign: '+', name: 'captured', args: ['party', 'oubliette__kell'] }
    : { sign: '+', name: 'toldBy', args: alarm });
};

// The same sack leaves the company and goes to the captain. The mill is freed by the payment.
export const payMorrow = async (j: Journey) => {
  expect(j.holds('state', 'oubliette__flagslab', 'oubliette__lifted')).toBe(true);
  expect(j.holds('carries', 'party', 'oubliette__tollsack')).toBe(true);
  await j.play('Give Morrow the toll-silver');
  await spent(j, 'give_morrow_the_toll_silver');
  expect(j.holds('carries', 'party', 'oubliette__tollsack')).toBe(false);
  expect(j.holds('knows', 'party', 'oubliette__freed_mill')).toBe(true);
  expect(j.holds('carries', 'oubliette__captain', 'oubliette__tollsack')).toBe(true);
};

// Got out of with Morrow still in the yard, the mill is left and not over (OR-10480): one undertaking, from its
// declaration in the script (`left:`) to what the player follows. It stands as an aim, which taken up leads back there;
// it is met by putting him out; and its history is the situation's, across both visits.
const left = 'oubliette__mill_held_left', yard = 'region__s1_oubliette_yard';
export const millLeft = (j: Journey) => {
  expect((j.screen().aims ?? []).filter(a => a.id.startsWith('oubliette__')).map(a => a.id)).toEqual([left]);
  const mill = Processes.find(j.campaign, left)!;
  expect([mill.kind, mill.phase, mill.target.actionAt]).toEqual(['situation', 'left', yard]);
  Pursuit.follow(j.campaign, left);
  expect(Glanced.of(j.session).glance.following).toContain(`exit:${yard}`);
};
export const millRetaken = async (j: Journey) => {
  await j.play('To the mill yard');
  await rolled(j, 'pass', 'Tell Morrow the silver lies in the toll-pit');
  expect(j.holds('holds', 'oubliette__captain', yard)).toBe(false);
  expect(Processes.held(j.campaign).some(p => p.id === left)).toBe(false);
  const moved = Processes.find(j.campaign, left)!.history.flatMap(h => h.moved);
  expect([moved.some(m => m.to === 'left'), moved.at(-1)!.from]).toEqual([true, 'left']);
};
// Shut by day to one caught and warned off, the ford road is open to them by night.
export const millByNight = async (j: Journey) => {
  millLeft(j);
  const open = () => j.choices().some(c => c.label.startsWith('To the mill yard'));
  expect([j.holds('dark'), open()]).toEqual([false, false]);
  for (let n = 0; n < 100 && !j.holds('dark'); n++) { await j.play('Wait a while'); }
  expect([j.holds('dark'), open()]).toEqual([true, true]);
};
