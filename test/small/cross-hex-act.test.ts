import { ScreenModel } from '../../src/ui/screen-model';
import { SceneModel } from '../../src/presentation/scene';
import { Intentions } from '../../src/ui/intentions';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../../src/campaign/overlay-bundle-source';
import { PlaySession } from '../../src/session/play-session';
import { HexBoundary } from '../../src/hex-boundary';
import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { PlayerView } from '../../src/presentation/player-view';
import { CrossingRefused } from '../../src/campaign/crossing-refused';
import { Crossing } from '../../src/campaign/crossing';
import { ModuleWriter } from 'kyr-lang';
import { CampaignLint } from '../../src/cli/campaign-lint';
import { CrossingLint } from '../../src/cli/crossing-lint';
import { Played } from '../support/played';

// An act that is no way gone by and would put the company in another hex is never offered and is refused if sent; one
// that puts it somewhere else in its own hex is done as written; and the lint says the first is an error, in its own
// words (TR-20; the owner, 19 November: "I got from my quest destination back to town without the map"). A land of
// two stretches of fen drawn by hand, a quay and a boat-shed in the near one, the far bank in the other.
class Fen {
  static readonly land = `
    Place region "the Reedlands" is region.
    Place t0 "the near fen" is wilderness within region at 0, 0.
    Place t1 "the far fen" is wilderness within region at 1, 0.
    Place quay "the quay" is room within t0 outdoors.
    Place shed "the boat-shed" is room within t0 indoors.
    Place bank "the far bank" is room within t1 outdoors.
    Passage quay_shed "the shed door" is door between quay and shed.
    Company party "You" of 1 at quay.
    Action ferry_over(actor: group, site: place) "Take the ferry over the fen" {
      Requires at(actor, site) and at(actor, quay). On success { Retract at(actor, quay). Assert at(actor, bank). }
      Result "Over the fen.". }
    Action slip_in(actor: group, site: place) "Slip into the boat-shed by the slipway" {
      Requires at(actor, site) and at(actor, quay). On success { Retract at(actor, quay). Assert at(actor, shed). }
      Result "In.". }
    Goal false.`;
  static start() {
    return Tiny.start(this.land, { horizon: [], chart: { width: 2, height: 1, cover: '..', rivers: [], roads: {}, parts: {},
      places: { t0: 0, t1: 1 } } });
  }
  static offered(t: Tiny): string[] { return PlayerView.choices(t.campaign).map(r => r.action.schema ?? r.action.id); }
}
describe('an act that would cross into another hex', () => {
  it('offers the way off trail and back from its effects, even under another name', async () => {
    const t = await Tiny.start(`
      Place region "The fens" is region.
      Place t0 "The marsh" is wilderness within region at 0, 0.
      Place ford "The ford" is room within t0 outdoors.
      Place fog "In the fog" is room within t0 outdoors.
      Company party "You" of 1 at ford.
      Relation trying(group).
      Action wade(actor: group) "Wade in" {
        Requires at(actor, ford). On success { Retract at(actor, ford). Assert at(actor, fog). } }
      Action z3_strike(actor: group) "Wait" { Requires at(actor, ford). }
      Action grope(actor: group) "Feel for the bank" {
        Requires at(actor, fog). On success { Assert trying(actor). } }
      Rule ashore when trying(party) { Retract trying(party). Retract at(party, fog). Assert at(party, ford). }
      Action follow(actor: group) "Follow the stream" {
        Requires at(actor, fog). On success { Retract at(actor, fog). Assert at(actor, ford). } }
      Goal false.`, { horizon: [], chart: { width: 1, height: 1, cover: '.', rivers: [], roads: {}, parts: {},
        places: { t0: 0, ford: 0 } } });
    const screen = ScreenModel.build(t.campaign), scene = SceneModel.build(screen);
    expect(scene.far.map(c => c.does)).toContain('t__wade');
    expect(scene.you.map(c => c.does)).toContain('t__z3_strike');
    expect(Intentions.book(screen).find(s => s.tone === 'way')?.choices.map(c => c.does)).toContain('t__wade');
    await Played.leg(t.session, scene.far.find(c => c.does === 't__wade')!.command!);
    const fog = ScreenModel.build(t.campaign);
    expect(SceneModel.build(fog).far.map(c => c.does)).toEqual(expect.arrayContaining(['t__grope', 't__follow']));
  });
  it('a local entrance places its destination in the same hex only in the joined campaign', async () => {
    const t = await Fen.start(), original = t.campaign.copy();
    const source = new OverlayBundleSource(NodeBundleSource.shared, {
      'bridge/bridge.kyr': 'Module bridge "The bridge" { Goal false. }',
      'bridge/module.json': JSON.stringify({ version: 1, source: 'bridge.kyr', rules: ['world'] }) });
    await t.campaign.install({ id: 'bridge', bundle: 'bridge/module.json',
      anchor: { land: 't__region', place: 't__bank', cell: 0 } }, source);
    expect(HexBoundary.crosses(original.module, 't__quay', 't__bank')).toBe(true);
    expect(HexBoundary.crosses(t.campaign.module, 't__quay', 't__bank')).toBe(false);
    expect(HexBoundary.crosses(t.campaign.module, 't__quay', 't__t1')).toBe(true);
    const saved = PlaySession.resume(JSON.parse(JSON.stringify(t.session.checkpoint())));
    expect(HexBoundary.cell(saved.campaign.module, 't__bank')).toBe(0);
    expect(Fen.offered(t)).toContain('t__ferry_over');
  });
  it('is not offered, and is refused if sent, changing nothing', async () => {
    const t = await Fen.start(), clock = t.campaign.history.length;
    expect(Fen.offered(t)).not.toContain('t__ferry_over');
    const sent = Played.perform(t.session, 't__ferry_over(party,t__quay)');
    await expect(sent).rejects.toBeInstanceOf(CrossingRefused);
    expect([t.where(), t.campaign.history.length]).toEqual(['t__quay', clock]);
  });
  it('is refused where it is committed, should its words not have said it', async () => {
    const t = await Fen.start(), c = t.campaign, before = c.world;
    const after = before.apply([{ kind: 'retract', call: ModuleWriter.call('at', 'party', 't__quay') },
      { kind: 'assert', call: ModuleWriter.call('at', 'party', 't__bank') }]);
    const act = c.operators.get('t__slip_in(party,t__quay)')!;
    expect(act).toBeDefined();
    expect(() => Crossing.kept(c, act, before, after)).toThrow(CrossingRefused);
  });
  it('within its own hex is offered and done', async () => {
    const t = await Fen.start();
    expect(Fen.offered(t)).toContain('t__slip_in');
    await t.play('Slip into the boat-shed by the slipway');
    expect(t.where()).toBe('t__shed');
  });
  it('is an error of the lint, said in the act\'s own words', async () => {
    const t = await Fen.start(), lint = new CampaignLint('fen', t.session);
    CrossingLint.run(lint);
    expect(lint.findings.map(f => [f.level, f.check])).toEqual([['error', 'crossing']]);
    expect(lint.findings[0]!.message)
      .toMatch(/t__ferry_over "Take the ferry over the fen" puts the company at t__bank/);
  });
});
