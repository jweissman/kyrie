import { describe, expect, it } from 'bun:test';
import { ModuleWriter, type Change } from 'kyr-lang';
import { PlayTool } from '../src/cli/play-tool';
import { Runner, type Said } from '../src/cli/runner';
import { Knowing } from '../src/presentation/knowing';
import { PlayerFrame } from '../src/presentation/player-frame';
import { PlaySession, type SessionCheckpoint } from '../src/session/play-session';
import { TalkWay } from './support/talk-way';

// The reeve's word kept by the world (OR-5170; the critical path's fourth gate, one shared typed effect with two
// consumers). "Tell the reeve how Mardle counts the droves" had her say she would have the Rì's book off him, and wrote
// only the company's own flag of having told her (mardleTold), which nothing of the world read: CL-31's inference,
// which leads with a telling that moves someone to act, never lit in Iscoed, and the clerk kept his book. Now the
// telling writes what she means to have (covets, the shared rules' word), her rule has the book's custody pass to her
// (keeps: data/rules/dominion.kyr), and that custody alone is what two independently written situations answer: the
// held drove's Mardle and its waterfront (data/goings-on/iscoed-drove), and the smugglers at the sea-gate, who have
// lost the man at the customs-house they could talk to (data/goings-on/iscoed-gate's Ifan).
// And handed on (OR-11005, DR-509): the reeve gives it, in the same command, to Gwil Pryce, and after a save a third
// story asks who had it from whom, and what for, of whoever saw it or was told.
const said = (x: Said | { error: string }): Said => { if ('error' in x) { throw new Error(x.error); } return x; };
const offered = (s: Said) => [...s.offer.primary, ...s.offer.rest].flatMap(o => [o, ...o.opens ?? []]);
const call = ModuleWriter.call.bind(ModuleWriter);
// The same life, taken up again: who saw the book change hands, whom word of it has reached, and whom it has not.
const later = async (session: PlaySession) => {
  const c = session.campaign, r = new Runner(session), keeper = 'region__s1_innkeeper', inn = c.world.one('at', keeper)!;
  const act = async (id: string) => said(await r.ask(JSON.stringify({ act: id }))).scene.lines.join(' ');
  const row = (label: RegExp) => offered(r.said()).find(TalkWay.called(label))!.id;
  const move = (place: string) => (c as unknown as { commit(w: unknown): void }).commit(c.world.apply([
    { kind: 'retract', call: call('at', 'party', c.world.one('at', 'party')!) },
    { kind: 'assert', call: call('at', 'party', place) }]));
  const hands = c.world.related('handedOn').map(h => h.args), heard = (who: string) => hands.map(h =>
    c.world.test(call('heardOf', who, h[3]!)));
  expect(hands.map(h => h.slice(0, 3))).toEqual([['drove__clerk', 'gate__reeve', 'drove__book'],
    ['gate__reeve', 'gate__wright', 'drove__book']]);
  expect(['pans__ffion', 'region__s1_hesper', keeper, 'gate__ifan'].map(heard))
    .toEqual([[true, true], [true, true], [false, false], [false, false]]);
  // Ffion Wyn, of another story (the cold pans), was by, and says whose hands it has come through, and why. She has it
  // of the shared record alone: her module is given the book, and nothing of the reeve's or of the drove's.
  move(c.world.one('at', 'pans__ffion')!);
  expect(await act('talk_to(pans__ffion)')).toContain('‘Reeve Annis Talfryn had the book off Silas Mardle,’ says Ffion.'
    + ' ‘Three droves he counted four head short. Now Gwil Pryce has it, and my salt is in it too.’');
  await act('focus:place');
  // The innkeeper was not, and says what the waterfront was saying before it.
  move(inn);
  const before = await act(row(/what the waterfront is saying$/));
  expect(before).toContain('got the Brynach drover out from under Mardle');
  expect(before).not.toContain('Rì’s book');
  // Of an evening somebody who stood on the green comes in, and he has it of them.
  let evening = '';
  for (let i = 0; i < 12 && !heard(keeper)[1]; i++) { evening = await act(row(/^Wait an hour/)); }
  expect(heard(keeper)).toEqual([true, true]);
  expect(evening).toMatch(/‘And Gwil Pryce has the Rì’s book,’ says \w+/);
};
describe('the reeve, told how Mardle counts the droves', () => {
  it('has the Rì\'s book off him and hands it on, and whoever saw it, or has had word of it, answers after a save', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 'iscoed', '--as', 'human/warrior/Wenna']));
    const c = journey.session.campaign, r = new Runner(journey.session);
    const holds = (f: string, ...a: string[]) => c.world.test(call(f, ...a));
    const kept = c as unknown as { commit(w: unknown): void };
    const put = (changes: Change[]) => kept.commit(c.world.apply(changes));
    const to = (place: string) => put([{ kind: 'retract', call: call('at', 'party', c.world.one('at', 'party')!) },
      { kind: 'assert', call: call('at', 'party', place) }]);
    const take = async (label: RegExp) => {
      const o = offered(r.said()).find(TalkWay.called(label));
      if (!o) { throw new Error(`not offered: ${label} (${offered(r.said()).map(x => x.label).join(' | ')})`); }
      return said(await r.ask(JSON.stringify({ act: o.id })));
    };
    // No flag of the company's stands for what she does.
    expect(c.module.relations.map(x => x.name).filter(n => /mardleTold/.test(n))).toEqual([]);
    expect(holds('keeps', 'drove__clerk', 'drove__book')).toBe(true);
    // Bran let out at the counter by the ink in Mardle's book (set as done: what is asked here is what follows).
    put(['knows:drove__road_west', 'knows:drove__altered'].map(k => ({ kind: 'assert' as const,
      call: call('knows', 'party', k.split(':')[1]!) })).concat([{ kind: 'assert', call: call('drove__freed', 'party') }]));
    to(c.world.one('at', 'gate__reeve')!);
    await take(/^Talk to Reeve Annis Talfryn/);
    // The telling is inferred to move her to act on someone besides herself: the inference lit in her own country.
    const row = PlayerFrame.of(c).rows.find(x => x.choice.id.startsWith('gate__reeve_mardle'))!;
    expect(Knowing.of(c).moved(row.action)).toEqual({ kind: 'consequence', evidence: ['drove__road_west',
      'drove__altered'], telling: 'gate__reeve_mardle', listener: 'gate__reeve', act: 'gate__reeve_has_book' });
    const told = (await take(/^Tell the reeve how Mardle counts the droves/)).scene.lines.join(' ');
    expect(told).toContain('comes back up from the counter with Mardle’s tally-book under his arm');
    // And handed on by her before the command is done, to an honest man who can count.
    expect(told).toContain('The reeve reads one page and holds it out to Gwil Pryce.');
    expect([holds('keeps', 'drove__clerk', 'drove__book'), holds('keeps', 'gate__reeve', 'drove__book'),
      holds('keeps', 'gate__wright', 'drove__book'), holds('covets', 'gate__reeve', 'drove__book')])
      .toEqual([false, false, true, false]);
    // Said once, it is not offered again.
    expect(offered(r.said()).map(o => o.label)).not.toContain('Tell the reeve how Mardle counts the droves');
    // (What follows from whose the book is now follows with the next thing done.)
    await take(/^Leave it there/);
    await take(/^Wait a while/);
    // The drove answers it: the book gone from Mardle's counter.
    expect(c.world.one('at', 'drove__book')).toBeUndefined();
    to('drove__customs');
    expect(said(r.said('look')).scene.lines.join(' ')).toContain('Mardle’s counter is bare where the tally-book lay.');
    // And the sea-gate: the smugglers' man at the customs-house is gone, by the book's custody alone (the company
    // never showed Mardle up at his counter: it knows nothing of his going).
    expect(holds('knows', 'party', 'drove__mardle_shown')).toBe(false);
    const unpaid = c.module.rules!.find(x => x.id === 'gate__ifan_unpaid')!;
    expect(c.world.apply([{ kind: 'assert', call: call('gate__ifanHeard', 'party') }]).test(unpaid.when)).toBe(true);
    // Taken up again from the save, the world has both hands the book went through in the one command, in their order,
    // and who has heard of them: those who had it, and whoever stood on the green (OR-11005). Nobody else.
    await later(PlaySession.resume(JSON.parse(JSON.stringify(journey.session.checkpoint())) as SessionCheckpoint));
  }, 240000);
});
