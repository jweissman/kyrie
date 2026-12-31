import { describe, expect, it } from 'bun:test';
import { ReadsCensus } from '../scripts/performance/reads-census';
import kept from '../ratchets.json';

// The work the world's rules and the kept groundings do over the warrior's golden walk (scripts/performance/
// reads-census.ts), held as it falls (OR-1436, OR-1700): the rules solved (past their idle check), the rules that held
// (the same, whatever is passed over: what fires is the world's), and the schemas' groundings asked again. Written
// back here as each falls.
// 28 November, on one vocabulary of keyed reads (KeyedReads; ReadDependents, LineReads): rules solved 15,445 -> 5,575,
// held 600; groundings asked again 4,443 -> 3,401, of which giving nothing 3,900 -> 2,883. Read again on main after
// batch5 (the Atlas grounds): 3,403 and 2,885, the builder's base having been older.
// The core's callings (OR-2093, OR-2094): a thief's catch at the deep's casket and order chest and a monk's tumble over
// a wire are schemas more, asked over the walk and giving nothing there: 14 groundings each way, 3,403 -> 3,417 and
// 2,885 -> 2,899, the rules unchanged.
// Going in unseen (OR-2095): stealing through a savage band's room is a schema more, asked over the walk and giving
// nothing to the warrior, who has no stealth: 29 groundings each way, 3,417 -> 3,446 and 2,899 -> 2,928. The mystic
// (OR-2440): Empathy's reading of a feeling, a schema more, asked and giving nothing there: 3,448 and 2,930.
// 29 November, a rule held to the clock woken when its reading comes to it (OR-2071, RuleTimers): rules solved
// 5,575 -> 4,675, the same 600 holding; the groundings unchanged. The arcana (OR-2580): the black cards' prices and
// the table's hand, rules 4,675 -> 4,796, held 601; groundings 3,448 -> 3,495 and 2,930 -> 2,977.
// perf2 (29 November): a grounding kept for a supposed world held by what it read, as the world played in's is, in
// either slot (KeptGroundings.held): groundings 3,495 -> 3,356 and 2,977 -> 2,866, the rules unchanged.
// anchors-1129: the tally-board's depth kept in one rule woken as a room is first been in (22 on the walk; it had been
// four rules woken as the company moved, 225 more), and the station rules beside it (standing-1129's: its keep and
// song asked of a house's station): rules 4,796 -> 4,863, groundings 3,356 -> 3,429 and 2,866 -> 2,939 (two for the
// work asked once the matter is heard), held 601.
// The Grandam's second voice (integrate-1129): the undertown template's question of the quarry's wingless wheel
// (Topic {t}_u_pit_road_asked, the innkeeper's word of the Wardens of the Repaired Road) is a schema more, asked once
// over the walk and giving nothing there: groundings 3,429 -> 3,430 and 2,939 -> 2,940, the rules unchanged.
// The second expedition's (expedition2-1129): rules 4,863 -> 4,886, the first return met at the board's house, the
// delver found and brought home, his time, and the dead let by the blessed, each one rule woken as the company moves;
// groundings 3,429 -> 3,434 and 2,939 -> 2,944, the five questions of the matter (what the Company stands, the hand,
// the blessing, and each closed), asked as the board is.
// Both together: groundings 3,429 -> 3,435 and 2,939 -> 2,945, rules 4,863 -> 4,886.
// Aphrodite and Winter (cards-1129): rules 4,886 -> 4,924, the two cards' daily prices (a ration spoiled, none
// joining) asked each day though no one in the walk holds them; held to the holder is OR-4502.
// The playtest of 30 November (play-1130): groundings 3,435 -> 3,451 and 2,945 -> 2,961, the drawn merchant's three
// questions and the asking along (where home was, where next, the trade, come along), and the purse's gates on a hire,
// a bed, a lesson and a fee, each asked as the walk meets a merchant or an offer and giving nothing there; the rules
// held down by perf4's guards, 4,924 -> 4,126, kept at that.
// The second descent (descent-1130, OR-4291): rules 4,126 -> 4,134, the gnolls' rumour, the town's warning and the
// shrine's ward, each woken as the company moves.
// attack-1201 (OR-1700): what reaches proposes compiled (QueryProposals) and asked first as a need of the schemas
// that ask it of the actor (SchemaAsks): of attack's groundings asked again, 45 -> 43, every one grounded whole before
// and 7 now, the other 36 settled unmet (no opponent reached) without a grounding; listen, look_closely, prod, burn,
// push and pry with it. Groundings 3,451 -> 3,438 and 2,961 -> 2,950, settled unmet 2,218 -> 2,439; the rules the
// same.
// The start's seam (seam-1130, OR-4544): rules 4,134 -> 4,143, the company's part installed after the country's other
// modules, so that the country can be made once: thirteen rules (the undertown's newcomers, bats and hurt talk, the
// home's dogs, two of the howe's and one of the adit's) asked once more or less as who comes joins after the country,
// net nine more; what is woken and asked again only for the part held on falls 8,525 -> 7,379. The groundings and
// what held unchanged.
// Both over main (1 December): rules 4,142, the seam's +8 on OR-1700's 4,134; retested 7,293.
// consequence-1201 (OR-5170): rules 4,134 -> 4,138, the Rì's book's custody read where the drove's waterfront and
// the sea-gate's prowling answer it, and the reeve's rule that has it off Mardle, each woken as the walk writes.
// Both over main (1 December): 4,142 + the custody's 4 = 4,146.
// atlas-1201 (marked acts preferred for the four, the owner, 1 December): the reeve's talk is led in the four now, and
// a led talk asks what it is led for, so the walk's line asking her the sea-gate is gone, 59 turns -> 58. Held
// 601 -> 597: the howe's three weather rules each held one turn fewer (28 -> 27), and the talk ends held once fewer
// (conversation_ends 1 -> 0, take_leave's grounding gone), the talk opened and asked in one act. Settled unmet
// 2,439 -> 2,438, the turn fewer; rules 4,146 -> 4,137 and groundings 3,438 -> 3,435 under their ceilings.
// boredom-1201 (OR-5442): below is hungry work, three rules for each deep site (going down, gone down, coming up),
// woken as the company moves: rules 4,146 -> 4,384, the rest the same.
// Both over main (1 December): atlas's held and unmet with boredom's rules.
// boredom2-1201 (OR-5443): the Company's old hand come up to the board's fire on the first return, one rule woken as
// the walk is met there: rules 4,384 -> 4,385, the rest the same.
// spine-1201 (OR-5412): the attention where a leg comes and the telling's who is owed ask the schemas their reasons
// read (AttentionReads; Owed: the topics), through the line the whole frame is asked by (KeptGroundings.all's only),
// what a write woke of the rest kept pending for the whole: no longer every act on offer grounded where something is
// said. Groundings 3,435 -> 3,320 and nothing 2,949 -> 2,854 (main's over the same walk, 1 December); settled unmet
// 2,438 -> 2,363 with them, the 75 schemas a narrated leg's whole frame had asked, unmet, and no longer asks at all.
// Both over main (1 December): boredom's rules (4,385) with the spine's groundings, nothing and unmet.
// spine-1201 (OR-2070): a rule found idle by its solve, or by a part asking of no variable (a guard through a query:
// faced(), waylaid()), held on what that solve or test read (KeyedReads.read: its ?variables by what they were bound
// to), not on all its condition names whole: rules solved 4,375 -> 3,979, the part held on asked again 7,764 -> 6,649,
// held 597; the rules woken by at read whole 606 -> 0 (been_there, stood_first, temper_shies by at(party, ·) now).
// Over main: boredom2-1201's one new rule (the old hand's), 3,979 -> 3,980.
// perkmap-1201 (OR-6093): a perk to take at every level (take_perk), a schema more, asked over the walk and giving
// nothing there: over main's walk it is asked twice, grounded and giving nothing each time (groundings 3,320 -> 3,322,
// nothing 2,854 -> 2,856, unmet 2,363 -> 2,365).
// gold2-1202 (OR-6020): binding a fallen one's wounds (bind_wounds) a schema more, asked over the walk where no one is
// down and giving nothing there: groundings 3,322 -> 3,325, nothing 2,856 -> 2,859, unmet 2,365 -> 2,368.
// tarot-1201 (OR-6087): core.kyr's two general rules for the Arcana (renounced: a capability its holder cannot use;
// spares: someone its holder may not strike first) asked over the golden walk: rules 3,980 -> 4,111, and 11 more
// groundings, nothing and unmet. A cost to win back: they are read where no card is held.
// entry-1202 (OR-7113): the king-barrow's long passage secure, its dead in the recess, their wandering asked after 14
// times, not 15 in the passage: rules 4,111 -> 4,109.
// companions-1205 (OR-7452): the ledge companion's and the traveller's arcs, their turns and exits as rules, three
// woken over the walk where the company meets them: rules 4,109 -> 4,112.
// pendles-1205 (OR-7452): the Pendles' stories, quests, turns and exits, their topics grounded over the walk where
// the company meets them at the board: groundings 3,336 -> 3,346, nothing 2,870 -> 2,880, unmet 2,379 -> 2,389.
// rest-1213 (OR-7975): a game's rules that say nothing fire once as it begins, before anyone acts, so what held from
// the start holds there and not at whatever later write woke it: held 597 -> 588 (the nine walk firings of rules true
// from the start: the toll-keepers' dear rations at s3 and s4, the s1 odds, the factors' abroad note, the howe's two
// fates and the like), rules solved 4,110 -> 4,102; one schema fewer asked over the walk each way, so groundings
// 3,346 -> 3,345, nothing 2,880 -> 2,879 and settled unmet 2,389 -> 2,388, nothing grounded that had been settled.
// witness-1214 (OR-8041, 8 December): confronts asks sees (a Person's Seen when), and temper_let_go lets a warning go
// when its giver is gone or no longer seen, in one rule. Measured over rest-1213 on main: rules solved 4,102 -> 4,090
// (4,112 -> 4,110 before it, on its own base), the rest the same.
// topo-1216 (OR-8098, 8 December): a town's ways follow its quarters, so a place of another quarter is come to through
// that quarter's heart (the market street between the green and Holgar's). Over main: the walk restated by the
// player's own rows, a street of the town known once anywhere in it is stood in (travel:region__s1_shop, and back to
// the green by travel:region__s1_green), 58 turns as before; four arrivals more at the market street, every rule
// woken as the company moves asked once more at each (rules 4,090 -> 4,142). Won back, and more: a sparing card asked
// before where the company stands (arcana's sparer: card_spares 56 -> 11 asked, a company holding neither card held on
// its hand) and what a fearful thing fears, and whether the company can do it, asked before where they stand
// (temper_shies 45 -> 1): rules 4,045. An action done at one place named in its precondition (a town's "Lend a hand"
// on its own green, the scrivener's reply, a rented room's letter) shut wherever else the actor stands (PresenceGate's
// site): groundings 3,345 -> 2,925, nothing 2,879 -> 2,478, and settled unmet 2,388 -> 1,993 with them, each schema
// the gate shuts one the needs had settled unmet, never one grounded whole (the falls the same, 426, over the branch's
// walk).
// Held 588 -> 585, the world's: by the route's minutes the howe's three weather rules each hold twice fewer (27 -> 25)
// and one lingering fewer, with four comings more at the market street (came_here 32 -> 36). attackUnmet 36 -> 40.
// belief-1217 (the corpus thread, 10 December): three shared laws of belief asked once each (refuted_heard, borne_out,
// believed_again: rules 4,045 -> 4,048), and core's stood_first asking whether the company has stood anywhere before
// where it stands, so that no move wakes it once it has: rules 4,021.
// The debt's two shared laws (debt_called, debt_settled: OR-8159), each asked once: 4,023, below main's 4,045.
// The owner's corpus raise of 11 December (abc097a41 and the seven after it: every conversation a world consequence,
// authored conflict deepened, an encounter's talk preparing its fight): rules of the world's own, solved over the walk,
// 4,023 -> 4,029, bisected to those eight on 17 December (OR-8679), the owner allowing the rise. And settled unmet
// 1,993 -> 1,871, bisected to 0f7afdff2 (OR-8587): the coin a counter's wares want read only for its wares, the priced
// acts no counter offers no longer grounded every turn, so not settled unmet either: work no longer asked at all.
// act-1221 (OR-9141): a schema's needs of stored facts joined smallest first (FactJoin) read what they rest on and no
// more (the ways into the place by the few who could come through them, not every way in the country), so a write
// that touches none of it wakes none: groundings asked again 2,777 -> 2,590, nothing 2,331 -> 2,144 and settled unmet
// 1,888 -> 1,701, the same 187 each, each settled unmet before and no longer asked at all; the rules the same.
// Held 585 -> 584 (takeup-1221, OR-9360): the Numbered House's mirror is withheld only where the company stands at its
// ring, so the company's torch lit in the adit no longer lets it far off (bronze_ring_set_mirror__allowed held 1 -> 0).
// bargain-1222 (OR-8103): the newcomers' bargaining folded into temper_yields as one more way a band yields, no rule
// of its own: rules 4,029 -> 4,021, and held 584 -> 583, the world's, one fewer rule holding as asked again.
// adit-1224 (OR-9162): the adit its script alone, its flags gone, so its acts are grounded on the world's own facts:
// groundings asked again 2,590 -> 2,588, nothing 2,144 -> 2,141 and settled unmet 1,701 -> 1,698, each settled unmet
// before and no longer asked; rules and held the same. Its knot in order (OR-9506), its acts waiting on the stake they
// serve: groundings 2,588 -> 2,582, nothing 2,141 -> 2,135 and settled unmet 1,698 -> 1,692, the same six fewer.
// trail-1228 (OR-8127, 28 December): what a company has done is heard of in the two nearest towns, and a story the
// land grew in the nearest: the shared rules that say who has heard are solved as a day turns, rules 4,021 -> 4,033.
// parser-1228 (28 December): a campaign begins in the world its modules were joined into, whose stamps are each fact's
// own (OR-9821), and seven rules were held on the clock where they had been on who is there: 4,031 -> 4,038. A part
// that reads the clock is held on only where no other fails alone (RuleHolds.stays): 4,038 -> 3,948, the same rules
// holding. The groundings (2,529), nothing (2,084) and settled unmet (1,730) are main's, not written here as they fell.
// planner-1228 (OR-10482): who a traveller has at home is bound by the planner, and the first town's traveller no
// longer has theirs where the walk goes: held 583 -> 582 (region__s1_traveller_homecoming held 1 -> 0), the rest
// the same.
// rung2-1228 (OR-10660): what goes about a deep level goes home by the next dawn, a rule each deep site, asked first
// whether the company has been in at the site's mouth (two askings, one a site); and whether the company is below, a
// question of no variable the rules of going hungry there ask, asked again alone as it moves: rules 3,948 -> 3,848,
// the same holding.
// word-1228 (OR-10604): a word given binds whoever serves the giver, eight rules asked once each for the two there
// were: rules 3,835 -> 3,845, under the ceiling. The howe's clerk gives his leave as he tells of the howe, so that his
// telling does something and is not offered to be heard again: groundings 2,529 -> 2,528, nothing 2,084 -> 2,083 and
// settled unmet 1,730 -> 1,729, the same one, settled unmet before and no longer asked at all.
// tell-1228 (28 December): the facts of named things alone are asked before any other need (SchemaAsks: a matter
// raised, a door standing), so that what the company carries, the hour and the sky no longer wake an act settled
// without them: groundings 2,531 -> 2,498, nothing 2,086 -> 2,053 and whole 799 -> 769 (the sky watched asked 23
// times, now 8), with three acts new to the walk among them (the inn told of the first level at two houses, a vessel
// bound); rules 3,840.
// loops-1228 (OR-8560): Explore a schema more, asked once and giving nothing there; won back by a wild's striking out
// across it, asked first whether the company has been to any landmark of it, and so no longer at every move elsewhere:
// groundings 2,498 -> 2,457 and nothing 2,053 -> 2,012. Its two rules likewise, by one rule for every rover's coming
// where each had asked at every move whether the company was on its ground: rules 3,840 -> 3,645, the same rover come.
// bricks-1228 (OR-11113): a trouble is brought up to the walk as it crosses the green, once: held 582 -> 584, the
// calling over (brings_up) and the turf-cutter's own words for it, one each. Whether anybody with a trouble is near is
// asked first, of no variable (troubleNear), or the rule was solved again at every move: rules 3,659 -> 3,619.
// roles-1228 (OR-11095): what an act asks of the place it stands at alone, and is no plain fact (not indoors, a pile
// lying there, a place to search), is tried of that place before the act is grounded there (SchemaAsks.standing: camp,
// search and a pile gathered up), and so settled without: whole 769 -> 700, with the walk's warrior a field marshal at
// heart now, whose drawing out of a band next door is asked fifteen times and gives two.
// And a schema's need of the place is asked of what stands there before where the company does (SchemaAsks.made), so
// that a move elsewhere wakes nothing: the dens' rites, the winding-key and the tower's sigils, each asked once a turn
// of a world where a skill is supposed, no longer: groundings 2,475 -> 2,391 and nothing 2,028 -> 1,944, the rouse's
// fifteen and a keeper healer's three among them, and settled unmet with them; the rest the same.
// next-1224 (24 December): with the spells, the rounds, the levels and the fights beside it, one grounding more is
// asked and gives nothing, 2,391 -> 2,392 and 1,944 -> 1,945, against main's 2,457 and 2,012, and one more is grounded
// whole, 700 -> 701, against main's 769; the rest the same.
// favours-1224 (OR-11135): whoever goes with the walk asks a favour of it where the boat is poled back, a line of the
// walk more answers it, and what comes of it is met on the way home. It is the walk's first story to come in on the
// way, and every act had been grounded once more over the module joined, none of its groundings kept: 2,392 -> 2,741.
// What a schema grounded to is carried now to a module joined from its own (KeptGroundings, OR-11167): 2,442, of which
// the favour's three acts are 6 and a camp made where a wayfarer now stands 41, her eighteen questions among them.
// Paid for by what need not be asked (25 December): an act shut to the company (nobody it needs is there) is passed
// over when a few acts alone are asked for, as it is when all are; the parts of a need that share nothing are asked
// each by itself, so that what is unmet is all that is read (SchemaAsks.made: a room of the company's own had been
// asked after the place it stands at, at every move); a thing reached is tried first by the changes it has; and a
// purse supposed full is the same purse after every coin. Groundings 2,442 -> 2,362, giving nothing 1,983 -> 1,905,
// whole 721 -> 616. Whether the company stands by a landmark is asked of no variable by those who remark on it
// (fellows.kyrt): rules solved 3,674 -> 3,525. Each under what it was before the favour (2,391, 1,944, 701, 3,645).
// Later the same day a fact of the company asked for whole is filed by its other end (KeyedReads.exact): rules solved
// 3,525 -> 3,499, the parts of them asked again 6,723 -> 4,817. The traveller at the house may be paid with six coins
// more, one act more that is asked and gives nothing: groundings 2,363 and nothing 1,906, both under main's.
// The rules that hold are the walk's own, 584 -> 595: `lingers` 10 more, `goes_along` 2, the favour's 3, the pump's 3
// and the evening's 2, and the howe's weather 9 fewer, the hour a turn later.
// What is held of them is now what is grounded whole, the groundings asked again less those settled unmet: 799, and
// no more. Settled unmet had been held from below, and fell whenever a question was no longer asked at all, which is
// less work and not more (2,439 -> 2,438, 2,438 -> 2,363, 2,388 -> 1,993, 1,888 -> 1,701 and four more above, each
// written back by hand). A need that stops settling what it settled is still caught: it is grounded whole again.
// differ-1225 (OR-11380): what one calling notices in a house is an act and no rule, so the rules that hold are the
// walk's 595 still, and fourteen rules more (a house cold to a company, an old acquaintance) are asked once each. Paid
// for by what is asked first: a rule of one temper asks whether any of that temper is where the company stands
// (facesOf), and not whether anybody of any is, so that a house of tame folk wakes none of the wild's: rules
// 3,499 -> 3,360. An offering asks from the shrines whether one is by (byShrine), so that no move elsewhere is a
// question to it: groundings 2,363 -> 2,341, giving nothing 1,906 -> 1,878; and a look down asks whether any way drops
// from there, before every way of the place is grounded: whole 616 -> 600.
// ab-1226: the actor's own plain facts of a named thing are asked before what else is closed (SchemaAsks.made): sat
// down at the cards, one key and seldom written, before whether the actor wears a card, which every change of what they
// carry asked again. Groundings 2,365 -> 2,339, giving nothing 1,902 -> 1,876.
// batch-1227: Carlin's favour on the walk is the white horse, where it was a man to be fought on the road (OR-12456),
// and the evening he cost is not spent: held 595 -> 586, the rules the same by their names but for the favour's own.
// What lingers held 230 -> 220 times, two townsfolk's nights and a tinker's works once fewer, the hill's weather twice
// more.
// srd-land-1227: the SRD's spells of the world (a view kept of a friend, a survey, a ward on a place, a circle, a meal
// shared), thirteen shared rules more, each asked once as the world begins and never woken over the walk, and eight
// acts more, asked fifteen times between them and settled unmet, as no one there can cast them: rules 3,498 -> 3,511,
// groundings 2,351 -> 2,366, giving nothing 1,874 -> 1,889. Rule by rule and act by act nothing else moved.
// batch-1227h: fifteen pastimes left half done are as they were first seen, a rule each solved once (OR-12905), and the
// rule of the first place stood in, woken by every move and never held again, is asked once: rules 3,498 -> 3,477.
// Over both, 3,490.
// economy-1228: the one on the ledge who comes on account and is paid (OR-13001), and whoever holds the way down, heard
// and kept clear of (OR-13004), two rules each, every one asked once as the world begins and never woken over the walk:
// 3,490 -> 3,494.
// messenger-1229 (OR-12577, 28 December): somebody sent to find a company is seven shared rules more, their going
// home one and the first messenger's own three, each asked once and never again on a walk where nobody is sent:
// 3,490 -> 3,501. Paid for by the cards: whether a company holds one is asked from the card (arcana.kyr's
// holdsCard), so that a thing taken up or put down asks no card's rules again where nobody holds any:
// 3,501 -> 3,393, the same holding.
// Over both, 3,397.
// cold15-1229 (OR-13157, 28 December): whoever calls the company over from their door has a rule of their own, asked
// again with each day and each place come to: 3,397 -> 3,400.
// danger-1229 (OR-13020, 28 December): the waits of hours ask who stands where the company does, so the three offered
// are grounded again at each place come to: groundings 2,366 -> 2,447, whole 609 -> 680, nothing 1,889 -> 1,899.
// talk-1228 (DR-522, DR-524, DR-528, OR-13325; 28 December): asking anybody after a healer, three words that warm,
// three ways with an answer kept back and the four ways at Honoria's table fit in what was kept: 2,447 and 1,899. The
// want, that nobody is known for it and that no enemy is near are one query (services.kyr's openWant), so that a
// company in want of nothing is not asked again whether it is threatened at each step of a fight.
// night-1230 (30 December): the walk is three turns longer, 63 where it was 60, for the footpads its second day meets
// on the bridge (OR-12097): held 586 -> 598, rules 3,400 -> 3,446, groundings 2,447 -> 2,604, nothing 1,899 -> 2,033
// and whole 680 -> 717. A turn asks about what it did (rules 56.7 -> 54.7, groundings 40.8 -> 41.3). Some 40 of the
// groundings and 20 of the rules are the coin that lies now by each band of the deep (OR-13666). The owner allowed the
// five for the longer walk.
// first-deep-1230 (OR-13731, OR-13726; 30 December): whoever goes about a level of a deep waits on the company being on
// it, one question of no variable (sites.kyrt's wanders), where each had been asked again every watch wherever the
// company was; and lights bought for a day are two rules and two that keep whether it has any: 3,446 -> 3,317, the
// same holding, the groundings as they were.
// reds-1231 (31 December): the bonds' two rules for a quarrel made up (OR-13899) are asked once each: rules 3,317 ->
// 3,319. Where a company has been is written as it comes there by the two rules that say it came, and by the engine at
// each commit, so that the rule of its own, woken at every move with nothing left to write, is gone: 3,319 -> 3,270,
// the same holding.
// batch 43 (31 December) had put five on it, 3,275: a captive seen and left bound (OR-14017) two, somebody looked for
// who is there no longer (OR-14020) two, and the quiet of the dying (OR-13859) one. That last is no rule now, but asked
// where a word is weighed; and the deep's tally asks first whether the company is in the deep, or has been in at
// its mouth and has nothing tallied, where each room first been in, anywhere, had woken it: 23 -> 1. 3,275 -> 3,252,
// the same holding, the groundings as they were.
// hires (31 December) had put 669 on it, 3,921: whether somebody hired asks for a share, and whether their week is out,
// were asked of whoever went along at every watch. The night slept is weighed against the week and not the clock, the
// week's end is a rule's own part and written once (RuleTimers), and all nine rules of a hire are asked 13 times where
// nobody is hired; over 297 watches with two and three hired, 6. Paid for by the cards, whose odds ask of each card
// whether it is held and not of each thing (10 fewer), and by whoever is good company, asked for first (3): 3,252. Its
// acts name no place, and the parting no watch, where each had been grounded again at every step with somebody along:
// groundings 2,638 -> 2,592, whole 746 -> 705, nothing 2,033.
// second-offer-1231 (31 December): a trouble put off and brought up once more (OR-14075) is asked seven times over the
// walk. An outing's beginning had been asked at every move; whether the company stands in a peril is asked first,
// 49 -> 1. 3,252 -> 3,211, the same holding.
describe('the rules and groundings asked again over the golden walk', () => {
  it('ask again no more than they did, and the same rules hold', async () => {
    ReadsCensus.install();
    await ReadsCensus.walk();
    const now = ReadsCensus.counts();
    expect(now.held).toBeLessThanOrEqual(kept['reads-census.held.min'].value);
    expect(now.held).toBeGreaterThanOrEqual(kept['reads-census.held.max'].value);
    expect(now.rules).toBeLessThanOrEqual(kept['reads-census.rules'].value);
    expect(now.groundings).toBeLessThanOrEqual(kept['reads-census.groundings'].value);
    expect(now.nothing).toBeLessThanOrEqual(kept['reads-census.nothing'].value);
    expect(now.whole).toBeLessThanOrEqual(kept['reads-census.whole'].value);
    expect(now.attackUnmet).toBeGreaterThanOrEqual(kept['reads-census.attackUnmet'].value);
  }, 300000);
});
