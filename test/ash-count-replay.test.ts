import { describe, expect, it } from 'bun:test';
import { createHash } from 'crypto';
import { Journey } from '../src/session/journey';
import { Placed } from './support/placed';

// The thirteen ways in whose count.kyr was one template (doc/adventures/shapes-2026-11-28.md §3), each now the Ash's
// Count staged with its own words (data/situations/ash-count, OR-2162), play as they did: each way through the count
// (the coin found; the collectors met and sent off by the coin, the Ash's oath, its tally-board, the place's own way,
// or fought; the board broken; the board triumphant), read as the player has it (the page told, every choice offered,
// the scene's prose, what is seen, known and carried) and digested, is byte for byte the digest of the same walk on
// main before the staging (29 November, 136599fc3). Ids are not read: the kit's are its installation's own.
type Case = [adventure: string, campaign: string, module: string, coin: string, road: string, local: string,
  digest: string, acts: string[]];
const cases: Case[] = [
  ['skeel', 'skeel', 'skeel', 'church', 'coast_road', 'holding(actor, pilchard_pie)',
    'e70755f37825de88', [
      'Lift the loose flagstone behind Lir Who Gives',
      'Offer the green coin as the first wreck payment',
      'Show the company’s place on the Ash board',
      'Hold up the Ash’s grey tally-board',
      'Throw Jago’s pie to the Cawse hounds',
      'Keep Jory Bracken from claiming the shipwrecked']],
  ['skerrow', 'skerrow', 'skerrow', 'lamp_room', 'shore_road', 'lined(actor)',
    'f00abb41182d5ab4', [
      'Lift the brass-edged tile under the lamp-room mat',
      'Offer the old coin as the keeper’s due',
      'Show the company’s place on the Ash board',
      'Hold up the Ash’s grey tally-board',
      'Cross by Seddon’s keeper-line',
      'Hold the chalk causeway against Sergeant Chale']],
  ['tailrace', 'tailrace', 'tailrace', 'sill', 'road', 'holding(actor, tr_herring)',
    '9da27d54d2450dcb', [
      'Turn over the flat stone beside the loch road',
      'Offer the blank coin as a mill token',
      'Show the company’s place on the Ash board',
      'Hold up the Ash’s grey tally-board',
      'Offer Mabet’s herring at the wheel-sill',
      'Hold the sill against the deserters']],
  ['the-dorothea', 'the-dorothea', 'dorothea', 'pharos_lamp', 'road_end',
    'booked(actor) and holding(actor, dorothea_netting)',
    'dd94d2954b853bbc', [
      'Prise out the freshly puttied pane',
      'Offer the old coin as passage through the road books',
      'Show the company’s place on the Ash board',
      'Hold up the Ash’s grey tally-board',
      'Lay Bascom’s netting across the booked gangway',
      'Keep Captain Dorr’s press-gang off the quay road']],
  ['the-long-man', 'the-long-man', 'longman', 'rest', 'road_end', 'noticedCart(dunnet)',
    'e67148c131235003', [
      'Lift the stone bowl in the keeper’s niche',
      'Offer the old coin as the mill-keeper’s water mark',
      'Show the company’s place on the Ash board',
      'Hold up the Ash’s grey tally-board',
      'Take Dunnet’s marked cart-way past the sluice',
      'Stop Surveyor Stour at the water-measure']],
  ['thrume', 'thrume', 'thrume', 'lantern_back', 'salt_road', 'holding(actor, hush_stone)',
    'cc5ba317b5ee9a39', [
      'Lift the board at the end of the salt seam',
      'Offer the blank coin as the price of an empty bed',
      'Show the company’s place on the Ash board',
      'Hold up the Ash’s grey tally-board',
      'Carry Hesper’s hush-stone through the salt watch',
      'Break Deacon Lo’s watch at the salt road']],
  ['warmwall', 'warmwall', 'warmwall', 'cold_wheel', 'road', 'holding(actor, wm_maul)',
    '28eb76e31013af5a', [
      'Pull the old wedge from the cold wheelhouse door',
      'Offer the old bath coin as a place in the queue',
      'Show the company’s place on the Ash board',
      'Hold up the Ash’s grey tally-board',
      'Lift the wheelhouse hatch with Nesta’s maul',
      'Hold the cold-wheel road against Sergeant Crake']],
  ['wetdrusilla', 'wetdrusilla', 'wetdrusilla', 'bilge', 'road', 'holding(actor, ds_bucket)',
    '05490dc82367afa9', [
      'Lift the bright-nailed plank under the third rib',
      'Offer the old coin as the Mary’s passage mark',
      'Show the company’s place on the Ash board',
      'Hold up the Ash’s grey tally-board',
      'Pay the cask-haulers with Alfie’s bucket',
      'Keep Captain Hedd off the Mary’s water casks']],
  ['what-tessary-owes', 'what-tessary-owes', 'tessary', 'cistern', 'causeway_end', 'holding(actor, tide_table)',
    'fb83238dde819f51', [
      'Search the rush-filled hollow in the causeway stone',
      'Offer the old coin as surety for the causeway',
      'Show the company’s place on the Ash board',
      'Hold up the Ash’s grey tally-board',
      'Use Nan’s tide-table to cross below Wyle’s board',
      'Keep Sergeant Wyle from closing the causeway']],
  ['windfall', 'windfall', 'windfall', 'sluice_house', 'road', 'holding(actor, wf_sack)',
    '3e6f7e4e35421c67', [
      'Turn the stone beneath the sluice-house lintel',
      'Offer the blank coin as the old tide-gate toll',
      'Show the company’s place on the Ash board',
      'Hold up the Ash’s grey tally-board',
      'Set Tamsin’s sack down as the orchard tithe',
      'Keep Warden Venn from closing the windfall road']],
  ['winter-in-carth', 'a-winter-in-carth', 'gaunt', 'deadfall', 'cross_road', 'following(hern, actor)',
    'b4d56c6aed29f6ca', [
      'Search the yew roots below the white thread',
      'Offer the worn coin as the penitent’s old due',
      'Show the company’s place on the Ash board',
      'Hold up the Ash’s grey tally-board',
      'Follow Hern over the old fell path',
      'Keep Sister Ord from levying the deadfall road']],
  ['wrayford', 'the-third-night', 'wrayford', 'counting_room', 'drove_road', 'holding(actor, bridge_token_kind)',
    'ef917d340ddc7a41', [
      'Pry up the new nails in the Bridge Company’s counting-house',
      'Offer the old toll coin as the bridge-company’s first due',
      'Show the company’s place on the Ash board',
      'Hold up the Ash’s grey tally-board',
      'Show Pinch’s bridge token at the bar',
      'Hold the bridge against Captain Latter']],
  ['wrongboat', 'wrongboat', 'wrongboat', 'hold', 'road', 'bessAlly(actor)',
    '925428f6907d2a78', [
      'Cut the red sailcloth from the onion sack in the Mary’s hold',
      'Offer the blank coin as the old ferrymen’s toll',
      'Show the company’s place on the Ash board',
      'Hold up the Ash’s grey tally-board',
      'Take Bess Lowther’s open towpath',
      'Keep Scout Pellen from taking the Mary’s crew']],
];
const hash = (x: unknown) => createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0, 16);
const scene = (j: Journey) => {
  const s = j.screen();
  return [s.prose, s.observed.map(o => o.text), s.knowledge.map(k => k.text), s.items.map(i => i.name)];
};
// What a walk shows: set down at a place, an hour passed, its steps taken, an hour more.
async function walk(c: Case, setup: (j: Journey) => void, place: string, steps: string[]) {
  const [adventure, campaign, module] = c;
  const j = await Journey.start(`data/campaigns/${campaign}.campaign.json`, `digest-${adventure}`);
  setup(j); Placed.at(j, `${module}__${place}`);
  await j.play('=+1');
  const choices = j.choices().map(x => x.full), first = scene(j);
  let error = '';
  try { for (const s of steps) { await j.play(s); } await j.play('=+1'); } catch (e) {
    error = (e as Error).message.replace(/ among .*/s, '');
  }
  return { page: j.page, choices, scene: [first, scene(j)], ...error ? { error } : {} };
}
// The place's own way past: what it holds (an item given) or asserts (a relation made so) of the company.
function local(j: Journey, condition: string) {
  for (const m of condition.matchAll(/holding\(actor, (\w+)\)/g)) { j.give(m[1]!); }
  for (const m of condition.matchAll(/\b(\w+)\(([\w, ]+)\)/g)) {
    const args = m[2]!.split(', ').map(a => a === 'actor' ? 'party' : a);
    if (m[1] !== 'holding') { j.assert(m[1]!, ...args); }
  }
}
async function digest(c: Case): Promise<string> {
  const [, , , coin, road, condition, , [find, coinWay, ashWay, tallyWay, localWay, fight]] = c;
  const begun = (j: Journey) => j.assert('befell', 'ash_count_begun');
  const paths = {
    coin: await walk(c, () => undefined, coin, [find!]),
    coin_way: await walk(c, j => { begun(j); j.give('count_coin'); }, road, [coinWay!]),
    ash_way: await walk(c, j => { begun(j); j.assert('befell', 'company_sworn_ash'); }, road, [ashWay!]),
    tally_way: await walk(c, j => { begun(j); j.give('ash_tally'); }, road, [tallyWay!]),
    local_way: await walk(c, j => { begun(j); local(j, condition); }, road, [localWay!]),
    fight: await walk(c, begun, road, [fight!]),
    broken: await walk(c, j => j.assert('befell', 'ash_broken'), road, []),
    triumph: await walk(c, j => j.assert('befell', 'ash_triumphs'), road, []),
  };
  return hash(paths);
}

// Re-pinned 30 November (descent-1130, OR-4290's honest reckoning): skerrow's and the-long-man's digests moved only by
// where a foe's "Attack" row stands among the rest, the danger now reckoned as the fight plays; every path holds the
// same rows, compared row by row against main. Re-pinned 2 December (dice-1201, OR-6302: a fight's draws keyed by who
// draws them): twelve digests moved by their fight's blows alone, compared path by path against the old stream: every
// fight lost as before, its scene, choices and errors the same, only the blow-by-blow told otherwise; skerrow's and
// the-long-man's other ways moved only by where the foe's "Attack" row stands, the same rows as a set; wetdrusilla's
// unmoved.
describe('the Ash\'s count, staged in thirteen ways in, plays as it did', () => {
  for (const c of cases) {
    it(`${c[0]}: every way through its count, as the player has it, as before`, async () => {
      expect(await digest(c)).toBe(c[6]);
    }, 20000);
  }
});
