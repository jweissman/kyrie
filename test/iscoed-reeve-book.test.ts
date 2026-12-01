import { describe, expect, it } from 'bun:test';
import { ModuleWriter, type Change } from 'kyr-lang';
import { PlayTool } from '../src/cli/play-tool';
import { Runner, type Said } from '../src/cli/runner';
import { Knowing } from '../src/presentation/knowing';
import { PlayerFrame } from '../src/presentation/player-frame';

// The reeve's word kept by the world (OR-5170; the critical path's fourth gate, one shared typed effect with two
// consumers). "Tell the reeve how Mardle counts the droves" had her say she would have the Rì's book off him, and wrote
// only the company's own flag of having told her (mardleTold), which nothing of the world read: CL-31's inference,
// which leads with a telling that moves someone to act, never lit in Iscoed, and the clerk kept his book. Now the
// telling writes what she means to have (covets, the shared rules' word), her rule has the book's custody pass to her
// (keeps: data/rules/dominion.kyr), and that custody alone is what two independently written situations answer: the
// held drove's Mardle and its waterfront (data/goings-on/iscoed-drove), and the smugglers at the sea-gate, who have
// lost the man at the customs-house they could talk to (data/goings-on/iscoed-gate's Ifan).
const said = (x: Said | { error: string }): Said => { if ('error' in x) { throw new Error(x.error); } return x; };
const offered = (s: Said) => [...s.offer.primary, ...s.offer.rest].flatMap(o => [o, ...o.opens ?? []]);
const call = ModuleWriter.call.bind(ModuleWriter);
describe('the reeve, told how Mardle counts the droves', () => {
  it('has the Rì\'s book off him, and the drove and the sea-gate answer its custody', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 'iscoed', '--as', 'human/warrior/Wenna']));
    const c = journey.session.campaign, r = new Runner(journey.session);
    const holds = (f: string, ...a: string[]) => c.world.test(call(f, ...a));
    const kept = c as unknown as { commit(w: unknown): void };
    const put = (changes: Change[]) => kept.commit(c.world.apply(changes));
    const to = (place: string) => put([{ kind: 'retract', call: call('at', 'party', c.world.one('at', 'party')!) },
      { kind: 'assert', call: call('at', 'party', place) }]);
    const take = async (label: RegExp) => {
      const o = offered(r.said()).find(x => label.test(x.label));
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
    // Its custody is the world's: hers, not his.
    expect([holds('keeps', 'drove__clerk', 'drove__book'), holds('keeps', 'gate__reeve', 'drove__book'),
      holds('covets', 'gate__reeve', 'drove__book')]).toEqual([false, true, false]);
    // Said once, it is not offered again.
    expect(offered(r.said()).map(o => o.label)).not.toContain('Tell the reeve how Mardle counts the droves');
    await take(/^Take your leave/);
    // The drove answers it: the book gone from Mardle's counter, and the waterfront's word.
    expect(c.world.one('at', 'drove__book')).toBeUndefined();
    to('drove__customs');
    expect(said(r.said('look')).scene.lines.join(' ')).toContain('Mardle’s counter is bare where the tally-book lay.');
    const keeper = c.module.actions.find(a => a.id === 'drove__keeper_after')!.speaker!;
    to(c.world.one('at', keeper)!);
    expect((await take(/what the waterfront is saying$/)).scene.lines.join(' ')).toContain('the Rì’s book is gone up to the green');
    // And the sea-gate: the smugglers' man at the customs-house is gone, by the book's custody alone (the company
    // never showed Mardle up at his counter: it knows nothing of his going).
    expect(holds('knows', 'party', 'drove__mardle_shown')).toBe(false);
    const unpaid = c.module.rules!.find(x => x.id === 'gate__ifan_unpaid')!;
    expect(c.world.apply([{ kind: 'assert', call: call('gate__ifanHeard', 'party') }]).test(unpaid.when)).toBe(true);
  }, 120000);
});
