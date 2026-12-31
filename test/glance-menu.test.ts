import { beforeAll, describe, expect, it } from 'bun:test';
import { Glanced } from './support/glanced';
import { MenuModel } from '../src/frame/menu-model';
import { QuestionMenu } from '../src/frame/question-menu';
import { Routes } from '../src/ui/route';
import type { Frame } from '../src/creation/protocol';
import { BoundSite } from './support/bound-site';

// What the page draws to choose among, with the glance (OWN-18, OWN-19): what the glance leads with comes first (the
// keys' 1, 2 and 3), then everything else as it was, none lost and none twice; every choice the glance does not draw
// is placed under one of the sheets raised over it (Look about, Every way, More); and the place the aim names is
// offered to set out for however far it is, as the engine says (it had been the page matching the aim's words: play 7).
class Menus {
  static ids(frame: Frame): string[] { return QuestionMenu.drawn(frame, 'here', []).choices.map(c => c.id); }
  // The same frame with nothing led with (the aims' places as they are).
  static unglanced(frame: Frame): Frame {
    return { ...frame, leaf: { ...frame.leaf, glance: { ...frame.leaf.glance!, acts: [] } } };
  }
  static check(g: Glanced) {
    const frame = g.frame(), glance = frame.leaf.glance!, menu = QuestionMenu.drawn(frame, 'here', []);
    // A road draws no glance, and keeps its own order.
    expect(Routes.of(frame.screen)).toBeUndefined();
    // In a town or a site, a way out into the country the glance leads with is its own row, opening the map at where it
    // goes, never the world map's row again (OR-159).
    const ids = menu.choices.map(c => c.id), out = (id: string) => id;
    // (Less talk with anyone here, who is talked to by their own plate: the owner, 4 November.)
    const led = [...new Set((menu.leads ?? glance.acts).map(a => out(a.choice)))];
    expect(ids.slice(0, led.length)).toEqual(led);
    expect(glance.ways.map(out).filter(id => !ids.includes(id))).toEqual([]);
    // Every choice the unglanced menu has, and the glance's leads out over the country, each its own row (OR-159).
    expect([...ids].sort()).toEqual([...new Set([...Menus.ids(Menus.unglanced(frame)), ...led])].sort());
    // Each choice is drawn on the glance or under a sheet.
    const sheets = menu.sheets!, drawn = new Set([...led, ...glance.ways.map(out), ...sheets.look,
      ...sheets.ways, ...sheets.more]);
    expect(ids.filter(id => !drawn.has(id))).toEqual([]);
  }
}
describe('the menu at a glance', () => {
  let g: Glanced;
  beforeAll(async () => { g = await Glanced.country('kite'); }, 120000);
  // A walk out to the den on the way: a second alone, past bun's five seconds under a loaded suite.
  it('leads with the glance, keeps every choice, and places the rest under a sheet', async () => {
    Menus.check(g);
    await g.choose(/,region__s2_green\)$/);
    Menus.check(g);
    // Talking to your brother is led with among the rest, the keys' 3 after the aim's gold way out (the owner, 18
    // November) and the company's other work in a town (DR-652), as well as by his likeness (the owner, 12 November:
    // someone with something for the company is among the few things led with, not only on the picture); and the one on
    // the green who would come along (AT-08, MT-15).
    expect([Menus.ids(g.frame()).slice(0, 3), [...QuestionMenu.drawn(g.frame(), 'here', []).leading ?? []]])
      .toEqual([['exit:region__s5_s2_way', 'follow:raidersFolk__bell_sought', 'drover__son#talk'],
        ['drover__son#talk', 'region__s2_u_hand#talk']]);
    expect(QuestionMenu.drawn(g.frame(), 'here', []).sheets!.look).toContain('drover__son#talk');
    await g.to(await BoundSite.of('kite', 'den', 'den'));
    Menus.check(g);
  }, 30000);
  it('offers the place the aims name to set out for beyond the nearest', () => {
    const screen = g.frame().screen, legs = [{ way: 'the road', to: 'x', minutes: 60 }];
    const places = ['Riwustagn', 'Argentumfons', 'a lone tower', 'Lunastagn', 'Murkheald'].map((name, i) =>
      ({ id: `p${i}`, name, minutes: 60 * (i + 1), legs }));
    const shown = MenuModel.destinations({ ...screen, destinations: places } as Frame['screen'], undefined, ['travel:p3']);
    expect(shown.map(c => c.id)).toEqual(['travel:p0', 'travel:p1', 'travel:p2', 'travel:p3', 'view:map']);
    // Nothing the aims name beyond the nearest, and only the nearest.
    expect(MenuModel.destinations({ ...screen, destinations: places } as Frame['screen'], undefined, ['travel:p1'])
      .map(c => c.id)).toEqual(['travel:p0', 'travel:p1', 'travel:p2', 'view:map']);
  });
});
