import { describe, expect, it } from 'bun:test';
import { RunnerOffer } from '../../src/cli/runner-offer';
import type { TerminalMarks } from '../../src/cli/terminal-marks';
import type { Offered } from '../../src/cli/runner';
import { QuantityWalks } from '../../scripts/quantity/walks';
import { RunnerFidelity } from '../../src/cli/runner-fidelity';
import { PlaySession } from '../../src/session/play-session';
import { Tiny } from '../support/tiny';

// A mark borne toward where a row leads is witnessed by what it leads to (OR-9501: a talk's leave bears the aim's step,
// in gold, its witness the step's): the runner's row carries the witnesses its mark was made of, and the world gate's
// census of marks without a witness reads them there, so that it had not counted the golden walk's gold "Take your
// leave" as unwitnessed (main, 21 December: 1 against the 0 kept).
describe('a row witnessed by what its mark was made of', () => {
  const leave: Offered = { id: 'take_leave(wat)', label: 'Take your leave', aspects: [], type: 'other', marks: [] };
  const marks = { of: () => ({ gilded: true, leaves: [{ id: 'go(green,lane)',
    witnesses: [{ id: 'go(green,lane)', aspects: ['undertaking'], reach: { undertaking: 'now' } }] }] }) } as unknown as TerminalMarks;
  it('carries the step\'s witness on the leave, and the census finds it there', () => {
    type Out = Parameters<typeof RunnerOffer.marked>[0];
    const out = RunnerOffer.marked({ offer: { primary: [leave], rest: [] }, under: [] } as unknown as Out, marks);
    const row = out.offer.primary[0]!;
    expect(row.witnessed).toEqual(['go(green,lane)']);
    // Read there, whether or not the glance's own index names it: a talk's Something else…, in the colour of a reply
    // past its page, had counted as unwitnessed (OR-12164).
    expect(QuantityWalks.vouched(undefined, row)).toBe(true);
    expect(QuantityWalks.vouched(undefined, leave)).toBe(false);
  });
  it('is not vouched for by a witness that bears nothing shown of it', () => {
    type Out = Parameters<typeof RunnerOffer.marked>[0];
    const plain = { of: () => ({ gilded: true, leaves: [{ id: 'x', witnesses: [{ id: 'x', aspects: [], reach: {} }] }] }) };
    const out = RunnerOffer.marked({ offer: { primary: [{ ...leave, aspects: ['knowledge'] }], rest: [] }, under: [] } as unknown as Out,
      plain as unknown as TerminalMarks);
    expect(out.offer.primary[0]!.witnessed).toBeUndefined();
    expect(QuantityWalks.vouched(undefined, out.offer.primary[0]!)).toBe(false);
  });
});

// A danger is run whether or not it strikes (OR-10744's census: the way felt along in the dark, red, had read as a
// promise broken wherever the save was made): kept where it struck, and on the one roll else.
describe('a risk run, judged by the one roll a copy of the world replays', () => {
  const cellar = (against: number) => Tiny.start(`
    Place cellar "the cellar" is room.
    Hazard fall "A fall on the steps" means { Deal (1) physical damage to ally unless dexterity save against (${against}). }
    Action climb(actor: group, whoever: member) "Climb the broken steps; {whoever} goes first" {
      Requires able(actor) and at(actor, cellar) and memberOf(whoever, actor) and awake(whoever).
      Resolve expose(fall, whoever).
      On success { Assert climbed(actor). }
    }
    Relation climbed(group).
    Company party "You" of 1 at cellar.
    Goal false.`, { horizon: ['services'] });
  const judged = async (against: number) => {
    const t = await cellar(against), save = t.campaign.save();
    const act = t.glance.offer!.primary.concat(t.glance.offer!.rest).find(o => o.command?.includes('climb('))!;
    const press = { label: act.label, command: act.command!, aspect: 'danger' as const, reach: 'now' as const };
    return (await RunnerFidelity.judge([press], () => PlaySession.fromSave(structuredClone(save))))[0]!.verdict;
  };
  it('is kept where it strikes, and a chance where the save is made', async () => {
    expect([await judged(40), await judged(0)]).toEqual(['kept', 'chance']);
  });
});
