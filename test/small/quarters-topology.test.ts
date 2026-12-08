import { describe, expect, it } from 'bun:test';
import { RegionQuarters } from '../../src/world/region-quarters';
import type { Region } from '../../src/world/region-writer';

// Ways follow topology (the owner, 9 December: "we should never show more than four items" on a page; OR-8098's
// remainder, OR-8006's root): a town's places in a quarter apart from the green open off that quarter's heart, never
// off the green. A town of the table's least places, written as its writers write them: the shops off the green by
// their doors (no open place of their own, so the market street is made for them), the waterside and the home fields
// by paths, the boat-sheds and the drill-yard by their own ways; and, in a part of its own (the company's), the
// corn-store under it, the churchyard, and the Hall's forecourt by its avenue (which stays the green's: OR-8151).
// Read as lines, no world.
const t = 's1', town = { id: t, name: 'Lowmouth' } as unknown as Region['settlements'][number];
const region = { settlements: [town] } as unknown as Region;
const body = [
  `  Place ${t} "Lowmouth" is settlement within region at 1, 1.`,
  `  Place ${t}_green "the landing at Lowmouth" is room within ${t} at 1, 1.`,
  `  Place ${t}_inn "the Lucky Phoenix" is building within ${t}.`,
  `  Place ${t}_shrine "the shrine of Nodens" is room within ${t} at 0, 1.`,
  `  Passage ${t}_shrine_door "the shrine porch" is doorway between ${t}_shrine and ${t}_green.`,
  ...['shop', 'chandlery', 'herbs'].flatMap(r => [`  Place ${t}_${r} "the ${r}" is room within ${t} at 2, 1.`,
    `  Passage ${t}_${r}_door "the ${r} door" is door between ${t}_${r} and ${t}_green.`]),
  ...['waterside', 'fields'].flatMap(r => [`  Place ${t}_${r} "the ${r}" is room within ${t} at 3, 1.`,
    `  Passage ${t}_${r}_way "the way to the ${r}" is path between ${t}_green and ${t}_${r}.`]),
  `  Place ${t}_sheds "the boat-sheds" is room within ${t} at 3, 2.`,
  `  Passage ${t}_sheds_way "the door of the boat-sheds" is door between ${t}_green and ${t}_sheds.`,
  `  Place ${t}_drill "the drill-yard" is room within ${t} at 3, 2.`,
  `  Passage ${t}_drill_gate "the yard gate" is door between ${t}_drill and ${t}_green.`];
const company = [
  `  Place ${t}_u_store "the old corn-store" is room within ${t} at 0, 1 indoors.`,
  `  Passage ${t}_u_store_door "the corn-store door" is door between ${t}_green and ${t}_u_store.`,
  `  Place ${t}_u_yard "the churchyard" is room within ${t} at 1, 2 outdoors.`,
  `  Passage ${t}_u_yard_gate "the lych-gate" is gate between ${t}_green and ${t}_u_yard.`,
  `  Place ${t}_manor_front "the forecourt of Lowmouth Hall" is room within ${t}_manor at 1, 1 outdoors.`,
  `  Passage ${t}_manor_avenue "the avenue" is path between ${t}_green and ${t}_manor_front taking 10 minutes.`];
// Each passage's two sides, by its id.
const sides = (lines: string[]) => Object.fromEntries(lines.flatMap(l =>
  /Passage (\S+) .* between (\S+) and (\S+?)\b/.exec(l)?.slice(1, 4) ?? []).reduce<[string, string[]][]>(
  (out, x, i, all) => i % 3 ? out : [...out, [x, [all[i + 1]!, all[i + 2]!].sort()]], []));

describe('a town\'s ways follow its quarters', () => {
  it('opens each place of another quarter off that quarter\'s heart, and makes the market its street', () => {
    const laid = RegionQuarters.laidOut(region, body), ways = sides(laid);
    expect(ways[`${t}_shop_door`]).toEqual([`${t}_q_market_way`, `${t}_shop`]);
    expect(ways[`${t}_herbs_door`]).toEqual([`${t}_herbs`, `${t}_q_market_way`]);
    expect(ways[`${t}_sheds_way`]).toEqual([`${t}_sheds`, `${t}_waterside`]);
    expect(ways[`${t}_drill_gate`]).toEqual([`${t}_drill`, `${t}_fields`]);
    // The green keeps its own (the shrine) and one way to each other quarter's heart.
    expect(ways[`${t}_shrine_door`]).toEqual([`${t}_green`, `${t}_shrine`]);
    expect(ways[`${t}_q_market_path`]).toEqual([`${t}_green`, `${t}_q_market_way`]);
    expect(ways[`${t}_waterside_way`]).toEqual([`${t}_green`, `${t}_waterside`]);
    const green = Object.values(ways).filter(s => s.includes(`${t}_green`)).length;
    expect(green).toBe(4);
    expect(laid).toContain(`  Place ${t}_q_market_way "the market street" is room within ${t}.`);
    expect(laid.some(l => l.includes(`heartOf(${t}_q_market, ${t}_q_market_way)`))).toBe(true);
  });
  it('does so for the company\'s part too: the corn-store off the market street, the Hall\'s avenue on the green', () => {
    const ways = sides(RegionQuarters.repointed(region, body, company));
    expect(ways[`${t}_u_store_door`]).toEqual([`${t}_q_market_way`, `${t}_u_store`]);
    // The Hall's avenue stays on the green until a way about a town takes a short walk's minutes (OR-8151).
    expect(ways[`${t}_manor_avenue`]).toEqual([`${t}_green`, `${t}_manor_front`]);
    // The churchyard is the green's, named whole, whatever its last word (a yard is the waterside's).
    expect(ways[`${t}_u_yard_gate`]).toEqual([`${t}_green`, `${t}_u_yard`]);
  });
  it('leaves a town of fewer places than the table\'s least as it was', () => {
    const small = body.slice(0, 7);
    expect(RegionQuarters.laidOut(region, small)).toEqual(small);
  });
});
