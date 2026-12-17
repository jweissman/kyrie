import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// A command's transaction a contract of the player layer (OR-8696; the owner's reframe of 19 December): a client gives
// the key and the act, and has back one Commanded, final as it is given: what it meant, its receipt, its step in the
// transcript, and the frame after it, worked out once however many ask for it (OR-8695). Failed, nothing of it is kept
// but a receipt that says so.
const world = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Company party "You" of 1 at yard.
  Action drive(actor: group) "Drive the beasts on" { Requires at(actor, yard). Time 1.
    On success { Set quantity(actor, gold) to 1. } Result "The beasts go in at a run.". }
  Action spend(actor: group) "Spend the drover's coin" { Requires at(actor, yard) and quantity(actor, gold) >= 1. Time 1.
    On success { Set quantity(actor, gold) to 0. } Result "The coin is gone.". }
  Goal false.`;
describe('a command commanded', () => {
  it('returns its result, receipt, step and one projection', async () => {
    const t = await Tiny.start(world, { horizon: [] });
    const act = t.campaign.offered().find(o => o.id.includes('drive'))!.id;
    const done = await t.session.command({ key: act, act });
    expect(done.result.act).toMatchObject({ declaration: 'drive' });
    expect(done.receipt).toBe(t.session.receipts.at(-1));
    expect(done.receipt?.outcome).toBe(done.result.result);
    expect(done.receipt?.revision).toBe(t.session.transcript.steps.length);
    expect(done.step).toEqual(t.session.transcript.steps.at(-1));
    expect(done.step?.digest).toBeDefined();
    const frame = done.projection();
    expect(done.projection()).toBe(frame);
    expect(frame.rows.length).toBeGreaterThan(0);
  });
  it('keeps nothing of a command that fails but its undone receipt', async () => {
    const t = await Tiny.start(world, { horizon: [] });
    const steps = t.session.transcript.steps.length, kept = JSON.stringify(t.campaign.history);
    t.session.extend({ expand: () => Promise.reject(new Error('injected: expand')) });
    const act = t.campaign.offered().find(o => o.id.includes('drive'))!.id;
    await expect(t.session.command({ key: act, act })).rejects.toThrow('injected: expand');
    expect(t.session.transcript.steps.length).toBe(steps);
    expect(JSON.stringify(t.campaign.history)).toBe(kept);
    expect(t.session.receipts.at(-1)?.outcome).toBe('undone');
  });
  // The architecture review of 21 December: a projection asked after a later command is still its own command's: the
  // frame after A, though B has moved the campaign since (it had been worked out from the live campaign when first
  // asked). Sealed before the next command where no one has asked for it.
  it('keeps its own frame, though asked for only after the next command', async () => {
    const t = await Tiny.start(world, { horizon: [] });
    const act = (id: string) => t.campaign.offered().find(o => o.id.includes(id))!.id;
    const a = await t.session.command({ key: act('drive'), act: act('drive') });
    await t.session.command({ key: act('spend'), act: act('spend') });
    expect(t.campaign.offered().some(o => o.id.includes('spend'))).toBe(false);
    expect(a.projection().rows.some(r => r.choice.id.includes('spend'))).toBe(true);
  });
  // The same for a local act as the page's host gives it (OR-9503), its key the row's: its projection and its telling
  // kept as its own, the telling of the drive and not of the coin spent after it.
  it('keeps a local act\'s projection and telling its own after the next', async () => {
    const t = await Tiny.start(world, { horizon: [] });
    const act = (id: string) => t.campaign.offered().find(o => o.id.includes(id))!.id;
    const a = await t.session.command({ key: act('drive'), movement: 'local' });
    await t.session.command({ key: act('spend'), movement: 'local' });
    expect(a.projection().rows.some(r => r.choice.id.includes('spend'))).toBe(true);
    expect(a.telling().after.choices.some(c => c.id.includes('spend'))).toBe(true);
    expect(a.telling().feedback.result).toBe('The beasts go in at a run.');
  });
});
