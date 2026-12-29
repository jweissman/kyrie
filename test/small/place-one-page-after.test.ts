import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { MenuTree } from '../../src/frame/menu-tree';
import { AskedRows } from '../support/asked-rows';
import { PlaceQuestion } from '../../src/frame/place-question';
import { TimeRow } from '../../src/frame/time-row';
import { WaysRow } from '../../src/frame/ways-row';
import { Itineraries } from '../../src/presentation/itinerary';
import type { Frame } from '../../src/creation/protocol';

// The rest past the four is one flat page (OR-7989; AGENTS.md: "Unfolding menus only in a fight. Elsewhere rows are
// one flat level"). The phone's cold round had spent a third of its presses paging four-row menus, the hill's way the
// fifth page under Something else… › Something else… › Other ways from here…, and the whole town stood in every
// place's ways (MenuModel.around: the shrine one press from the hilltop). A small town's square: six ways out of it,
// a yard two steps off by the lane, a dog, a well and a cart. Something else… turns to one page, every other row on it
// under its kind's heading, the ways first and those not yet taken first among them; the yard two steps off is no way
// of the square's; the four are the engine's offer as before.
const town = `
  Place town "Ash" is settlement.
  Place square "the square" is room within town outdoors.
  Place lane "the lane" is room within town outdoors.
  Place yard "the back yard" is room within town outdoors.
  Place shrine "the shrine" is room within town indoors.
  Place smithy "the smithy" is room within town indoors.
  Place byre "the byre" is room within town indoors.
  Place loft "the loft" is room within town indoors.
  Place quay "the quay" is room within town outdoors.
  Passage lane_way "the lane" is path between square and lane.
  Passage yard_gate "the yard gate" is path between lane and yard.
  Passage shrine_door "the shrine door" is door between square and shrine.
  Passage smithy_door "the smithy door" is door between square and smithy.
  Passage byre_door "the byre door" is door between square and byre.
  Passage loft_stair "the loft stair" is stair between square and loft.
  Passage quay_way "the quay steps" is path between square and quay.
  Thing well "the well" at square { State full "The well is full.". Change draw "Draw a bucket" from full to full. }
  Thing cart "a cart" at square { State empty "An empty cart.". State loaded "A loaded cart.".
    Change load "Load the cart" from empty to loaded. }
  Person dog "Fly" at square { Role "a yard dog". Species dog. Peaceable. }
  Action look_quay "Look down at the water" at square {
    Time 5 minutes.
    Result "Below the square the tide is in. {{quay}} runs out over it, and nobody is on it.".
  }
  Company party "You" of 1 at square.
  Goal false.`;
// More people to talk to than two pages hold, who are never gathered (Gathering), then what there is to do and the
// waits: a later page turns to more than one kind.
const cellar = `
  Place cellar "the cellar" is room indoors.
  ${['stair', 'arch'].map(w => `Place past_${w} "the ${w} room" is room indoors.
  Passage ${w} "the ${w}" is path between cellar and past_${w}.`).join('\n')}
  ${['Ash', 'Bess', 'Cob', 'Dash', 'Elf', 'Fly', 'Gyp', 'Hob'].map(n => `Person ${n.toLowerCase()} "${n}" at cellar {
    Role "a cellarman". Ancestry human. Calling warrior. Peaceable. Pronouns he. }
  Topic of_${n.toLowerCase()} with ${n.toLowerCase()} "Ask ${n} about the casks" when true once {
    Says "'Full,' says ${n}.". }`).join('\n')}
  ${['chest', 'crate', 'barrel'].map(x => `Thing ${x} "a ${x}" at cellar {
    State shut "A shut ${x}.". State open "An open ${x}.". Change pry "Pry the ${x} open" from shut to open. }`).join('\n')}
  Company party "You" of 1 at cellar.
  Goal false.`;
// The screen as the page is given it, the town's walks charted (Itineraries.charted).
const framed = (t: Tiny) => MenuTree.framed({ screen: Itineraries.charted(t.campaign, t.screen), leaf: t.leaf } as
  unknown as Frame);
const page = (t: Tiny, n: number) => MenuTree.question(framed(t), { kind: 'place', page: n }).place!;
// The ways past the four: those the first page's More ways… asks for one of (WaysRow), then those on the page after.
const waysPast = (t: Tiny, frame = framed(t)) => {
  const at = (n: number) => MenuTree.question(frame, { kind: 'place', page: n }).place!, first = at(0);
  return [...AskedRows.whole(frame, first.rows.filter(r => r.id === WaysRow.id)),
    ...Array.from({ length: first.page.of - 1 }, (_, i) => at(i + 1).rows).flat()]
    .filter(r => r.tone === 'way' && r.id !== PlaceQuestion.back);
};
describe('the rest past the four', () => {
  it('is one list four at a time, by kind, the ways first: no page under a page, no other place of the town', async () => {
    const t = await Tiny.start(town, { pages: true, horizon: ['probing'] });
    // The back yard known, two steps off by the lane: a walk of the town's (Itineraries.around).
    await t.play('To the lane'); await t.play('To the back yard'); await t.play('To the lane'); await t.play('To the square');
    const first = page(t, 0), after = page(t, 1);
    // The four are the engine's offer, in its order.
    const offer = t.glance.offer!.primary.slice(0, 4).map(o => o.command ?? o.choice);
    expect(first.rows.slice(0, first.promoted).map(r => r.command ?? r.id)).toEqual(offer);
    // No page turned on from the four (doc/design/menu-items.md rule 4: every lens out, the rest a lens away): the
    // pages past them the lenses' own, the rest three at a time and Back the fourth (OR-8098; OR-8724, the way back
    // off the rail), the next page, no kind folded into pages of its own.
    expect(first.controls).toEqual([]);
    const all = Array.from({ length: first.page.of - 1 }, (_, i) => page(t, i + 1));
    expect(all.every(p => p.rows.length <= 4 && p.rows.at(-1)?.id === PlaceQuestion.back)).toBe(true);
    expect([after.back?.id, after.back?.command]).toEqual([PlaceQuestion.back, 'focus:page:0']);
    expect(after.controls.map(c => c.id)).not.toContain(PlaceQuestion.back);
    expect(all.flatMap(p => p.rows.slice(0, -1)).filter(r => r.id.startsWith('place:kind:')
      || /^focus:page:/.test(r.command ?? ''))).toEqual([]);
    // The ways first, every one the four do not lead with behind the row More ways… (28 December, DR-510, OR-13415),
    // the other kinds on the page after; the cellar below, whose ways are too many for that, leads that page with them.
    const behind = AskedRows.whole(framed(t), first.rows.filter(r => r.id === WaysRow.id));
    expect(behind.length).toBeGreaterThan(0);
    expect(waysPast(t).map(r => r.id)).toEqual(behind.filter(r => r.tone === 'way').map(r => r.id));
    expect(after.groups?.[0]).toEqual({ label: 'Time', at: 0 });
    // Every way of the square's own is on a page, or named by More ways… on the first; the back yard, two steps off by
    // the lane, is on none.
    const drawn = new Set(AskedRows.whole(framed(t), [...first.rows, ...all.flatMap(p => p.rows)])
      .flatMap(r => [r.id, r.command ?? '']));
    expect(t.screen.exits.map(e => e.id).filter(id => !drawn.has(id))).toEqual([]);
    expect((t.screen.around ?? []).map(d => d.id)).toContain('t__yard');
    expect(drawn.has('travel:t__yard')).toBe(false);
    // The arrow of a page turned on to never falls to a line of its own (OR-12480; a phone's sheets, 27 December).
    const turns = [first, ...all].flatMap(p => [...p.controls, ...p.rows, ...p.lens ? [p.lens] : []]).map(r => r.label).filter(l => l.endsWith('›'));
    expect(turns.length).toBeGreaterThan(0);
    expect(turns.filter(l => !l.endsWith('\u00a0›'))).toEqual([]);
  });
  // "Ways ›" had turned to a chest to break open, a way's trap over it (impatient-presser-v3-10, P39; OR-13161).
  it('turns on from a later page by every kind the pages after it hold', async () => {
    const t = await Tiny.start(cellar, { pages: true, horizon: ['probing', 'inhabitants'] });
    const all = Array.from({ length: page(t, 0).page.of }, (_, i) => page(t, i));
    expect(all[1]!.groups?.[0]).toEqual({ label: 'Ways from here', at: 0 });
    const turn = (p?: (typeof all)[number]) => [...p?.controls ?? [], ...p?.rows ?? []]
      .find(r => r.id === PlaceQuestion.more);
    // The pages after one, to the end of its own run: each turned to from the one before.
    const after = (i: number): typeof all => (turn(all[i]) ? [all[i + 1]!, ...after(i + 1)] : []);
    const kinds = (i: number) => [...new Set(after(i).flatMap(p => (p.groups ?? []).map(g =>
      g.label.replace(/ (from here|here)$/, '').toLowerCase())))];
    const later = all.flatMap((p, i) => (i && turn(p) ? [{ said: turn(p)!.label.toLowerCase(), left: kinds(i) }] : []));
    expect(later.length).toBeGreaterThan(0);
    expect(later.filter(({ said, left }) => said !== 'next page' && !left.every(k => said.includes(k)))).toEqual([]);
    expect(later.some(({ left }) => left.length > 1)).toBe(true);
  });
  it('leads its ways with those not yet taken, a way been along after them', async () => {
    const t = await Tiny.start(town, { pages: true, horizon: ['probing'] });
    await t.play('To the quay');
    await t.play('To the square');
    const ways = waysPast(t);
    const quay = ways.findIndex(r => r.id === 'exit:t__quay');
    const fresh = (id: string) => t.screen.exits.some(e => e.id === id && !e.visited);
    // Unless the four hold it, the quay stands behind every way not yet taken on the page.
    expect(quay < 0 || !ways.slice(quay + 1).some(r => fresh(r.id))).toBe(true);
    expect(ways.filter(r => fresh(r.id)).length).toBeGreaterThan(0);
  });
  // A search of the place is the place's act, never the company's own (OR-10650): it had stood on Yourself's pages.
  it('has a search of the place among its things, and never on the pages of the company\'s own', async () => {
    const t = await Tiny.start(town, { pages: true, horizon: ['discovery', 'probing'] });
    await t.play('To the shrine');
    const first = page(t, 0), own = first.page.own ?? first.page.of;
    const at = Array.from({ length: first.page.of }, (_, n) => n)
      .filter(n => page(t, n).rows.some(r => r.does === 'search'));
    expect(at.length).toBeGreaterThan(0);
    expect(at.filter(n => n >= own)).toEqual([]);
    expect(first.page.of).toBeGreaterThan(own);
  });
  // Waits are the time lens's and an act done at the place the place's, never the company's own (OR-8658; the owner:
  // "'waiting' doesn't count as 'yourself'"): what binds no place is all Yourself holds.
  it('has waits under Time, an act done at the place among its things, and neither among the company\'s own', async () => {
    // More to do in the square itself than its first page leads with.
    const acts = ['sky', 'smoke', 'gulls', 'road'].map(x => `  Action look_${x} "Watch the ${x}" at square {
      Time 5 minutes. Result "Nothing changes: the ${x} is as it was.".
    }
`).join('');
    const t = await Tiny.start(town.replace('  Company party', `${acts}  Company party`), { pages: true, horizon: ['discovery', 'probing'] });
    const first = page(t, 0), own = first.page.own ?? first.page.of;
    // Each row past the four, under the heading it stands beneath.
    const under = Array.from({ length: first.page.of }, (_, n) => page(t, n)).slice(1).flatMap((q, i) =>
      q.rows.map((r, at) => ({ r, page: i + 1, head: (q.groups ?? []).findLast(g => g.at <= at)?.label })));
    const heads = (does: RegExp) => [...new Set(under.filter(x => does.test(x.r.does ?? '')).map(x => x.head))];
    expect([under.filter(x => x.r.id === TimeRow.id).map(x => x.head), heads(/^(wait|rest|camp)/)]).toEqual([['Time'], []]);
    expect(heads(/look_/)).toEqual(['Things here']);
    expect(under.filter(x => x.page >= own && !!x.r.binds?.site)).toEqual([]);
  });
  // A held aim's way (Glance.aimed) is the page's first way, never folded: the gold-follower's corn-store had been four
  // presses deep, Something else… › Something else… › Other ways from here… › More of… (OR-7989). And a walk of the
  // town's an aim names stays among the ways though it is no step of this place's.
  it('puts a way an aim names first among its ways, a walk of the town\'s among them', async () => {
    const t = await Tiny.start(town, { pages: true, horizon: ['probing'] });
    await t.play('To the lane'); await t.play('To the back yard'); await t.play('To the lane'); await t.play('To the square');
    const four = new Set(page(t, 0).rows.slice(0, 4).map(r => r.id));
    const held = t.screen.exits.map(e => e.id).filter(id => !four.has(id)).at(-1)!;
    const f = framed(t), aimed = [held, 'travel:t__yard'];
    const leaf = { ...f.leaf, glance: { ...f.leaf.glance!, aimed } } as Frame['leaf'];
    // After the way of the first page that gave its place to More ways….
    expect(waysPast(t, { ...f, leaf }).slice(1, 3).map(r => r.id).sort()).toEqual([held, 'travel:t__yard'].sort());
  });
  // A way the act just done told of by name (Glance.pointed, TellingPoints) leads the ways past the four, as the
  // hill-path after Look up at the hill (OR-8006: it had stood eighteenth of twenty-one); the four are the offer's.
  it('leads its ways with the one the act just done told of', async () => {
    const t = await Tiny.start(town, { pages: true, horizon: ['probing'] });
    await t.perform('t__look_quay(party,t__square)');
    expect(t.glance.pointed).toEqual(['exit:t__quay']);
    const first = page(t, 0), led = first.rows.map(r => r.id);
    expect(led.includes('exit:t__quay') || waysPast(t)[0]?.id === 'exit:t__quay').toBe(true);
    expect(led.slice(0, first.promoted)).toEqual(t.glance.offer!.primary.slice(0, first.promoted).map(o => o.choice));
  });
});
