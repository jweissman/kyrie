import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../src/world/world-assembler';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlaySession } from '../src/session/play-session';
import { PlayerView } from '../src/presentation/player-view';
import { MenuModel } from '../src/frame/menu-model';
import { QuestionMenu } from '../src/frame/question-menu';
import { MenuTree } from '../src/frame/menu-tree';
import { Attending } from '../src/presentation/attending';
import { Wares } from '../src/frame/wares';
import { Glanced } from './support/glanced';
import { MapView } from '../web/reader/map-view';
import { Travel } from '../src/session/travel';
import { Itineraries } from '../src/presentation/itinerary';
import { Played } from './support/played';

// What the page shows is what the engine can do (the architecture review's P0): every choice drawn either executes, its
// command one the engine offers now, or is an explicit refusal, saying why; each says what kind of act it is, and the
// page goes by that, never by its words; and a seller's wares are paired with what buys them by kind.
describe('the choices on the page', () => {
  it('are the engine’s own, each executable or refused, each of a kind', async () => {
    const w = await WorldAssembler.assemble('a1', NodeBundleSource.shared, {});
    const s = await PlaySession.start(w.path, 'a1', w.source);
    const g = Glanced.of(s);
    await g.to('region__s2_green');
    const frame = g.frame(), offered = new Set(PlayerView.choices(s.campaign).map(r => r.choice.id));
    const menus = [QuestionMenu.drawn(frame, 'here', []), QuestionMenu.drawn(MenuTree.framed(frame, { kind: 'talk', with: 'region__s2_merchant', page: 0, trading: false }), 'here', []),
      QuestionMenu.drawn(MenuTree.framed(frame, { kind: 'talk', with: 'region__s2_merchant', page: 0, trading: true }), 'here', [])];
    for (const menu of menus) {
      // The page's own (opening the world map) is not an act of the engine's.
      const leaves = Attending.all(menu.choices).filter(c => !c.children?.length && (c.command || c.disabled)
        && c.id !== MenuModel.country.id);
      expect(leaves.length).toBeGreaterThan(0);
      for (const c of leaves) {
        // A journey (travel:) and a page of the book (view:) are the page's to do, a turn of the question (focus::
        // Trade, a page, Back) the session's (OR-1455: a talk drawn is the engine's question); else the engine's.
        const own = /^(travel|view|focus):/.test(c.command ?? '');
        const engine = !c.command || own || offered.has(c.command);
        expect([c.label, engine, !!c.command !== !!c.disabled]).toEqual([c.label, true, true]);
        // Each of a kind, but a shut row of the trade's own (what cannot be had today: TradeQuestion, trade:…).
        if (!own && !c.id.startsWith('trade:')) { expect([c.label, !!c.does]).toEqual([c.label, true]); }
      }
    }
    const talk = menus[1]!.talk!, counter = frame.screen.trade!.find(c => c.id === 'region__s2_merchant')!;
    const { wares } = Wares.of(counter, talk.replies);
    expect(wares.filter(x => x.stock > 0).every(x => x.buy && x.buy.targets?.includes(x.kind))).toBe(true);
  }, 120000);
  // A hex of the map is gone to as the land says (LandModel.goes), never as the page makes an id of it: each one the
  // map offers to set out for is a place the engine plans a journey to.
  it('on the map go where the engine can plan a journey', async () => {
    const w = await WorldAssembler.assemble('a1', NodeBundleSource.shared, {});
    const s = await PlaySession.start(w.path, 'a1', w.source);
    const screen = Glanced.of(s).frame().screen, land = screen.region!.land!;
    const offered = land.known.map(cell => MapView.way(screen, `hex:${cell}`).go).filter(c => c?.command);
    expect(offered.length).toBeGreaterThan(0);
    for (const go of offered) {
      expect(go!.command).toStartWith('travel:');
      const to = go!.command!.slice('travel:'.length);
      expect([to, !!Itineraries.plan(s.campaign, to)]).toEqual([to, true]);
    }
    // And one is set out on, as the map does: a plan alone would not find a journey the campaign refuses. It may be
    // met on the way (a road's meeting stops it); it is never refused.
    const to = offered[0]!.command!.slice('travel:'.length), from = s.campaign.world.one('at', 'party');
    const done = await Travel.go({ campaign: s.campaign, perform: (c: string) => Played.perform(s, c) }, to);
    expect(done.legs.length).toBeGreaterThan(0);
    expect(s.campaign.world.one('at', 'party')).not.toBe(from);
  }, 120000);
});
