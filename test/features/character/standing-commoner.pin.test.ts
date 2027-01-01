import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../../../src/cli/play-tool';
import { Runner, type Said } from '../../../src/cli/runner';
import { RunnerFight } from '../../../src/cli/runner-fight';
import { Milestones, ModuleWriter } from 'kyr-lang';
import { AsMeant } from '../../support/as-meant';
import { GoldenWalk } from '../../support/golden-walk';
import { TalkWay } from '../../support/talk-way';
import { Called } from '../../support/called';
import { EngineHost } from '../../../web/engine/engine-host';
import { Journey } from '../../../src/session/journey';
import { CompanyLight } from '../../../src/presentation/company-light';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › The commoner lives in the engine (the
// owner, 29 November, evening: "The commoner shouldn't have access to most heroic-level quests and engagements — they
// should have to 'live' in the engine, make an earning, use their fatigue points wisely"; doc/design/
// direction-2026-11-29-standing.md; the feature map's standing-start). On s0, the reference town, a commoner sets out
// with three coin and a dagger. They hire on at the store for the day and split wood for the house, each paying a
// little and spending their strength, until they are weary and nobody will take them on; they sleep at the shrine for
// a coin, eat, and go back to work, day after day, the purse never below nothing and no work taken weary. At twenty
// coin of wages the store-keeper vouches for them: the station is a hero's, said once, and the commoner's own aim is
// gone. On Iscoed, the golden walk's opening and the corn-store's cellar played as a commoner: two parts of the First
// Aims done, and the undertaking not offered while lowly. And a commoner's low birth draws a darker card: one made
// through the engine's own creation who keeps the Bonfire ("it burns in the dark: you never want for light") begins
// the opening lit by it and never wants for light (OR-7987).
const P = (x: string) => `region__s1_${x}`;
describe('Character › The commoner lives in the engine', () => {
  it('earns a living by the day in the first town, spent and slept, until someone vouches for them', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Wenna',
      '--opening', 'none', '--standing', 'commoner']));
    const r = new Runner(journey.session), w = () => journey.session.campaign.world;
    const n = (name: string, ...args: string[]) => w().number(ModuleWriter.call(name, ...args));
    const holds = (name: string, ...args: string[]) => w().test(ModuleWriter.call(name, ...args));
    let s = r.said('look');
    const labels = () => TalkWay.rows(s).map(x => x.label);
    // Every turn: the purse never below nothing, and no work taken weary.
    const act = async (words: string) => {
      const weary = holds('weary', 'party');
      const way = await TalkWay.find(r, s, TalkWay.called(Called.town(r.session).like(new RegExp(words, 'i'))));
      s = way.said;
      if (!way.o) { throw new Error(`${words}: ${labels().join(' | ')}`); }
      if (/^Hire on|^Split wood/.test(way.o.label)) { expect(weary).toBe(false); }
      const next = await r.ask(JSON.stringify({ act: way.o.id }));
      if ('error' in next) { throw new Error(`${words}: ${next.error}`); }
      s = next as Said;
      expect(n('quantity', 'party', 'gold')).toBeGreaterThanOrEqual(0);
    };
    const aims = () => (s.aims ?? []).map(a => a.id);
    // No coin and a dagger (the wealth chart, OR-7451: "commoner should start with literally nothing"); nobody's; the
    // living to make the one aim of the standing.
    expect([n('quantity', 'party', 'gold'), holds('stationOf', 'party', 'station_commoner')]).toEqual([0, true]);
    await act('^To Streamhold green');
    expect(aims()).toContain('standing__living');
    let days = 0;
    while (n('wages', 'party') < 20 && days++ < 8) {
      await act('^To the gate of Streamhold');
      // A ration bought for the morrow where the purse runs to it.
      if (n('quantity', 'party', 'rations') < 1 && n('quantity', 'party', 'gold') >= 2) { await act('^Buy › A ration'); }
      // Levan sells nothing to a coat like hers until she has worked a day for him (OR-11386).
      expect(holds('refusesService', P('merchant'), 'party')).toBe(days === 1);
      await act('^Hire on');
      expect(holds('refusesService', P('merchant'), 'party')).toBe(false);
      await act('^To Streamhold green'); await act("^To {innkeeper}'s house");
      await act('^Split wood');
      // Spent: nobody takes on a weary body.
      expect(holds('weary', 'party')).toBe(true);
      expect(labels().some(l => /^Split wood/.test(l))).toBe(false);
      await act('^To Streamhold green'); await act('^To the church');
      // Weary, as at night, the shrine's keeper is led for the bed, the row doing it and saying so
      // ("Talk to Samwise — take a pallet…": TB-01, CL-45; OR-7534).
      await act('^(Talk to {priest} — )?Take .*pallet');
      expect(holds('weary', 'party')).toBe(false);
      await act('^To Streamhold green');
    }
    // Four days of it, the wages all told; vouched for, a hero now, and the living no longer the aim.
    expect(days).toBe(4);
    expect(n('wages', 'party')).toBe(20);
    expect([holds('stationOf', 'party', 'station_commoner'), holds('stationOf', 'party', 'station_hero')])
      .toEqual([false, true]);
    expect(aims()).not.toContain('standing__living');
    expect(n('standingWith', P('merchant'), 'party')).toBeGreaterThanOrEqual(1);
  }, 60_000);
  it('does not offer the First Aims to a commoner who has done two of its parts', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse([...GoldenWalk.args(), '--standing', 'commoner']));
    const r = new Runner(journey.session), c = journey.session.campaign;
    const achieved = () => Milestones.achieved(c.world).filter(m => m.id.startsWith('aims__')).map(m => m.id);
    const aim = () => (r.said('look').aims ?? []).some(a => a.id === 'aims__orient');
    // A commoner carries a candle, not the calling's torch: lit in its place in the dark of the fall.
    for (const line of GoldenWalk.lines().slice(0, GoldenWalk.opened())) {
      await AsMeant.ask(r, line.replace('party_1__torch', 'party_1__candle'));
    }
    let s = r.said('look');
    // Holgar gives no credit, and sells a commoner nothing until he has carried water for him (25 December, OR-11386).
    for (const step of ['^Read the notice on the well-post', "^To {merchant}'s salt-house", '^{merchant}: the rats in the corn-store',
      '^Carry water for {merchant}', '^Buy a torch', '^To the old corn-store', '^Light a torch', '^Down to the corn-store cellar']) {
      const way = await TalkWay.find(r, s, TalkWay.called(Called.town(r.session).like(new RegExp(step, 'i'))));
      s = way.said;
      const said = await AsMeant.ask(r, JSON.stringify({ act: way.o?.id ?? RunnerFight.through }));
      expect([step, 'error' in said ? said.error : '']).toEqual([step, '']);
      s = said as Said;
    }
    expect(achieved()).toEqual(['aims__help_gained', 'aims__dungeon_found']);
    expect(aim()).toBe(false);
  }, 60_000);
  it('keeps the Bonfire\'s light from the first frame of a life made through creation, and never wants for it', async () => {
    const host = new EngineHost(() => undefined);
    await host.handle({ kind: 'world', seed: 'iscoed' });
    await host.handle({ kind: 'creation' });
    for (const [step, value] of [['calling', 'warrior'], ['standing', 'commoner'], ['card', 'bonfire']] as const) {
      await host.handle({ kind: 'creation', step, value });
    }
    await host.handle({ kind: 'set-out' });
    const session = host.played!, c = session.campaign, j = Journey.of(session, true);
    const holds = (name: string, ...args: string[]) => c.world.test(ModuleWriter.call(name, ...args));
    // Lit by its own light: never benighted, the leads never sent for a light, nothing said wanting, and no flame of
    // it offered to be put out, as an hour goes by, then another.
    const lit = () => {
      const screen = j.screen();
      expect([j.at('party'), holds('benighted', 'party'), screen.dark, CompanyLight.of(c, screen)])
        .toEqual([j.at('party'), false, false, {}]);
      expect(screen.expedition.light).toMatch(/^your Bonfire/);
      expect(j.choices().some(o => /light for good/.test(o.label))).toBe(false);
    };
    // The made life holds the card, and begins in the dark of the fall, which it sees by.
    expect(c.readout.creatures[0]!.state.inventory!.some(i => i.definition === 'bonfire')).toBe(true);
    // (Which town's adit is the life's draw: a commoner's calling the commoner's since OR-8850, s4's on iscoed.)
    const fall = j.at('party')!;
    expect([/^region__s\d+_adit_fall$/.test(fall), holds('unlit', fall)]).toEqual([true, true]);
    lit();
    await j.play('To the old gallery'); lit();
    for (let hour = 0; hour < 4; hour++) { await j.play('Wait an hour'); lit(); }
    // Set down, it is the dark again: the light was the card's.
    await j.play(j.choices().find(o => /The Bonfire.*Set down here|the Bonfire: Set down here/.test(o.label))!.label);
    expect(holds('benighted', 'party')).toBe(true);
  }, 60_000);
});
