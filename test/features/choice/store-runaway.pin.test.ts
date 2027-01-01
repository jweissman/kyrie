import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../../../src/cli/play-tool';
import { Runner, type Said } from '../../../src/cli/runner';
import { PlaySession } from '../../../src/session/play-session';
import { Journey } from '../../../src/session/journey';
import { RunnerFind } from '../../support/runner-find';
import { Called } from '../../support/called';

// Feature pins: see test/features/choice/consequence.pin.test.ts. The corn-store's third cause (the variety study's
// experiment, doc/architecture/mission-22/variety-study/experiment.md (archived: docs-compact-2026-12-28)): something
// at the grain, and it is a girl run from the mill, living in the crawl behind the cellar wall. kite's first town draws
// it (Newmeet, a herb-shop; mere's until keyed draws, MT-14). Shown first: a child's bare prints; the crux is a
// coaxing (bread held out), never a blow; where she is sent is what the merchant and the priest say after; and left two
// days, the merchant lays poison, and she is gone.
const job = 'region__s1_u_runaway_job';
const said = (s: Said) => s.scene.lines.join(' ');
// The way there, never the aim offered with no other followed, whose words name the shop too ("Resolve to tell
// Falkor at Falkor's herb-shop", offered once the girl is dealt with, before work that leads out of the country:
// OR-11676).
const shop = /^To {merchant}'s herb-shop/;
class Store {
  static async start() {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 'kite', '--origin', 'wanderer',
      '--as', 'human/warrior/Wat']));
    return { journey, r: new Runner(journey.session) };
  }
  static async walk(r: Runner, s: Said, ...to: RegExp[]): Promise<Said> {
    for (const label of to) { s = await RunnerFind.act(r, s, Called.town(r.session).like(label)); }
    return s;
  }
  // The same game, from where it stands, to try another way (a save kept and opened again).
  static fork(j: Journey) {
    const session = PlaySession.resume(JSON.parse(JSON.stringify(j.session.checkpoint())));
    return { journey: Journey.of(session), r: new Runner(session) };
  }
}
describe('Choice & Consequence › A trouble with more than one cause', () => {
  it('finds a child at the corn-store\'s grain: her prints first, then bread, not a blow, and where she is sent', async () => {
    const { journey: j, r } = await Store.start();
    let s = await Store.walk(r, r.said() as Said, /^(To|Out to) the market/, /^Read the notice/);
    expect(said(s)).toContain('Something is eating the grain in the old corn-store at night.');
    s = await Store.walk(r, s, shop, /^{merchant}: what is at the grain$/);
    // What she asks, and by when: two days, or poison under the grain (the axe of 29 November cut it to one turn).
    expect(said(s)).toMatch(/Rid me of it in two days, or I lay poison/);
    const given = Store.fork(j);
    s = await Store.walk(r, s, /^(To|Out to) the market/, /^To the old corn-store/, /^Down to the corn-store cellar/,
      /^Light a torch/);
    expect(said(s)).toMatch(/a child.s bare prints/);
    s = await Store.walk(r, s, /^To the crawl behind the cellar wall/);
    expect(said(s)).toMatch(/She will be down the hole at the back if you come a step nearer/);
    s = await Store.walk(r, s, /^Hold out bread to the girl/);
    expect(j.holds('region__s1_u_runaway_trusts', job)).toBe(true);
    // Where she is sent: to the shrine, or up to the merchant.
    const handed = Store.fork(j);
    s = await Store.walk(r, s, /^Send the girl to {priest}/, /^To the corn-store cellar/, /^Up to the old corn-store/,
      shop, /^Tell {merchant} a runaway child ate the grain/);
    expect(said(s)).toMatch(/A child\. On my corn, all winter/);
    // Kept, she tells what she saw below: the letters on the drain's keystone, the vault's way.
    s = await Store.walk(r, s, /^(To|Out to) the market/, /^To the shrine/,
      /^(Ask the girl|The hungry girl:) what she saw down below/);
    expect(j.holds('knows', 'party', 'region__s1_u_letters')).toBe(true);
    s = await Store.walk(r, s, /^(Ask the girl|The hungry girl:) what the mill called her/);
    expect(j.holds('knows', 'party', 'region__s1_u_runaway_mill')).toBe(true);
    expect(j.campaign.catalog.find('mill_chit')?.category).toBe('gear');
    expect(j.campaign.readout.creatures[0]?.state.inventory?.some(i => i.definition === 'mill_chit')).toBe(true);
    s = await Store.walk(r, s, /^Take your leave/, /^Ask {priest} about the girl from the corn-store/);
    expect(said(s)).toMatch(/She has asked twice whether you will come back/);
    let h = await Store.walk(handed.r, handed.r.said() as Said, /^Take the girl up to {merchant}/,
      /^To the corn-store cellar/, /^Up to the old corn-store/, /^(To|Out to) the market/, /^To the shrine/,
      /^Ask {priest} about the girl from the corn-store/);
    expect(said(h)).toMatch(/Back at the mill\. You did what you were paid for/);
    // The bounty is asked by its short title, or, too long for one, by the merchant's plain talk, which asks it whole
    // (OR-802).
    h = await Store.walk(handed.r, h, shop,
      /^(Ask {merchant} for the ten coin|{merchant}: the ten coin|Talk to {merchant}$)/);
    expect(handed.journey.holds('region__s1_u_paid', job)).toBe(true);
    expect([j, handed.journey].map(x => x.campaign.events.some(e => e.combat.some(c => c.type === 'attack'))))
      .toEqual([false, false]);
    // Left alone two days, the poison is laid as the merchant said, told where the company is, and she is gone.
    for (const wait of ['Wait until dark', 'Wait until first light', 'Wait until dark', 'Wait until first light',
      'Wait until dark']) { await given.journey.step(wait); }
    // Re-pinned on purpose: OR-8722's rename in the library's Common (Newmeet is Glenwatch).
    expect(given.journey.campaign.events.map(e => e.response).join(' '))
      .toContain(Called.town(j).say('Word comes round Glenwatch: {merchant} has laid poison under the grain'));
    expect([given.journey.holds('region__s1_u_runaway_lost', job),
      given.journey.holds('at', 'region__s1_u_runaway', 'region__s1_u_warren')]).toEqual([true, false]);
  }, 240000);
});
