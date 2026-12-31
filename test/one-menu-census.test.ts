import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../src/cli/play-tool';
import { Runner } from '../src/cli/runner';
import { ScreenModel } from '../src/ui/screen-model';
import { Itineraries } from '../src/presentation/itinerary';
import { MenuTree } from '../src/frame/menu-tree';
import type { Frame } from '../src/creation/protocol';
import { AsMeant } from './support/as-meant';
import { FavourAsked } from './support/favour-asked';
import { HonestPlayer } from './support/honest-player';
import { MenuCensus, type Counted } from './support/menu-census';
import { ContinuityCensus } from '../scripts/continuity-census';
import kept from '../ratchets.json';
import { TownCensus } from './support/town-census';
import { PageCensus, type Kind, type Page } from './support/page-census';
import { PageWalks } from './support/page-walks';
import { MarkedLeft } from '../scripts/marked-left';
import { Wounded } from './support/wounded';
import { MapHad } from './support/map-had';

// One page, one menu, strict four (the owner's playtest of 27 November, OR-1490): on every resting page of the census's
// walks (the warrior's golden walk, which is the first hour, the cold mage's, eighty steps of the gold-follower), on a
// life that has earned nothing, the page drawn whole (MenuCensus) holds exactly one menu, every row in it is the
// engine's (its four, or the place's question: its pages and Something else…), none of the page's own, and at most four
// of them promoted. Every lens out on the rail from the start, folded behind the diamond (the owner, 15 December,
// OR-8629; the compass and the book the character's own from the start, OR-1880; the mage, a scholar, has the
// journal), and every
// act the lenses would have given within reach of the one menu (MenuCensus.unreached), every row past the four a lens
// away (MenuCensus.unlensed: no More… at rest, doc/design/menu-items.md rule 4), and every row's words naming
// what it is done to, none empty or ending unfinished (MenuCensus.unnamed, OR-8081); and no act the menu offers, on
// any of its pages, leaves the hex the company stands in, the map's own rows apart (MenuCensus.crossing: OR-652, the
// owner's crossing). The census is printed,
// for the commit to quote.
// What the walks met of the hex's edge (OR-652): the acts across it the world held open, by walk, and any the menu
// offered (MenuCensus.crossing), read after every walk.
const met = new Map<string, number>(), crossings: string[] = [];
// And marked acts left out of a full four, read of the same pages as the walks play (MarkedLeft.page), by walk.
const marked = new Map<string, ReturnType<typeof MarkedLeft.sum>>();
describe('every resting page of the census walks', () => {
  for (const w of ContinuityCensus.walks) {
    it(`${w.name}: one menu, the engine's rows, four promoted at most, the lenses' acts reached`, async () => {
      const { journey } = await PlayTool.start(PlayTool.parse(['--world', 'iscoed', '--as', w.as]));
      // The map not had yet, as in any life below the fourth level begun in the reference country: one begun in
      // Iscoed's comes with it (OR-11254).
      MapHad.without(journey.session.campaign);
      const s = journey.session, r = new Runner(s), honest = new HonestPlayer(s), wrong: string[] = [];
      // The wolves and the hounds of Redkeep worn down for the gold's walk: on the SRD's blows (OR-11018) they are
      // beyond a lone warrior, who turns back at the gate and stands the rest of her eighty steps in the taproom. The
      // walk is of the pages, those of the keep among them.
      if (!w.lines) { for (const band of ['region__w5_wolves', 'region__w5_denned']) { Wounded.at(s.campaign, band); } }
      const turns = w.lines ? ContinuityCensus.lines(w.lines) : Array.from({ length: w.steps ?? 0 }, () => '');
      const pages: Counted[] = [], paged: { at: string; of: number; top: number }[] = [];
      let across = 0, said: Awaited<ReturnType<typeof AsMeant.ask>> | undefined;
      const left: ReturnType<typeof MarkedLeft.page>[] = [];
      for (const [turn, line] of turns.entries()) {
        // Whoever goes along and asks a favour is answered before the next line, as a player would (OR-11135); and
        // before the gold's next step, for its answers stand on the page of every place come to until it is: Carlin's
        // had made the crypt under Porthalen a page longer (OR-11931). The gold's follower looks at the page again
        // then: where the favour was the page's first, it had pressed the answer a second time (OR-12411).
        if (await FavourAsked.answered(r, w.lines ? said : r.said())) { honest.glanced.look(); }
        if (w.lines) { said = await AsMeant.ask(r, line); } else if (!await honest.step()) { break; }
        if (!w.lines) { r.said(); }
        const leaf = r.leaf;
        // A line refused turns no page: the one before it had been read again for each of thirteen (OR-14040).
        if (!said || !('error' in said)) { left.push(MarkedLeft.page(s, leaf?.glance)); }
        if (!leaf?.glance || !s.campaign.running || s.focus.kind !== 'place') { continue; }
        const screen = Itineraries.charted(s.campaign, ScreenModel.build(s.campaign)), at = { screen, leaf };
        const framed = MenuTree.framed({ entries: [], ...at } as unknown as Frame);
        const frame = { ...framed, question: MenuTree.question(framed, s.focus, s.conversation) } as Frame;
        const c = MenuCensus.count(MenuCensus.html(frame));
        pages.push(c);
        const place = frame.question?.place;
        if (place) { paged.push({ at: screen.place.id, of: place.page.of, top: place.page.top ?? place.page.of }); }
        const lost = MenuCensus.unreached(frame), unnamed = MenuCensus.unnamed(frame);
        const crossed = MenuCensus.crossing(s.campaign, frame);
        across += MenuCensus.across(s.campaign).length;
        const crowded = MenuCensus.crowded(frame), unlensed = MenuCensus.unlensed(frame);
        const unfaced = MenuCensus.unfaced(frame), undrawn = MenuCensus.undrawn(frame);
        const why = [c.menus !== 1 ? `${c.menus} menus (${c.holders.join(' ')})` : '',
          c.promoted > 4 ? `${c.promoted} promoted` : '', c.sources.opener ? `${c.sources.opener} rows of the page's own` : '',
          lost.length ? `out of reach: ${lost.join('; ')}` : '',
          unnamed.length ? `words naming nothing: ${unnamed.join('; ')}` : '',
          crowded.length ? `more than four, or a turning row: ${crowded.join('; ')}` : '',
          unfaced.length ? `about a danger here, out of reach: ${unfaced.join('; ')}` : '',
          undrawn.length ? `in the dark, turned to by nothing: ${undrawn.join('; ')}` : '',
          unlensed.length ? `past the four and a lens away from none: ${unlensed.join('; ')}` : ''].filter(Boolean);
        crossings.push(...crossed.map(x => `${w.name} t${turn} ${screen.place.id}: ${x}`));
        if (why.length) { wrong.push(`t${turn} ${screen.place.id}: ${why.join(', ')}`); }
      }
      const sum = (f: (c: Counted) => number) => pages.reduce((n, c) => n + f(c), 0);
      console.log(`${w.name}: ${pages.length} pages; menus ${sum(c => c.menus)} (pages with more than one `
        + `${pages.filter(c => c.menus > 1).length}); rows offer ${sum(c => c.sources.offer ?? 0)}, question `
        + `${sum(c => c.sources.question ?? 0)}, the page's own ${sum(c => c.sources.opener ?? 0)}; most promoted `
        + `${Math.max(0, ...pages.map(c => c.promoted))}; rails ${pages.filter(c => c.rail).length}`);
      // Pages per place (OR-1495): all of them, and those Something else… turns through before coming round.
      // Each place once (MenuCensus.perPlace): read by the turn until 28 December, a walk that came home to a town's
      // hub read higher than one that ended in a ruin, and no page had grown.
      const { mean, by } = MenuCensus.perPlace(paged);
      console.log(`${w.name}: pages per place ${mean} (most ${Math.max(0, ...paged.map(p => p.of))}), turned through `
        + `${MenuCensus.perPlace(paged.map(p => ({ at: p.at, of: p.top }))).mean} (most ${Math.max(0,
          ...paged.map(p => p.top))}); ${[...by].map(([at, n]) => `${at} ${n.toFixed(1)}`).join(', ')}`);
      expect(pages.length).toBeGreaterThan(turns.length / 4);
      // Since OR-8098 the pages are four rows at most, a page for each kind, turned by the frame's own controls: pages
      // per place held by a ratchet that only falls (the lead's ceiling is six; a town's hub of twenty-odd ways is what
      // holds it above: before OR-1495 Something else… had turned through 10.2, 6.9 and 8.8). Raised on purpose on 19
      // December by OR-8724 (doc/design/menu-items.md rule 3, "Back is the fourth"): every page after the four holds
      // three acts and Back, so the same rows take a third more pages (gold 7.7 to 9, mage 6 to 7, warrior 7.5 to 9.2).
      // Lowered on 28 December (gold 7.5, mage 6.9, warrior 8.7): a kind begins where the last page has room (OR-8658).
      // Counted by the place since the same day, each place once (MenuCensus.perPlace), and no more by the turn: main's
      // own readings so are the bars: gold 6.1, then 5.8 with the fights of the same day, mage 6.1 and warrior 6.9. A
      // town's green alone is past thirteen pages (OR-10847).
      // The gold's, which goes where the page leads, over the same named places whatever way it takes, each as first
      // come to (MenuCensus.alike): when its lead went on into the deep, 5.8 read as 6.1 with the pages of no place
      // grown. So no place's pages may grow (test/menu-places.json, the figures of the batch before, 25 December, with
      // Carlin along in the adit); one that falls is written lower.
      const alike = w.lines ? undefined : MenuCensus.alike(paged);
      if (alike) {
        console.log(`${w.name}: pages over the places kept ${alike.mean}; not kept: ${alike.unkept.join(', ') || 'none'}`);
        expect(alike.grown).toEqual([]);
      } else {
        const ceiling = (kept as Record<string, { value: number } | undefined>)[`menu-pages.${w.name}`]?.value ?? 6;
        expect(Number(mean)).toBeLessThanOrEqual(ceiling);
      }
      console.log(`${w.name}: acts across the hex held open by the world: ${across}`);
      met.set(w.name, across);
      marked.set(w.name, MarkedLeft.sum(left));
      expect(wrong).toEqual([]);
    }, 900000);
  }
  // The owner's crossing (OR-652: one act in a fresh life's first town had carried the company to a site more than a
  // hex off, the map never opened): on every walk the world holds ways into the next hexes open, and the menu offers
  // none of them, nor any act whose own changes cross, nor a journey whose end does; only the map goes across.
  it('offers no act that leaves the hex while the map is shut, on every walk', () => {
    expect([...met.keys()]).toEqual(ContinuityCensus.walks.map(w => w.name));
    expect([...met.values()].every(n => n > 0)).toBe(true);
    expect(crossings).toEqual([]);
  });
});
// Marked acts preferred for the four as a general matter (the owner, 1 December): on every resting page of the census
// walks whose four are full, a marked act left under a lens while an unmarked one leads is counted, by the unmarked
// one's reason, and the count only falls. 19 on main before the company's needs were weighed with what is here to be
// done (15 of them a need, "Tend Gesk" for the mage's last twenty turns), 13 after: what is left is the talk had, the
// held aims, and needs beside marked ways the two-ways rule holds back (a column of ways is no choice). 4 once the
// four are read as a page draws them: an aim's journey across the hex with no map carried is on no page, and had
// counted for "Set out for Reedbridge" over the dues-receipt once it was said rather than gold (OR-7112: 14).
// Read of the census walks above as they play (OR-9510), where test/marked-left had played the same three again.
describe('marked acts left out of a full four', () => {
  it('fall, over the census walks', () => {
    expect([...marked.keys()]).toEqual(ContinuityCensus.walks.map(w => w.name));
    // Held over the walks played by their lines: test/marked-left had read the gold-follower's walk off a runner
    // never asked, its leaf none, so that walk had never counted. Read now, it is printed and not yet held (OR-9564).
    const held = ContinuityCensus.walks.filter(w => w.lines).map(w => marked.get(w.name)!);
    const breaches = held.reduce((n, r) => n + r.breaches, 0), plain = held.reduce((n, r) => n + r.plain, 0);
    console.log('marked left out of a full four', JSON.stringify({ breaches, plain, walks: Object.fromEntries(marked) }));
    expect(breaches).toBeLessThanOrEqual(kept['marked-left.breaches'].value);
    // As the page is seen, an act led for what it is plain beside them: 21 on 28 December, when it stopped bearing an
    // exploration nothing drew (OR-10742), and 4 once a plain act gives its place to a marked one (OR-10746).
    expect(plain).toBeLessThanOrEqual(kept['marked-left.plain'].value);
    // Those left lead for a reason that outweighs a mark: the talk under way, and the player's own held aim.
    expect(held.flatMap(r => Object.keys(r.by)).filter(why => why !== 'talking' && why !== 'held')).toEqual([]);
  });
});
// And the town's ways themselves (OR-8098, ways follow topology): see TownCensus. The heart's ways within the town
// alone since 17 December (a road to another country is the map's), measured then: s0 7, iscoed 10, a1 11.
describe('every place of the first town is reached by the ways its pages offer', () => {
  it('s0', () => TownCensus.census('s0', 7), 60000);
  it('iscoed', () => TownCensus.census('iscoed', 10), 60000);
  it('a1', () => TownCensus.census('a1', 11), 60000);
});
// OR-8098's census (doc/design/menu-items.md, "How it is held"): every page of the census walks, of every kind (the
// opening, the place at rest and each lens over it, a talk, a trade, a fight), drawn as the page draws it and every
// menu action item on it counted (PageCensus): the items past four (rule 2), the phantoms, items that are none of the
// question's rows (rule 1), the repeated intentions among the four at rest (rule 5), and the pages that carry a list
// hint (rule 10, sparing). Each sum by kind is a ratchet that only falls (ratchets.json, page-census.<kind>.<measure>),
// zero its target but for the lists; the breakdown is printed for the commit to quote, and shows each fix lowering
// its line. The walks are four lives of the census's worlds and Porthalen's counter (PageWalks).
const census = (key: string): number =>
  (kept as Record<string, { value: number } | undefined>)[`page-census.${key}`]?.value ?? 0;
const walked: Page[] = [];
describe('every page of the census walks, by its kind', () => {
  for (const life of PageWalks.lives) {
    it(`${life.name}: walked through the page's own host`, async () => {
      const w = await PageWalks.life(life);
      walked.push(...w.pages);
      expect(w.frames).toBeGreaterThan(PageWalks.steps);
    }, 300000);
  }
  it('Porthalen\'s counter: traded through', async () => {
    const w = await PageWalks.trade();
    walked.push(...w.pages);
    expect(w.pages.some(p => p.kind === 'trade')).toBe(true);
  }, 120000);
  it('holds each kind\'s items past four, phantoms, repeated intentions and lists to their ratchets', () => {
    const t = PageCensus.tally(walked), over: string[] = [];
    for (const kind of PageCensus.kinds) {
      const k = t[kind];
      console.log(`${kind}: ${k.pages} pages; past four ${k.over}, phantoms ${k.phantoms}, repeated intentions `
        + `${k.repeats}, lists ${k.lists}; most ${k.most}${k.examples.length ? `; e.g. ${k.examples[0]}` : ''}`);
      for (const [measure, n] of Object.entries({ over: k.over, phantoms: k.phantoms, repeats: k.repeats,
        lists: k.lists })) {
        const most = census(`${kind}.${measure}`);
        if (n > most) { over.push(`${kind}.${measure} ${n} (kept ${most})`); }
      }
    }
    // The pages where a second row of one intention stood because nothing of another had a reason to be offered (rule
    // 5's own exception, PageCensus.another): printed, and held by a ratchet of their own, so that it cannot grow
    // unseen. The orrery's gear, the aim's step, and a topaz beside it, at the adit's mouth.
    const allowed = PageCensus.kinds.flatMap(k => t[k].allowed);
    console.log(`let by, nothing of another intention there to offer: ${allowed.length} pages`, allowed);
    expect(allowed.length).toBeLessThanOrEqual(kept['menu-exceptions.repeats'].value);
    // Every kind the walks are to reach, reached.
    expect((['rest', 'self', 'lens', 'talk', 'trade', 'fight'] as Kind[]).filter(k => !t[k].pages)).toEqual([]);
    expect(over).toEqual([]);
  });
});
