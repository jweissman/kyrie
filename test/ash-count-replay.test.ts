import { describe, expect, it } from 'bun:test';
import { createHash } from 'crypto';
import { Journey } from '../src/session/journey';
import { Placed } from './support/placed';

// The thirteen ways in whose count.kyr was one template
// (doc/adventures/shapes-2026-11-28.md (archived: docs-compact-2026-12-28) §3), each now the Ash's Count staged with
// its own words (data/situations/ash-count, OR-2162), play as they did: each way through the count (the coin found; the
// collectors met and sent off by the coin, the Ash's oath, its tally-board, the place's own way, or fought; the board
// broken; the board triumphant), read as the player has it (the page told, every choice offered, the scene's prose,
// what is seen, known and carried) and digested, is byte for byte the digest of the same walk on main before the
// staging (29 November, 136599fc3). Ids are not read: the kit's are its installation's own. Re-pinned for warmwall and
// windfall (scene-traps-1209, OR-8380): set down at a place, its signs that teach were told on its first page and again
// with the first act; now once. Re-pinned for twelve (nightly-1215, OR-8578): what is worn can be taken off, so every
// choice offered now holds a Remove beside the Equip, in the pack's group. And skerrow (f5cf73ad7, OR-8564): its fight
// with Sergeant Chale is told after its own page by how it turned out.
type Case = [adventure: string, campaign: string, module: string, coin: string, road: string, local: string,
  digest: string, acts: string[]];
const cases: Case[] = [
  ['skeel', 'skeel', 'skeel', 'church', 'coast_road', 'holding(actor, pilchard_pie)',
    '501ee34d9a9d30bd', [
      'Lift the loose flagstone behind Lir Who Gives',
      'Offer the green coin as the first wreck payment',
      'Show the company’s place on the Ash board',
      'Hold up the Ash’s grey tally-board',
      'Throw Jago’s pie to the Cawse hounds',
      'Keep Jory Bracken from claiming the shipwrecked']],
  ['skerrow', 'skerrow', 'skerrow', 'lamp_room', 'shore_road', 'lined(actor)',
    '5ca07f46cc908fb2', [
      'Lift the brass-edged tile under the lamp-room mat',
      'Offer the old coin as the keeper’s due',
      'Show the company’s place on the Ash board',
      'Hold up the Ash’s grey tally-board',
      'Cross by Seddon’s keeper-line',
      'Hold the chalk causeway against Sergeant Chale']],
  ['tailrace', 'tailrace', 'tailrace', 'sill', 'road', 'holding(actor, tr_herring)',
    '4f8de3222ad33c7a', [
      'Turn over the flat stone beside the loch road',
      'Offer the blank coin as a mill token',
      'Show the company’s place on the Ash board',
      'Hold up the Ash’s grey tally-board',
      'Offer Mabet’s herring at the wheel-sill',
      'Hold the sill against the deserters']],
  ['the-dorothea', 'the-dorothea', 'dorothea', 'pharos_lamp', 'road_end',
    'booked(actor) and holding(actor, dorothea_netting)',
    '91b099126d6adbea', [
      'Prise out the freshly puttied pane',
      'Offer the old coin as passage through the road books',
      'Show the company’s place on the Ash board',
      'Hold up the Ash’s grey tally-board',
      'Lay Bascom’s netting across the booked gangway',
      'Keep Captain Dorr’s press-gang off the quay road']],
  ['the-long-man', 'the-long-man', 'longman', 'rest', 'road_end', 'noticedCart(dunnet)',
    'f951bb09305d87a6', [
      'Lift the stone bowl in the keeper’s niche',
      'Offer the old coin as the mill-keeper’s water mark',
      'Show the company’s place on the Ash board',
      'Hold up the Ash’s grey tally-board',
      'Take Dunnet’s marked cart-way past the sluice',
      'Stop Surveyor Stour at the water-measure']],
  ['thrume', 'thrume', 'thrume', 'lantern_back', 'salt_road', 'holding(actor, hush_stone)',
    '99ef90f404c98619', [
      'Lift the board at the end of the salt seam',
      'Offer the blank coin as the price of an empty bed',
      'Show the company’s place on the Ash board',
      'Hold up the Ash’s grey tally-board',
      'Carry Hesper’s hush-stone through the salt watch',
      'Break Deacon Lo’s watch at the salt road']],
  ['warmwall', 'warmwall', 'warmwall', 'cold_wheel', 'road', 'holding(actor, wm_maul)',
    'a04363f71d871fac', [
      'Pull the old wedge from the cold wheelhouse door',
      'Offer the old bath coin as a place in the queue',
      'Show the company’s place on the Ash board',
      'Hold up the Ash’s grey tally-board',
      'Lift the wheelhouse hatch with Nesta’s maul',
      'Hold the cold-wheel road against Sergeant Crake']],
  ['wetdrusilla', 'wetdrusilla', 'wetdrusilla', 'bilge', 'road', 'holding(actor, ds_bucket)',
    'fa224876e1b62ca6', [
      'Lift the bright-nailed plank under the third rib',
      'Offer the old coin as the Mary’s passage mark',
      'Show the company’s place on the Ash board',
      'Hold up the Ash’s grey tally-board',
      'Pay the cask-haulers with Alfie’s bucket',
      'Keep Captain Hedd off the Mary’s water casks']],
  ['what-tessary-owes', 'what-tessary-owes', 'tessary', 'cistern', 'causeway_end', 'holding(actor, tide_table)',
    '7078585e763f8118', [
      'Search the rush-filled hollow in the causeway stone',
      'Offer the old coin as surety for the causeway',
      'Show the company’s place on the Ash board',
      'Hold up the Ash’s grey tally-board',
      'Use Nan’s tide-table to cross below Wyle’s board',
      'Keep Sergeant Wyle from closing the causeway']],
  ['windfall', 'windfall', 'windfall', 'sluice_house', 'road', 'holding(actor, wf_sack)',
    '6152baf97b972082', [
      'Turn the stone beneath the sluice-house lintel',
      'Offer the blank coin as the old tide-gate toll',
      'Show the company’s place on the Ash board',
      'Hold up the Ash’s grey tally-board',
      'Set Tamsin’s sack down as the orchard tithe',
      'Keep Warden Venn from closing the windfall road']],
  ['winter-in-carth', 'a-winter-in-carth', 'gaunt', 'deadfall', 'cross_road', 'following(hern, actor)',
    '5f27ac7aa3625104', [
      'Search the yew roots below the white thread',
      'Offer the worn coin as the penitent’s old due',
      'Show the company’s place on the Ash board',
      'Hold up the Ash’s grey tally-board',
      'Follow Hern over the old fell path',
      'Keep Sister Ord from levying the deadfall road']],
  ['wrayford', 'the-third-night', 'wrayford', 'counting_room', 'drove_road', 'holding(actor, bridge_token_kind)',
    '84f1a59e1a4a639f', [
      'Pry up the new nails in the Bridge Company’s counting-house',
      'Offer the old toll coin as the bridge-company’s first due',
      'Show the company’s place on the Ash board',
      'Hold up the Ash’s grey tally-board',
      'Show Pinch’s bridge token at the bar',
      'Hold the bridge against Captain Latter']],
  ['wrongboat', 'wrongboat', 'wrongboat', 'hold', 'road', 'bessAlly(actor)',
    '5bc18af486b575a5', [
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
// unmoved. Re-pinned 4 December (play-1204, OR-7456: a foe said by its kind, a band of persons by its role): ten
// digests moved by the fight path's telling alone, compared path by path against main: every fight lost as before,
// its scene, choices and errors the same; "The third human hits Tamar." now "The quay assessor hits Tamar.", and the
// felling blow told before each who falls where two alike had dropped it ("The causeway spearman hits Ivo.");
// tailrace's, warmwall's and windfall's unmoved.
// Re-pinned 10 December (told2-1216, OR-8131): skeel's, tailrace's, wetdrusilla's and windfall's moved by one sentence
// on their local way alone, what the act gave up told after its words ("You no longer carry a sack of windfalls."):
// played again with that sentence withheld, each comes to its old digest byte for byte.
// Re-pinned 18 December (day-1218, OR-8577: a milestone the rules achieve in answer to what an act taught is rewarded
// with that act): windfall's moved by one sentence on one path alone, compared path by path against main: "Tester gains
// 60 experience: learned the orchard is the sea-bank." now told with the wait that taught it, not a move later beside
// the stone turned; every other path, and every other way in, byte for byte as before.
// Re-pinned 26 December (lenses-1226, OR-10272: a check's row names who of the company makes it): skerrow's,
// the-dorothea's, the-long-man's, thrume's and wrongboat's moved by their checks' labels alone ("· Dori tries it ·"),
// compared path by path against the commit before: with the maker's words withheld each path is the same, but for
// skerrow's sergeant, whose "Attack" now stands before his three words, the same rows as a set.
// Re-pinned 28 December (the SRD's spells), each compared path by path against main: thrume's moved by the prayers Dori
// is dealt alone (Protection from Good where Heat Drain was); the-long-man's by its lost fight's blows alone, a prayer
// that harms the undead no longer counted for that against living men (Tactics.score, Targeting.eligible).
// Re-pinned 28 December (OR-10497, techniques along the levels), each compared path by path against main: six moved by
// their fight's blows alone, and where a foe's "Attack" row stands in skerrow and thrume; winter-in-carth's by its bard
// preparing no Charm Person, learned at the second level now. And thrume's again by its fight's blows alone, a hold
// weighed by its chance and its length (OR-10500).
// Re-pinned 28 December (OR-10563), each compared path by path against the commit before: all thirteen moved by one
// sentence gone from their lost fight alone, "The four sleep-tithe wardens come at you!", which it had said twice.
// Re-pinned 28 December (OR-1396, OR-10654, OR-10655: the SRD's modifiers and hit points), each compared path by path
// against main: all thirteen moved by their lost fight's blows alone, struck on the SRD's bodies; every other path byte
// for byte the same.
// Re-pinned 28 December (OR-10936: the one who plays is "you"), each compared path by path against the commit before:
// all thirteen moved by who a line names alone, "Elen falls." now "You fall.", each fight's blows, its end and every
// other word the same.
// Re-pinned 28 December (OR-10997: a row of the one who plays leaves them out or says "you"), each compared path by
// path against the commit before: the five with companions (skerrow's, the-dorothea's, the-long-man's, thrume's and
// wrongboat's) moved by one row alone, "Give to Elen" of a companion's thing, now "Take it from Bran".
// Re-pinned 28 December (OR-11108: one of a band is called by the band's own noun), each compared path by path against
// the commit before: tailrace's, warmwall's and windfall's moved by their lost fight's telling alone, "Human 5 hits
// you." now "The mill deserter hits you."; with the foes' names masked each is the same, blow for blow.
// Re-pinned 24 December (OR-11120: spells that answer what a first hour asks), each compared path by path against
// main: skerrow's, the-long-man's, thrume's and winter-in-carth's moved by the rows of the two spells their cleric or
// bard has of their calling alone, to cast from the pack and to prepare; with those rows withheld all thirty-two paths
// are byte for byte the same, each fight's blows among them.
// Re-pinned 24 December (OR-11018, a foe's blow landing as the SRD says; OR-11016, Toughness three hit points), each
// compared path by path against the commit before: the five with companions (the same five) moved by their lost fight's
// blows alone; every other path byte for byte the same.
// Re-pinned 24 December (those two together), compared path by path against the commit before both: skerrow's,
// the-long-man's and thrume's moved by the two prayers' rows and their lost fight's blows, and by nothing else.
// Re-pinned 25 December (the batch of 24 December), each compared line by line against main: all thirteen moved by the
// words of a watch gone by alone ("It is still morning." where it had said "Time passes."), and those with a cleric or
// a bard by the rows of the first level's four spells they have besides; and skerrow's lost fight's blows, one line.
// Re-pinned 25 December (OR-11187, Wrayford's telling said shorter), compared field by field against main: wrayford's
// moved by the words of its first page alone, the homecoming told in fewer; no step, mark or outcome of it moved.
// Re-pinned 25 December (OR-11595, a voice names no hour), compared path by path against the commit before: wrayford's
// moved by five words gone from one sentence, "at eight in the morning"; everything else byte for byte the same.
// Re-pinned 25 December (OR-7740), compared path by path against main. On the seven road starts in the Long Man
// the ridge shows its rushes and offers Look closely. Set those two aside and all eight paths match, blow for blow.
// Re-pinned 26 December (OR-11893, a pretence says that it is one): eleven moved by one row, "Pretend to … you are
// after the same thing" where it had said "Tell …"; that row said as before, all thirteen come to their old digests.
// Re-pinned 26 December (objectives-1226), compared path by path against the commit before: tailrace's moved by one
// paragraph of its road alone, now two, since the wheel that "stands quite still" is told only while the calf lies
// wedged in its race; the same words in the same order, and every row, blow and outcome byte for byte the same.
// Re-pinned 26 December (OR-12160, a second way in that nobody has found is not told of), compared line by line against
// main: warmwall's moved by one line alone, "Ways on: Into the Hot Side", which had gone on "by the hatch".
// Re-pinned 26 December (objectives2-1226), compared line by line against main: tailrace's and wetdrusilla's moved by
// the words of one role each alone, the deserters who "seize the wheel's oil" (it had been "the tailrace wheel's") and
// the captain who levies water "before the Mary can sail" (it had been "clear the bilge"), so that no aim toward the
// tailrace or the bilge is read as toward them; with those words put back each comes to its old digest.
// Re-pinned 27 December (OR-12756, a ranger has a bow in the pack): nine moved, each with a ranger in its company; with
// the bow withheld from the ranger's kit all thirteen come to their old digests.
// Re-pinned 28 December (join-1229): all thirteen moved by one word on the coin's way alone, compared sentence by
// sentence against main: "You take An Aenean counting-coin." says "an". And skerrow's by the lantern-rangers' "Attack",
// which stands after the words that may be taken ill, as every blow does.
// Re-pinned 28 December (OR-13020), each compared row by row against the same commit without the rule: twelve moved by
// three rows alone, the waits of an hour, until dark and until something changes, gone while the count bars the way.
// Re-pinned 28 December (OR-13238, an owner of two names keeps them), compared line by line against main: wetdrusilla's
// moved by one name alone, "Alfie Wenlow's bucket" where it had said "an alfie wenlow's bucket".
// Re-pinned 29 December (DR-608, the SRD's spell lists), compared path by path against main: skerrow's moved by the
// rows of the first level's spells its cleric has to cast from the pack and to prepare alone (Heat Drain and
// Candlelight, where Tangling Vines had stood); the-dorothea's by the last blow of its lost fight alone.
// Re-pinned 1 January (OR-14105, a turn nobody chose for spends nothing had once a day), compared path by path against
// the commit before: skerrow's, the-dorothea's and the-long-man's moved by their lost fight's blows alone, Dori's Heat
// Drain and venomous bite and Tam's second wind now kept for the player to call, as the page has kept them; each fight
// lost as before.
// Re-pinned 1 January (OR-14238, a band whose place gives it no sign gives its own), compared path by path against the
// commit before: what-tessary-owes' and winter-in-carth's moved by one line alone, told at each page of the room beside
// the folk who bar the road: "Someone is in …, and has stopped to listen."; every row, blow and outcome as before.
describe('the Ash\'s count, staged in thirteen ways in, plays as it did', () => {
  for (const c of cases) {
    it(`${c[0]}: every way through its count, as the player has it, as before`, async () => {
      expect(await digest(c)).toBe(c[6]);
    }, 20000);
  }
});
