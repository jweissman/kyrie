import type { Read } from './country';
import type { Walked } from './walks';
import type { Delved } from './delver';
import type { Trip } from './expeditions';
import type { Led } from './leads';
import type { Ladder } from './ladder';
import type { Painted } from './painted';
import type { Found } from './origins';
import type { Earned } from './earnings';
import type { Start } from './starts';
import type { Cost } from '../fight-budget';
import type { Share } from '../census/differs';

// What the quantity gate reads, over the worlds and the walks (scripts/quantity/quantity.ts gathers them).
export interface Readings { golden?: Walked; gold: Walked[]; countries: Read[]; stranded?: Record<string, string[]>;
  // The adventures' prose and dialogue texts (CorpusWorks, as `kyrie stats` counts them), and the corpus's words (the
  // one count, scripts/corpus-words.ts).
  texts?: { prose: number; dialogue: number; words: number };
  delved?: Delved[]; expeditions?: Trip[]; ladder?: Ladder; leads?: Led[]; origins?: Found[];
  // The five expeditions of each reference life (QuantityExpeditions.lives), the first's also as expeditions.
  lives?: Record<string, Trip[]>;
  // The authored adventures each of those lives enters after its fifth return (QuantityProvinces).
  entered?: Record<string, number>;
  // And the heap each of those lives keeps at its end, in MB (about 6 MB a module installed).
  heap?: Record<string, number>;
  // And the provinces each entered, by id.
  enteredBy?: Record<string, string[]>;
  // The five expeditions on s0 made as each of the core's callings beside the warrior (QuantityExpeditions.callings).
  callings?: Record<string, Trip[]>;
  takes?: { id: string; take: number }[]; painted?: Painted[];
  // Each life's purse over its first three expeditions, on the page's seeds (QuantityEarnings).
  earnings?: Earned[];
  // A hundred new lives begun as the page begins them, and what each begins in (QuantityStarts, OR-8735).
  starts?: Start[];
  // What each band of the reference game costs a first-level company (QuantityBudget, OR-8129).
  budget?: Cost[];
  // What a life of another calling or birth has in one country's first rooms and the common run has not (Differs).
  differs?: Share[] }
// A number as read: one for the measure, and where it is read per seed or walk, each (a band holds each).
export interface Reading { value: number | null; each?: Record<string, number>; note: string }
// band: held between a floor and a ceiling (either may be open); up, down: a ratchet that may only rise, or only
// fall; report: said, not held (yet).
export type Kind = 'band' | 'up' | 'down' | 'report';
// read: the Reckon method that works it out.
export interface Measure { id: string; label: string; kind: Kind; why: string; floor?: number; ceiling?: number;
  read: Reckoned }
export type Reckoned = 'fights' | 'places' | 'roads' | 'returned' | 'again' | 'bands' | 'fair' | 'economy' | 'treasure' | 'marks' | 'blank' | 'unwitnessed'
  | 'reach' | 'variety' | 'recurrence' | 'errand' | 'nowhere' | 'minutes' | 'hexes' | 'ready' | 'levels' | 'outfit' | 'handed'
  | 'stranded' | 'bestiary' | 'delved' | 'renewed' | 'prepared' | 'routine' | 'answered' | 'kept'
  | 'identity' | 'mouth' | 'strayed' | 'colours' | 'connected' | 'aimless' | 'rungs' | 'rung1' | 'rung2' | 'bought'
  | 'take1' | 'take2' | 'takeBelow' | 'fifth' | 'callings' | 'unpainted' | 'forebode' | 'swift' | 'forced' | 'origins' | 'unfound'
  | 'entered' | 'daily' | 'exposure' | 'novelty' | 'earned' | 'fresh' | 'owed' | 'purse' | 'texts' | 'words'
  | 'terrains' | 'beginnings' | 'inhex' | 'basics' | 'unusual' | 'apart' | 'sites' | 'staged' | 'deepkinds' | 'bosses'
  | 'caches' | 'trivial' | 'turned' | 'costs' | 'differs';

// The measures, each with its kind and why it is held so (doc/architecture/quantity.md says them at length). A band's
// floor and ceiling here are its first; baseline.json holds them after.
export class QuantityMeasures {
  static readonly all: Measure[] = [
    { id: 'places', label: '1. Fights per game hour at combat places, walked', kind: 'band', floor: 0.5, ceiling: 4,
      why: 'combat dense in specific places: in a site or under a town, a fight at least every two hours and not '
        + 'more than one every quarter hour (the owner, 24 November, OR-321); hours slept there left out (OR-12497)',
      read: 'places' },
    { id: 'delved', label: '1. Fights per game hour delving the first dungeon (a delver)', kind: 'up',
      why: 'what a player meets who goes down into the first dungeon, the reference game\'s whole point (the owner, 26 '
        + 'November: "3-10x more combat"); the golden walk and the gold-follower never go down; may only rise. Read over '
        + 'the lit delve: in the dark the delver lights a light first, and with none left turns back for light, as a '
        + 'player would; a delver pacing its last steps in the dark is not reading the dungeon\'s fights an hour, so '
        + 'that reading was unsound (2 December). Measured again on 28 December, 3.33 to 2.98, the dungeon unchanged: '
        + 'a blow struck at a thing (the dark vessel at the crossing) had been counted as a fight', read: 'delved' },
    { id: 'renewed', label: '1. Expeditions after the first that open an option and change the loop (of 4)', kind: 'report',
      why: 'every expedition after the first creates at least one new option and one persistent change (the economy '
        + 'review, §8 Priority 0, OR-1390; scripts/quantity/expeditions.ts); said, not held, for it does not hold yet '
        + '(OR-1442); a ratchet once it does',
      read: 'renewed' },
    { id: 'prepared', label: '1. Distinct preparations over five expeditions', kind: 'report',
      why: 'the review\'s disconfirming test: five trips whose preparations are the same (OR-1440); said, not held',
      read: 'prepared' },
    { id: 'answered', label: '1. Kinds of answer to what is met below, over five expeditions', kind: 'up',
      why: 'each of the first dungeon\'s levels its own conflict grammar (OR-1392): fought, gone round, listened for, '
        + 'talked round, lied to, warned off, asked, searched, a thing worked, a trap risked; may only rise',
      read: 'answered' },
    { id: 'routine', label: '1. Traversal and administration after the first expedition (%)', kind: 'down',
      why: 'the review\'s first threshold, at most a fifth of post-first moves (§9.3, OR-1440, OR-1395): a deep level\'s '
        + 'known, unchanged ground crossed in one act (OR-1448), the way down made sure (Descents); read by presses, a '
        + 'journey one, its legs the same moves as walked; may only fall, and only beside kept, which says the '
        + 'world time and the ground known did not fall with it',
      read: 'routine' },
    { id: 'kept', label: '1. Watches spent below and above after the first expedition', kind: 'report',
      why: 'the review\'s acceptance for compressing routine: no fall in meaningful world time, nor in the company\'s '
        + 'sense of where it is (the rooms below it has been in, by each return); said beside routine',
      read: 'kept' },
    { id: 'roads', label: '1. Fights per game hour on the roads, walked', kind: 'report',
      why: 'roads with a little more danger (the owner, 24 November): said, not held, a modest chance', read: 'roads' },
    { id: 'returned', label: '1. Combat places quests return a company to, near the first town', kind: 'band', floor: 2,
      why: 'two or three easy-to-find places where fights are dense, which two aims or more send the company to, '
        + 'the first dungeon among them (OR-321)', read: 'returned' },
    { id: 'again', label: '1. Expeditions back to a combat place that still meet a fight and reward, walked',
      kind: 'band', floor: 1, why: 'places that reward multiple expeditions, not only the first (OR-321)',
      read: 'again' },
    { id: 'bands', label: '1. Bands within four hours of the start', kind: 'band', floor: 5, ceiling: 40,
      why: 'enough to choose among in the first hours; not a country of nothing but foes', read: 'bands' },
    { id: 'fair', label: '2. Bands that can kill, asked before (%)', kind: 'up',
      why: 'a fight that can end a first-level life is asked before it is begun (Marks.asks: grave, deadly, or '
        + 'its reckoning\'s fights felled the one who plays); it should be '
        + '100%, and may only rise', read: 'fair' },
    { id: 'forebode', label: '2. First-dungeon bands that fall on whoever comes in, with a way to them under two signs',
      kind: 'band', ceiling: 0, why: 'an unwarned fight is only very occasionally lethal, and the place itself gives '
        + 'warning (the owner, 27 November; OR-1854): every way to a band that falls on whoever comes in, or one of '
        + 'the deep\'s worst, tells it by two signs of its own kind (its sound, its spoor), the way in from outside '
        + 'among them; none, by the generator\'s own observations', read: 'forebode' },
    { id: 'trivial', label: '2. Reference bands that cost a first-level company under a tenth (%)', kind: 'down',
      why: 'danger is genuine (OR-8129, the owner, 9 December: "Combat is quite trivial"): of the oubliette\'s, the '
        + 'woods\' and the first dungeon\'s first two levels\' bands, fought by a warrior\'s, a thief\'s and a mage\'s '
        + 'company with Lambert at the first level (scripts/fight-budget.ts), those whose median cost is under a '
        + 'tenth of the company\'s hit points, both to a company that turns every gathered blow and to one that only '
        + 'presses Attack (DR-486); may only fall', read: 'trivial' },
    { id: 'turned', label: '2. The same, to a company that turns every gathered blow (%)', kind: 'report',
      why: 'what answering the foe saves: the more of these that are not trivial above, the more a fight is won by '
        + 'reading it (DR-486, OR-12301)', read: 'turned' },
    { id: 'costs', label: '2. What a reference band costs a first-level company (median %)', kind: 'band', floor: 15,
      ceiling: 60, why: 'the DMG\'s yardstick (OR-8129): a fight at the company\'s level costs about a quarter of what '
        + 'it has for the day; each calling\'s median over the same bands, neither trivial nor every fight a '
        + 'boss', read: 'costs' },
    { id: 'swift', label: '1. Rounds of a fight with a swarm of beasts (three or more of a kind), delved (median)',
      kind: 'band', ceiling: 3, why: 'small fights quick, so that big ones matter (OR-1855): a wary band of beasts '
        + 'loses heart at the first of it to fall; a bear, a pack of two, the dead are no swarm. Three rounds or fewer, '
        + 'each delve\'s median: the deep renewed meets a band\'s rout as its death, so that its bands may lose heart '
        + '(OR-1864: from 6, 7 / 4 / 6, to 2, 2 / 3 / 2). Each fight read as its median over many keyed draws from where it '
        + 'began, not the delve\'s one throw of it, which had held the band on a tail (OR-7114: a1\'s rats, 11 rounds as '
        + 'fought, are 3 at their median of 101; 401 are drawn now)', read: 'swift' },
    { id: 'forced', label: '2. Expeditions of five forced back hurt, or lost (%)', kind: 'report',
      why: 'OSR-level difficulty with fair warning (the owner, 27 November): the deep should send a careful company '
        + 'home hurt some of the time, never kill it unwarned; said, a band once it has been read on CI', read: 'forced' },
    { id: 'economy', label: '3. A day\'s coin ÷ (starter kit + dearest ware)', kind: 'band', floor: 0.5, ceiling: 3,
      why: 'a day\'s work buys the kit and goes most of the way to the best thing in town, but not many times over: '
        + 'neither starved nor flooded', read: 'economy' },
    { id: 'treasure', label: '4. Treasure lying ÷ what the markets sell', kind: 'band', floor: 0.5, ceiling: 3,
      why: 'what can be found is worth spending, and the markets have enough to spend it on', read: 'treasure' },
    { id: 'marks', label: '5. Atlas marks per turn, walked', kind: 'band', floor: 1, ceiling: 8,
      why: 'every turn offers something marked to want, and not so much that the marks stop saying anything',
      read: 'marks' },
    { id: 'blank', label: '5. Turns with no mark (%)', kind: 'band', ceiling: 25,
      why: 'a quarter of turns with nothing marked leaves the player without a lead', read: 'blank' },
    { id: 'unwitnessed', label: '5. Marks without a witness', kind: 'down',
      why: 'a trust contract (AGENTS.md: a pip has a witness): it must be none, and may only fall', read: 'unwitnessed' },
    { id: 'reach', label: '6. Things worth doing within two hexes of the first town', kind: 'band', floor: 3,
      why: 'the first town has somewhere to go that repays going (OR-311, OR-312)', read: 'reach' },
    { id: 'variety', label: '7. Structural kinds of first-hour aim, across seeds', kind: 'up',
      why: 'the opening roster varies in shape, not in names (OR-310); may only rise', read: 'variety' },
    { id: 'recurrence', label: '7. First-hour aims met in every seed (%)', kind: 'down',
      why: 'the same situation in every world is sameness (OR-310); may only fall', read: 'recurrence' },
    { id: 'errand', label: '8. Median minutes travelled per aim', kind: 'down',
      why: 'hours of travel for trivial reasons (OR-310), a walker\'s own pauses left out (OR-12461); may only fall',
      read: 'errand' },
    { id: 'nowhere', label: '8. Aims seen through by arriving alone (%)', kind: 'down',
      why: 'a fetch to a place with nothing to do there (OR-310); may only fall', read: 'nowhere' },
    { id: 'handed', label: '8. First-town aims handed out, not uncovered (%)', kind: 'down',
      why: 'a first town\'s jobs are found by looking and asking (a question of the right person, a search, a check), '
        + 'not given out constantly (the owner, 24 November), whom a notice says to ask no job (DR-499); may only fall',
      read: 'handed' },
    { id: 'dungeon', label: '9. Minutes from the first town to the first dungeon', kind: 'band', floor: 15, ceiling: 180,
      why: 'the opening dungeon (the nearest site of two levels or more, each with a boss and a cache) is near and '
        + 'unmistakable (OR-311): not the town itself, not a day off', read: 'minutes' },
    { id: 'levels', label: '9. Levels of the first dungeon with a boss and a cache', kind: 'band', floor: 2,
      why: 'significant and deep: at least two levels of serious resistance, each with a boss and a treasure cache '
        + '(the owner, 24 November: OR-311)', read: 'levels' },
    { id: 'hexes', label: '9. Hexes from the first town to the first dungeon', kind: 'band', ceiling: 2,
      why: 'in the town\'s hex or within two (OR-311)', read: 'hexes' },
    { id: 'ready', label: '9. Companion, light and provisions in reach of it (of 3)', kind: 'band', floor: 3,
      why: 'notice, prepare, recruit, explore (OR-311): each to be had in the first town', read: 'ready' },
    { id: 'outfit', label: '9. At the first dungeon: a companion, and light, provisions, gear found near its way in (of 4)',
      kind: 'band', floor: 4, why: 'a companion at the dungeon, and searchable gear near the secure entry (the owner, '
        + '24 November: OR-311): someone to take on, and a light, food and gear found by searching, by its way in',
      read: 'outfit' },
    { id: 'bestiary', label: '1. Kinds of the bestiary the deep can field', kind: 'up',
      why: 'as much of the bestiary as possible deployed (the owner, 26 November; OR-1230): its tables and rooms, and '
        + 'beside it every generated placement; may only rise', read: 'bestiary' },
    // The adventures' prose and dialogue, as `kyrie stats` counts them (the owner, 14 December: "50k+ lines of prose?
    // What is happening here, that's so much? … we should target _maybe_ 10k, I think it's a ratchet for now").
    { id: 'texts', label: '10. Prose and dialogue texts of the adventures', kind: 'report',
      why: 'the corpus had grown to 21,159 texts and 1.17 million words, most of it met by no walk; held to fall, '
        + 'toward ten thousand (targets.json), by cutting and by stories decomposed into reusable situations',
      read: 'texts' },
    // Both reported and held to nothing since 29 December (DR-551).
    // The corpus in words, the one count (scripts/corpus-words.ts, OR-9584): what a player reads in data's Kyr,
    // templates and scene scripts alike, the scripts lowered by the compiler. Re-pinned once, 22 December, from
    // 1,165,193 (the adventures' compiled prose and dialogue, which counted neither choices' labels, the situations,
    // the generation nor the scene scripts' Person pages) to the one count; the owner's budget is half a million (21
    // December, OR-9211), superseding the million of 14 December.
    { id: 'words', label: '10. Words of the corpus a player reads (the one count)', kind: 'report',
      why: 'half a million words is the corpus\'s budget (the owner, 21 December): the start and the heap pay for every '
        + 'word installed, and most of the corpus is met by no walk; re-pinned once when the scene scripts were counted',
      read: 'words' },
    { id: 'stranded', label: '10. Authored content no played world reaches', kind: 'down',
      why: 'an executable spell offered by an installed calling’s SpellSelection plan is reachable without an authored '
        + 'text mention; other content no world reaches is cost without return, so this may only fall', read: 'stranded' },
    // The authored adventures a life enters (the owner, 1 December: all 45 are provinces of the first country, and
    // nothing had led an aim-following life into one; RegionGates.leads, scripts/quantity/provinces.ts).
    { id: 'entered', label: '10. Authored adventures the five-expedition lives enter, led by the first town', kind: 'up',
      why: 'the first town gives one grounded lead per province once the company is back from the deep, and a life that '
        + 'follows its aim is led into the province, then home for the next, three leads a life (a province its road only '
        + 'crosses not counted); the lives s0, s4 and s7, summed; may only rise', read: 'entered' },
    // Pointless wandering on the reference game (the owner's playtest of 27 November, OR-1500:
    // scripts/quantity/leads.ts), over twenty lives (the core's four callings, warrior, mage, thief and monk, each
    // begun for each of the reference town's five reasons) on s0; fifteen until the monk joined (28 November, OR-2090).
    { id: 'mouth', label: '9. Moves from a new life to the first dungeon\'s mouth, by the page\'s leads (median)',
      kind: 'down', why: 'the first dungeon is unmistakable from the first town: the page\'s gold leads to it within a '
        + 'few acts of a new life (OR-1501); may only fall (27 November: from 22)', read: 'mouth' },
    // Every life creation offers finds the deep (the owner's play of 28 November, OR-1972:
    // scripts/quantity/origins.ts): each origin the creation page offers on s0 and s4, followed by the page's leads to
    // the stair under the stones.
    { id: 'origins',
      label: '9. Moves from each life creation offers to the stair under the fallen stones, by the page\'s leads (worst)',
      kind: 'band', ceiling: 12, why: 'every life\'s first errand or its second step sends the company to the deep '
        + '(OR-1972: the brothers\' errand had taken 20, the shops and the landing first, and come over the hills 17, '
        + 'eleven hours of the game); each life held, never widened', read: 'origins' },
    { id: 'unfound', label: '9. Lives creation offers that never come to the stair within 40 moves', kind: 'band',
      ceiling: 0, why: 'no life begins with nothing leading to the deep (OR-1972)', read: 'unfound' },
    { id: 'strayed', label: '9. Lives whose wanderer never comes to the first dungeon\'s mouth in the first hour',
      kind: 'down', why: 'its mouth is a named, seen point of interest, never found by circling (OR-1501): a player '
        + 'who never follows the gold still comes on it; may only fall (27 November: from 4)', read: 'strayed' },
    { id: 'colours', label: '5. Atlas colours met above ground in the first hour (median, of 5)', kind: 'up',
      why: 'opportunities of each kind are where the company can find them, the town and the woods too (OR-1500); '
        + 'may only rise (27 November: from 2)', read: 'colours' },
    { id: 'connected', label: '8. First-hour aims seen through that open something later play reads (%)',
      kind: 'report', why: 'a job resolves into a person, a place, a fact or the next job (OR-1503), never a fetch that '
        + 'ends where it ends; said, a ratchet up once it moves', read: 'connected' },
    { id: 'aimless', label: '5. Moves with nothing worth going to in reach, first hour (median a life)', kind: 'down',
      why: 'every place a company stands in shows what in reach is worth going to, and no stretch is blank (OR-1502); '
        + 'may only fall (27 November: from 14, then 1 with the way on marked, OR-1502)', read: 'aimless' },
    // The economy's ladder (OR-1124, OR-1125: scripts/quantity/ladder.ts), read from the five expeditions on s0.
    { id: 'rungs', label: '3. Rungs of the ladder with a ware in the reference town (of 4)', kind: 'band', floor: 4,
      why: 'something worth saving for at each rung: a start\'s purse, the first rung (26 to 250), the second (251 to '
        + '1,500), the long haul (OR-1124)', read: 'rungs' },
    { id: 'rung1', label: '3. Expeditions to afford the first rung (its first ware)', kind: 'band', floor: 1,
      ceiling: 2, why: 'OR-1124: the first rung after one or two expeditions, read from the gold-follower\'s five '
        + 'expeditions (the dearest said beside it); a band since the take met it (OR-1520); the purse the median of '
        + 'eleven lives (OR-10550: one is a lottery, and so were three)', read: 'rung1' },
    { id: 'rung2', label: '3. Expeditions to afford the second rung (its first ware)', kind: 'down',
      why: 'OR-1124: the second rung after three to six expeditions; past the fifth return, the purse\'s mean gain '
        + 'carried on, 99 for none. The band is not met: over eleven lives it read 12 where three had read 3, so it '
        + 'is held by what it reads and may only fall, until OR-10550 is met', read: 'rung2' },
    { id: 'bought', label: '3. One expedition\'s best take against a rung\'s whole shelf (%, the most)', kind: 'band',
      ceiling: 100, why: 'no rung bought out by one expedition (OR-1124); the median of each life\'s own best take, as '
        + 'the fifth\'s is (OR-1622), so that it names what a life did: read off the median purse until 29 December, '
        + 'it had stepped from one life\'s purse to another\'s', read: 'bought' },
    // The dungeon's treasure by level, against the ladder (OR-1129): each level's take pays the rung of its depth.
    { id: 'take1', label: '3. Coin and what a dealer pays for the first level of the reference dungeon', kind: 'band',
      floor: 26, ceiling: 250, why: 'the first level pays the first rung (26 to 250), so that the next rung is a '
        + 'reason to go deeper (OR-1129); read on s0 before anyone goes down', read: 'take1' },
    { id: 'take2', label: '3. Coin and what a dealer pays for the second level of the reference dungeon', kind: 'band',
      floor: 251, ceiling: 1500, why: 'the second level pays the second rung (251 to 1,500: OR-1129)', read: 'take2' },
    { id: 'takeBelow', label: '3. Coin and what a dealer pays for the level below the makers\' works', kind: 'band',
      floor: 1501, why: 'the old dark under the reference dungeon pays the long haul (above 1,500): a reason to go '
        + 'deeper than the makers did (OR-1622)', read: 'takeBelow' },
    { id: 'fifth', label: '3. What the fifth expedition brings home (coin)', kind: 'up',
      why: 'the fifth expedition is worth making: at least a first-rung ware (26), by what the world does when the '
        + 'company is away and below where it has been (OR-1622); its share of the best take said beside it. Not met: '
        + 'over eleven lives it read 0 where three had read 87, so it may only rise, until OR-10550 is met',
      read: 'fifth' },
    // The five careful expeditions as each of the core's callings (OR-2092; the owner, 28 November: four callings, no
    // perks, "make sure the game is interesting and plays on this basis").
    { id: 'callings', label: '1. The core\'s callings felled on five careful expeditions, s0 (of the mage, thief and monk)',
      kind: 'band', ceiling: 0, why: 'a careful player of every calling survives a first expedition and can make five '
        + '(OR-2092: the mage had fallen on the first, alone at the forecourt, and the thief turned home hurt on all '
        + 'five, coin unchanged); the coin home from each said beside it, the warrior\'s the expeditions above',
      read: 'callings' },
    // The purse over a life's first three careful expeditions, on the page's four seeds: each origin creation offers
    // (the warrior) and the core's other callings (the wanderer): scripts/quantity/earnings.ts, OR-7354 (the owner's
    // play of 3 December: "nothing was giving me gold anywhere"; the gold probe's coin falling over the first seventy
    // acts of most lives, the debt's fifty met only by selling the company's own gear).
    { id: 'earned', label: '3. Lives whose first expedition comes home with more coin than it set out with (%)',
      kind: 'band', floor: 90, why: 'a first expedition\'s finds and jobs pay more than its costs (a light, rations, a '
        + 'companion\'s share) on most lives, so that going down pays (OR-7354); each life\'s net said', read: 'earned' },
    { id: 'fresh', label: '3. Lives whose second return can buy a ware the first could not (%)', kind: 'band',
      floor: 75, why: 'a second return buys or opens something the first could not (the sprint of 3 December\'s '
        + 'economy direction: a better light, armour, a hand, a draught); the dearest such ware said', read: 'fresh' },
    { id: 'owed', label: '3. Debt lives whose first return holds the fifty coin owed (%)', kind: 'band', floor: 75,
      why: 'the debt is payable from the barrow\'s first level, not only by selling the company\'s own gear '
        + '(OR-7354)', read: 'owed' },
    { id: 'purse', label: '3. The first return\'s purse, the median life (coin)', kind: 'band', floor: 26, ceiling: 250,
      why: 'poor at the start, so that the economy matters (composition by contrast), yet a first return reaches the '
        + 'first rung (26 to 250) and never the second', read: 'purse' },
    // Painting misses in a new life's first steps (the owner, 27 November: scripts/quantity/painted.ts).
    { id: 'unpainted', label: '11. Frames of a new life\'s first five steps with no painting, one against the sky, or a '
      + 'talk with no portrait (%)', kind: 'band', ceiling: 2, why: 'the painting is the place (the resting scene) and a '
      + 'conversation is its speaker\'s painting: "no more than 2% paintings unresolved in the first 5 steps of 100 '
      + 'random worlds" (the owner, 27 November)', read: 'unpainted' },
    // A life's days (the owner, 1 December; scripts/quantity/days.ts, OR-6121 to OR-6123).
    { id: 'daily', label: '1. Combats a game day off the core loop, walked', kind: 'band', floor: 1,
      why: 'even off the Gladiator start and not led along the core loop, a combat a day of game time at least (the '
        + 'owner, 1 December, who had said one or two; ten times the fights since the 28th: DR-397): the census walks\' fights over their game time, pooled (a fight too rare to read a '
        + 'rate from one walk\'s hours), off the first dungeon, the core loop\'s own, where the page\'s gold now leads '
        + 'every new life (OR-1501; OR-7128: a1\'s two hours below had read as 15 fights a day), and off the nights slept '
        + 'in the town for the fights there (OR-12097); each walk\'s, its time below, those nights and the '
        + 'five-expedition lives\', said beside it', read: 'daily' },
    { id: 'exposure', label: '5. Atlas colours both offered and taken, walked (median, of 5)', kind: 'report',
      why: 'a life meets every kind of opportunity and takes some of each (the owner, 1 December: "exposure to the '
        + 'different Atlas colours"); each colour\'s rows offered and taken said; a floor where one is clearly too low',
      read: 'exposure' },
    { id: 'novelty', label: '5. Words never seen before, an hour of play past the first, walked (median)',
      kind: 'report', why: 'the interest of choices (the owner, 1 December: "how many new words a player sees as time '
        + 'goes on"): the rows\' labels and the narration, each press\'s words not shown before, hour by hour (an hour '
        + 'sixty presses); the curve said, a report first', read: 'novelty' },
    // A hundred starts rolled and sampled (the owner, 19 December; OR-8735; scripts/quantity/starts.ts).
    { id: 'terrains', label: '12. Terrains a new life begins in, of the first country\'s four', kind: 'up',
      why: '"you should have starts in every terrain" (the owner, 19 December): a terrain is begun in once a first town '
        + 'is written for it (SettlementArchetypes); may only rise', read: 'terrains' },
    { id: 'beginnings', label: '12. Ways a new life begins, by its reason and whom it meets first', kind: 'up',
      why: '"once we have more openings you should hit every opening type" (the owner, 19 December); each begins on the '
        + 'way into its town since the 28th (DR-376); may only rise', read: 'beginnings' },
    { id: 'inhex', label: '12. Starts with the first dungeon in the town\'s hex (%)', kind: 'band', floor: 100,
      why: '"There\'s a dungeon in your hex" (the owner, 19 December; AGENTS.md: in its hex, or within two): two '
        + 'levels held, its way in within two hours\' walk of the town\'s heart, every start', read: 'inhex' },
    { id: 'basics', label: '12. Starts whose town has a bed, a trader and a healer (%)', kind: 'band', floor: 100,
      why: '"The town you start in should have basics" (the owner, 19 December): the house, the store and the shrine, '
        + 'every start', read: 'basics' },
    { id: 'unusual', label: '12. Starts whose town has an unusual site (%)', kind: 'band', floor: 100,
      why: '"and at least some unusual sites" (the owner, 19 December): a room of the town beyond its basics, every '
        + 'start', read: 'unusual' },
    { id: 'apart', label: '12. Starts whose world names no two places alike (%)', kind: 'band', floor: 100,
      why: '"we shouldn\'t produce worlds with dupicate POI names at the world level" (the owner, 21 December; '
        + 'OR-9213): every named place the map can show, whatever installs it (QuantityTwins), every start',
      read: 'apart' },
    { id: 'sites', label: '12. Unusual sites of the first towns, by kind, across the starts', kind: 'up',
      why: '"at least some unusual sites" (the owner, 19 December), drawn from a repertoire so that two starts differ '
        + 'in what is found in their town (OR-8754): each room of a town beyond its basics by its kind; may only rise',
      read: 'sites' },
    { id: 'staged', label: '12. Situations and kits a new life begins with, across the starts', kind: 'up',
      why: 'situations come from a varied repertoire (AGENTS.md; OR-310, OR-311): the stories installed with a new '
        + 'life, near enough to be begun with it; may only rise', read: 'staged' },
    { id: 'deepkinds', label: '12. Kinds of the first dungeon, across the starts (by terrain said)', kind: 'report',
      why: '"more variation in town/dungeon/monster design" (the owner, 19 December): what lies under the first town\'s '
        + 'wild, drawn from the deep repertoire (FirstDeep), said by the country\'s terrain', read: 'deepkinds' },
    { id: 'bosses', label: '12. Kinds leading the first dungeon\'s first two levels, across the starts', kind: 'up',
      why: 'each of the first dungeon\'s two levels of serious resistance has a boss (AGENTS.md\'s starting world), drawn '
        + 'so that two starts differ in who leads (the first level\'s by the country: DeepCountries); may only rise',
      read: 'bosses' },
    { id: 'caches', label: '12. The least the first dungeon\'s first two levels hold to carry home, across the starts',
      kind: 'report', why: 'each held level has a treasure cache (AGENTS.md), rolled on the deep\'s tables, never '
        + 'placed: the least of any start\'s, each level\'s median and spread said', read: 'caches' },
    // Whether it matters who somebody is (the owner, 25 December; OR-11380, OR-11388; scripts/census/differs.ts).
    { id: 'differs', label: '13. Things the first rooms have for a life of another calling or birth and not for the '
      + 'common run (a life\'s mean, s0 and s4)', kind: 'up', why: '"not just being able to _create_ a different '
      + 'character but having that difference make a difference in the world" (the owner, 25 December): acts offered, '
      + 'things told and greetings, counted and not shared out, so that more for everybody never reads as less for '
      + 'somebody; may only rise', read: 'differs' },
    { id: 'identity', label: 'Consequential people with a name (%)', kind: 'report',
      why: 'OR-304, OR-281: unbaselined at first', read: 'identity' }];
}
