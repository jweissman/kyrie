import { afterEach, describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { QuestionAsked } from '../../src/frame/question-asked';
import { ScreenViews } from '../../src/presentation/screen-views';
import { TradeModel } from '../../src/presentation/trade-model';
import { Services } from '../../src/presentation/services';
import { ScreenModel } from '../../src/ui/screen-model';
import { Tiny } from '../support/tiny';
import { Played } from '../support/played';

// The counters where the company stands are a view (OR-8587; ply-framework-2026-12-14.md), worked out only where a
// step draws them: a talk, whose wares are its keeper's (TalkQuestion), never the place's own page, which every still
// turn asks. The step names them for every client alike (ScreenViews.drawing, the question's views), and they are
// laid on the frame's screen as its question is asked (QuestionAsked.drawn: the page's host, the terminal, the
// runner). In the trade probe a scholar sells three torches and buys rope: at the yard no counter is read; turned to
// him, his wares are drawn, and the oracle holds the counters kept to the counters read whole.
const probe = readFileSync('test/fixtures/probes/trade/site.kyr', 'utf8');
const start = () => Tiny.start(probe, { horizon: ['services'], seed: 'journey',
  party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' }] });
// How often a counter is read, while a run goes.
const counted = (run: () => void): number => {
  const o = TradeModel as unknown as { at: (...a: unknown[]) => unknown }, at = o.at;
  let n = 0;
  o.at = function (this: unknown, ...a: unknown[]) { n++; return at.apply(this, a); };
  try { run(); return n; } finally { o.at = at; }
};
const asked = (t: Tiny) => QuestionAsked.drawn(t.session, { screen: ScreenModel.build(t.campaign), leaf: t.leaf });

describe('the counters here, drawn by a talk', () => {
  afterEach(() => { ScreenViews.oracle = false; });
  it('are read for no turn at the place, and are laid on the frame of a talk with its wares drawn', async () => {
    const t = await start();
    expect(ScreenModel.build(t.campaign).trade).toBeUndefined();
    expect(counted(() => {
      const placed = asked(t);
      expect([placed.screen.trade, placed.question.views]).toEqual([undefined, undefined]);
    })).toBe(0);
    const halm = t.screen.people.find(p => /Halm/.test(p.name))!.id;
    await Played.perform(t.session, `focus:talk:${halm}`);
    const talked = asked(t);
    expect(talked.question.views).toEqual(['trade']);
    expect(talked.screen.trade?.find(c => c.id === halm)?.sells.map(s => s.name))
      .toEqual([expect.stringMatching(/torch/i)]);
    expect(talked.question.talk?.trades).toBe(true);
    // Asked again with nothing done (a page of the talk), the same screen, nothing read again.
    expect(counted(() => {
      expect(QuestionAsked.drawn(t.session, talked).screen).toBe(talked.screen);
    })).toBe(0);
  });
  it('leads with the way on from the talk when a trader has only old answers and nothing useful to trade', async () => {
    const site = probe.replace('Goal false.', 'Topic yard_news with dace "Ask Dace about the yard" when true { '
      + 'Says "The yard is quiet." again "Still quiet.". } Goal false.');
    const t = await Tiny.start(site, { horizon: ['services'] });
    const dace = t.screen.people.find(p => p.id.endsWith('__dace'))!.id;
    await Played.perform(t.session, `talk_to(${dace})`);
    const first = asked(t).question.talk!;
    const news = first.rows.find(r => r.command?.endsWith('__yard_news'))!;
    // The news was all there was: the talk is over with it (OR-13285), and turned to again he has only the old.
    await Played.perform(t.session, news.command!);
    expect([t.session.focus.kind, t.journey.holds('addressed', dace, 'party')]).toEqual(['talk', false]);
    await Played.perform(t.session, 'focus:place');
    await Played.perform(t.session, `talk_to(${dace})`);
    // Nobody else's talk is offered in his (DR-591): the way on is to leave it.
    const done = asked(t).question.talk!;
    expect(done.trades).toBe(true);
    expect(done.rows.slice(0, 2).map(r => r.command)).toEqual(['focus:place', 'focus:page:1']);
    const commands = [];
    for (let n = 1; n < done.page.of; n++) {
      await Played.perform(t.session, `focus:page:${n}`);
      commands.push(...asked(t).question.talk!.rows.map(r => r.command));
    }
    expect(commands).toContain('focus:trade:on');
    expect(commands).toContain(`${news.command}_again`);
  });
  it('are held by the oracle to the counters read whole, and a kept counter not the whole is caught', async () => {
    const t = await start();
    const halm = t.screen.people.find(p => /Halm/.test(p.name))!.id;
    await Played.perform(t.session, `focus:talk:${halm}`);
    ScreenViews.oracle = true;
    expect(() => asked(t)).not.toThrow();
    const stale = asked(t).screen.trade!;
    // The counters read whole are not the counters kept: a coin more on each.
    const o = Services as unknown as { counters: (...a: unknown[]) => unknown }, counters = o.counters;
    o.counters = (...a: unknown[]) => a[3] ? stale.map(c => ({ ...c, coin: c.coin + 1 })) : counters.apply(Services, a);
    try {
      expect(() => ScreenViews.drawn(t.campaign, ScreenModel.build(t.campaign), ['trade']))
        .toThrow(/the trade view kept is not the view worked out whole/);
    } finally { o.counters = counters; }
  });
});
