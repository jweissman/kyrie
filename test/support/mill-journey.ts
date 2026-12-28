import { WorldReceipts, ModuleWriter, type World } from 'kyr-lang';
import { EventDelta } from '../../src/record/event-delta';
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
// The light brings Morrow to the grate with his offer (OR-11080), and the page is his talk until he has an answer.
export const refused = ['Say nothing', 'Tell him to find it himself'];
// Lit, Morrow sent back up, and Wenna asked how to get out: her plan is hers to tell when she is asked (OR-8721).
export const lit = [...dark, ...refused, 'Ask Wenna how to get out'];
// The fire banked and Kell taken off the ladder, the grate open.
export const freed = async (j: Journey): Promise<void> => {
  await j.play(...lit, 'Bank the fire');
  expect(grate(j, 'lowered')).toBe(true);
  expect(j.offers('Bank the fire')).toBe(false);
  await rolled(j, 'pass', 'Take Kell as he steps off the ladder');
};
// Kell asked what Morrow owes, and out of the pit into the cellar, the gear taken back; nobody met yet but Kell.
export const below = async (j: Journey): Promise<void> => {
  await freed(j);
  await j.play('Ask Kell what Morrow pays him', 'To the wheel cellar', 'Gather up what lies here');
};
// Aled cut loose, so that the wheel takes nobody, and Wenna freed from under her grating by his iron bar.
export const armed = async (j: Journey): Promise<void> => {
  await below(j);
  expect(j.holds('recovered', 'oubliette__bar')).toBe(false);
  await j.play('Cut Aled Hale loose', 'Draw the iron bar', 'To the wheel-pit', "Lever up Wenna's grating");
  expect(j.holds('recovered', 'oubliette__bar')).toBe(true);
};
// Up to the yard by the mill ladder, past the rope on the cellar steps and the six it would wake.
export const round = ['Up to the grinding floor', 'To the mill yard'];
export const roundFromBelow = ['To the wheel cellar', ...round];
// The other way to her, Aled left as he was: the sluice wound shut past the loft, and the drop down the dry race, the
// rats come up it driven off.
export const drained = async (j: Journey): Promise<void> => {
  await below(j);
  await j.play('Up to the grinding floor', 'To the sack loft', 'To the sluice bank', 'Wind the sluice shut', 'To the wheel-pit');
  for (let n = 0; n < 12 && j.offers('Attack'); n++) { await j.play('Attack'); }
  await j.play("Lift Wenna's grating");
};

// Both of them won that way, the wheel left standing (it carries nobody at noon while it turns), and up by the bank's
// gate into the yard, where Morrow is come back to from the race he heard stop.
export const stilled = async (j: Journey): Promise<void> => {
  await below(j);
  await j.play('Cut Aled Hale loose', 'Up to the grinding floor', 'To the sack loft', 'To the sluice bank',
    'Wind the sluice shut', 'To the wheel-pit');
  for (let n = 0; n < 12 && j.offers('Attack'); n++) { await j.play('Attack'); }
  await j.play("Lift Wenna's grating", 'Up to the sluice bank', 'Draw the gate-bolt', 'To the mill yard');
  for (let n = 0; n < 6 && !j.offers('Attack'); n++) { await j.play('Wait a while'); }
};

// A spent command still names its author and the requirement that now rules it out (a fight it came to is an event
// after it, of the fight's own).
export const spent = async (j: Journey, declaration: string) => {
  const count = j.session.transcript.steps.length, last = j.campaign.history.at(-1);
  const event = j.campaign.history.findLast(e => e.act?.declaration === declaration)!;
  expect(event.act).toEqual(expect.objectContaining({ installation: 'oubliette', declaration }));
  await expect(j.session.command({ key: event.action })).rejects.toMatchObject({
    kind: 'unavailable', act: event.act, reason: { kind: 'requires' } });
  expect(j.session.transcript.steps.length).toBe(count);
  expect(j.campaign.history.at(-1)).toBe(last!);
  return event;
};
// The captain sees the failed escape. Only a successful escape earns the act's receipt.
export const escapeMill = async (j: Journey, unseen: boolean) => {
  const declaration = 'slip_out_by_the_wheel_slot_to_the_ford';
  await rolled(j, unseen ? 'pass' : 'fail', 'Slip out by the wheel-slot to the ford');
  const event = await spent(j, declaration);
  const key = WorldReceipts.key('oubliette', declaration);
  expect(j.holds('receipt', key)).toBe(unseen);
  expect(j.holds('witnessed', 'oubliette__captain', 'oubliette__flight')).toBe(!unseen);
  expect(j.holds('knows', 'oubliette__captain', 'oubliette__ban')).toBe(!unseen);
  expect(EventDelta.of(event).changes).toContainEqual(unseen ? { sign: '+', name: 'receipt', args: [key] }
    : { sign: '+', name: 'witnessed', args: ['oubliette__captain', 'oubliette__flight'] });
};
// Kell taken off his ladder; or missed, and the ruse a bout with him (OR-11019): bound at the end of it, or the company
// back under his grate. Either way the plan is spent.
export const ambush = async (j: Journey, caught: boolean) => {
  const event = await spent(j, 'take_kell_as_he_steps_off_the_ladder');
  expect(j.holds('witnessed', 'oubliette__kell', 'oubliette__plan')).toBe(true);
  expect(grate(j, 'lowered')).toBe(false);
  const bound = j.holds('captured', 'party', 'oubliette__kell');
  if (caught) { expect(bound).toBe(true); }
  expect([grate(j, 'raised'), grate(j, 'bolted')]).toEqual([bound, !bound]);
  expect(EventDelta.of(event).changes).toContainEqual(
    { sign: '+', name: 'witnessed', args: ['oubliette__kell', 'oubliette__plan'] });
};

// The same sack leaves the company and goes to the captain. The mill is freed by the payment.
export const payMorrow = async (j: Journey) => {
  expect(j.holds('state', 'oubliette__flagslab', 'oubliette__up')).toBe(true);
  expect(j.holds('carries', 'party', 'oubliette__tollsack')).toBe(true);
  await j.play('Give Morrow the toll-silver');
  await spent(j, 'give_morrow_the_toll_silver');
  expect(j.holds('carries', 'party', 'oubliette__tollsack')).toBe(false);
  expect(j.holds('knows', 'party', 'oubliette__freed_mill')).toBe(true);
  expect(j.holds('carries', 'oubliette__captain', 'oubliette__tollsack')).toBe(true);
};

// Got out of with Morrow still in the yard, the mill is left and not over (OR-10480): one undertaking, from its
// declaration in the script (`left:`) to what the player follows. It stands as an aim, which taken up leads back there;
// it is met by putting him out; and its history is the situation's, across both visits. Where he keeps the road shut by
// day, the page says so, and its gold is the wait until dark, alone: the shut way had been marked as the way on, with
// no word of the hour it opens at.
const left = 'oubliette__mill_held_left', yard = 'region__s1_oubliette_yard';
export const millLeft = (j: Journey, shut = false) => {
  expect((j.screen().aims ?? []).filter(a => a.id.startsWith('oubliette__')).map(a => a.id)).toEqual([left]);
  const mill = Processes.find(j.campaign, left)!;
  expect([mill.kind, mill.phase, mill.target.actionAt]).toEqual(['situation', 'left', yard]);
  Pursuit.follow(j.campaign, left);
  const { glance: { following = [], acts, continuance } } = Glanced.of(j.session);
  expect(following.includes(`exit:${yard}`)).toBe(!shut);
  if (shut) {
    expect([acts[0]?.label, acts[0]?.why]).toEqual(['Wait until dark', 'advance']);
    expect(continuance?.said).toMatch(/^The way toward the mill yard .+ is shut now\. Morrow keeps the ford gate/);
  }
};
export const millRetaken = async (j: Journey) => {
  await j.play('To the mill yard');
  await rolled(j, 'pass', 'Tell Morrow Kell has gone down for the silver');
  expect(j.holds('holds', 'oubliette__captain', yard)).toBe(false);
  expect(Processes.held(j.campaign).some(p => p.id === left)).toBe(false);
  const moved = Processes.find(j.campaign, left)!.history.flatMap(h => h.moved);
  expect([moved.some(m => m.to === 'left'), moved.at(-1)!.from]).toEqual([true, 'left']);
};
// Shut by day to one caught and warned off, the ford road is open to them by night.
export const millByNight = async (j: Journey) => {
  millLeft(j, true);
  const open = () => j.choices().some(c => c.label.startsWith('To the mill yard'));
  expect([j.holds('dark'), open()]).toEqual([false, false]);
  for (let n = 0; n < 100 && !j.holds('dark'); n++) { await j.play('Wait a while'); }
  expect([j.holds('dark'), open()]).toEqual([true, true]);
};
