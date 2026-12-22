import { describe, expect, it } from 'bun:test';
import { SpecHorizons } from '../../scripts/spec-horizons';
import kept from '../../ratchets.json';

// The specs by horizon, held toward the cheapest (OR-407; the owner, 24 November: "just testing a tiny rule doesn't
// pull in the universe"): by the dearest thing each spec file starts (scripts/spec-horizons.ts: none, a tiny world on a
// declared horizon, one on the whole of the shared rules, one world, the corpus). A fragment declares its horizon
// (Tiny.start(kyr, { horizon: [...] }): the kernel and the packages it is proved among); the specs on a horizon only
// rise, and the tiny worlds on the whole shared rules only fall, each count written back here as it moves.
// 27 November, the first readings: of 1,823 spec files, 440 start no world, 14 a tiny world on a horizon, 234 one on
// the whole shared rules, 444 one world, 691 the corpus.
// 14 → 16 on rebasing onto main: the way on (the kernel) and rest within reach (probing) put on their horizons.
// 16 → 20: the gamma probes, each file on the kernel and the packages its probes read.
// 20 → 21: the chart kept without where the company stands, on the kernel.
// 21 → 23: the grounded questions and the character within reach, on the kernel.
// 23 → 24, 234 → 233: the knowledge indicator's wagoner on the kernel (PR #25), over main.
// 24 → 85: Copilot's 51 narrowings of 28 November (PRs #19 to #70), batched; 233 → 179 on the whole rules.
// 85 → 86 over the stack: the deep renewed on its horizon (inhabitants, probing).
// 86 → 95: Copilot's further narrowings of 28 November (PRs #71 to #88), batched; 179 → 176 on the whole rules.
// 95 → 97: If in consequences, its spec and pin on the kernel.
// 97 → 103: the Empty Seat's specs on their horizons.
// 103 → 104: the foreboding and small fights' specs on their horizons.
// 104 → 106: the haggle, the pile and who goes first on their horizons.
// 106 → 108: the way down made sure, its spec and pin on their horizons.
// 108 → 109: a life let go, on the kernel.
// 109 → 110: fights foreboded and turned, over a life let go.
// 110 → 111: the stair both ways, on the kernel.
// 111 → 112: one act to draw out a room's band, on the inhabitants' horizon.
// 112 → 113: every band heard told, on the inhabitants' horizon (OR-1951).
// 113 → 139: the costliest specs on the whole rules narrowed to the packages they read (28 November); 176 → 150.
// 139 → 140: the banshees' turn, on the inhabitants' horizon.
// 140 → 169: 29 more narrowed, warning and awaits read as optional where the inhabitants may be absent; 150 → 121.
// 169 → 201: 32 more, the narrowing reading undeclared names back to the packages that declare them; 121 → 89.
// 204 → 208: the core's four callings' first hours, each on its horizon (the thief's, the monk's and the warrior's on
// probing, the mage's on care and the canon).
// 236 → 237: a portrait of one's own people (portraits-1129), a tiny world on its horizon.
// 237 → 239: heard below and a ward before (barrow2-1129), each on its horizon.
// 242 → 244: a recruit's own arms (wield-1129) and the high ground's fragment (lizardfolk-1129), each on its horizon.
// 244 → 245: armed once (arch2-1129), on the kernel.
// 245 → 246: one question on the frame (arch3-1129, OR-2803), on probing.
// 246 → 247: a new game's opening asked by the engine (arch3-1129, OR-2412), on the kernel.
// 247 → 248: the template words (lang-34), on its horizon.
// 248 → 249: sight in the dark (axe-1129), on probing.
// 249 → 251: inert acts' yard on the kernel (test-cheapening, its corpus case moved to CI) and sight in the dark
// (axe-1129).
// 251 → 252: the tally-board and its Company (anchors-1129), on the bonds, services and belongings.
// 252 → 253: the page and the terminal draw one question (maturity-1129, TB-09), on the kernel.
// 253 → 254: the second expedition set by the first return (expedition2-1129), on the same and the people.
// 254 → 255: Aphrodite and Winter, two black cards more (cards-1129), on the arcana.
// 255 → 256: a band a step on reckoned while the player reads (perf5-1130, OR-4540), on the inhabitants.
// 256 → 257: one act by either of two means (sev0-1130), on probing and belongings.
// 257 → 258: the transition IR's proving case (lang-ir-1201), the counterweight on probing and belongings.
// 258 → 259: a line told by its sense (lang-ir-1201), the wallow's reek, on probing.
// 259 → 260: an engine error thrown mid-act, caught at each client's boundary (guard-1130), on the kernel.
// 260 → 261: an offer whose presenting throws, dropped alone (guard-1130), on the kernel.
// 261 → 262: a small foe's bow taken, its gear id one Kyr reads (guard-1130, OR-4703), on belongings.
// 262 → 263: a device claimed by its author (lang2-1201, OR-4910), on the kernel.
// 263 → 264: a perception scanned by the character's (lang2-1201, OR-4912), on probing.
// 264 → 265: speech verbatim in every client (lang2-1201, OR-4914), on the kernel.
// 265 → 266: a telling that moves someone (cl31-1201, CL-31), on the kernel.
// 266 → 267: speech kept with its turn (cl31-1201, OR-2501), on the kernel.
// 267 → 268: an act perceived by its senses (lang4-1201, OR-4920), on probing.
// 268 → 269: the host running change_thing through the transition IR (lang4-1201, OR-4921), on probing.
// 269 → 270: one invocation identity for a command (lang4-1201, OR-4922), on probing.
// 270 → 271: a talk's roles typed (ar05-1201, AR-05), on the inhabitants.
// 271 → 272: a reading act typed (ar05-1201, AR-05), on the kernel.
// 272 → 273: a row's price typed (ar05-1201, AR-05), on the kernel.
// 273 → 274: the consequence census's yard (consequence-1201, OR-2352), on the kernel.
// 274 → 275: talk through the transition IR on the host (lang5-1201, OR-5290), on the kernel.
// 275 → 276: the reference reading observations as the host does (lang5-1201, OR-5291), on the kernel.
// 276 → 277: an act's time carried by its transition (lang5-1201, OR-5292), on the kernel.
// 277 → 278: an aim's shut place opened, looked for only where something bars a way (join-1201, OR-4881), on the
// kernel.
// 278 → 279: an act's watch carried by its transition (lang6-1201, OR-5381), on the kernel.
// 279 → 280: who says the words after an act carried by its transition (lang6-1201, OR-5382), on the kernel.
// 280 → 281: a row led and passed over giving its place (boredom-1201, OR-5440), on the inhabitants.
// 281 → 282: below is hungry work (boredom-1201, OR-5442), on needs.
// 282 → 283: the prestige classes, a foe's and a life's (prestige-1201), on the kernel.
// 283 → 284: a fight on the road, ended and pressed in (pedlar2-1201, OR-6402, OR-6403), on the inhabitants; the
// fight begun from the opening's meeting (pedlar-1201, OR-6400) moved onto them from the whole of the rules.
// 284 → 285: a scene never told empty after the opening (firstpage2-1201, OR-6602), on the kernel.
// 285 → 286: the gold at a standoff and with one of the company down (gold2-1202, OR-6020), on the kernel.
// 286 → 287: the Major Arcana, five cards' gifts and drawbacks (tarot-1201), on the arcana.
// 287 → 288: a lit light told only where the world holds it lit (keeps-1201, NP-19), on the kernel.
// 290 → 292: the map of the land earned three ways, and no row offered that no client draws (hexmap-1202, OR-7280,
// OR-7281), each on belongings and care.
// 292 → 294: the gold to the creditor, on services, and in the barrow, on probing and the inhabitants (gold-1203,
// OR-7351, OR-7352).
// 294 → 295: a quality said by its word or by its number (sheet-1204, OR-7410), on the kernel.
// 295 → 296: a member's persona, kept and shown, on the kernel and the station (persona2-1204).
// 296 → 301: five whole-world specs moved down to fragments on their horizons (inner-loop-1204, OR-7494).
// 301 → 302: the gold on through a site's rooms been to, on probing, and out of a talk by its leave, on the kernel
// (deeper-1203, OR-7363).
// 302 → 303: the watchman's bite and the broken pendant (encounters-1205), on the inhabitants and belongings.
// 303 → 304: the gold to the counter and the question's controls (play-1204), on the kernel and probing; the foes
// by their kind and the fight's head (play-1204), on the inhabitants.
// 304 → 305: the gold on through a site's rooms (deeper-1203) beside this branch's two, met on main.
// 305 → 306: the ledge's companion and the woods' traveller, their arcs on care (companions-1205, OR-7452).
// 306 → 307: the ledge companion's and the traveller's arcs on their horizon, met on main (companions-1205).
// 307 → 308: a company of four (ui-1205), on a fragment.
// 308 → 309: the Pendles' arcs on the tally's horizon (pendles-1205).
// 309 → 312: the Pendles' specs as the ratchet ledger of #91 counts them.
// 312 → 313: a question asked again, on a fragment of the kernel (contest-1206), where it had begun the Long Man.
// 313 → 314: a watch's rules, settling or in their order, on a fragment (rules-1208, OR-7793).
// 314 → 315: the gold that waits for a weary company's sleep, on the needs and services (gold-1213, OR-7986).
// 315 → 316: a row of the four titled by a question asks it at one press, on the kernel (talk-1213, OR-2324).
// 316 → 317: a spec of main's moved onto its horizon, its note not kept.
// 317 → 318: the rest past the four on one flat page, a town's walks no place's ways (menu-1214, OR-7989), on probing.
// 318 → 319: one offer a revision, the page's frame asking it once, on the kernel (offered-1214, OR-7964).
// 319 → 320: a spec of main's moved onto its horizon, its note not kept.
// 320 → 321: a lead on to the unseen never past a keeper reckoned beyond the company, on the inhabitants
// (gold-1215, OR-8094).
// 322 → 324: what an act did, told after its own words, on the belongings, and an act told alike by the page, the
// runner and the terminal, on the kernel (told-1215, OR-8131, OR-8135).
// 325 → 326: a site's way out toward the town, on the kernel alone (stop-1208, OR-8094).
// 326 → 327: belief moved by the world (a refuting fact heard, evidence heard of), on the belief package alone
// 327 → 328: claims and facts in a script's front matter, and testimony in its words, on the belief package alone
// 328 → 329: a debt owed by a day, called in and paid, in Kyr and in a script's words, on dominion alone
// 329 → 331: stacked with the census (census-1210) and the drop never led into stranded ground (OR-8094), each a
// spec on its horizon.
// (belief-1217, the corpus thread).
// 331 → 332: a companion asked to stay, or to come on, answers in their own name, on the kernel alone (bugs-1219,
// OR-7001).
// 332 → 339 (seven specs, polish-1219): a company of one gathering without its name, on the growing, and what is
// put in a casket held under it, on the belongings and the probing (OR-1781, OR-7538).
// · a herb that says what it is for where it is offered, on the growing and the services (polish-1219,
// OR-6188).
// · what a rest and a meal mend, said on their rows, on the care, the needs and the belongings
// (polish-1219, OR-6189).
// · the pack in the dark, its flames alight, on the belongings and the services (polish-1219, OR-6187).
// · a lantern lit told once, on the belongings and the services (polish-1219, OR-6186).
// · a close look that says what it finds, on the probing (polish-1219, OR-6200).
// +1: the lesser arcana, a quality carried and worn, on the arcana (arcana-1219, OR-8179).
// +1: the way back on the compass and the person lens from the start, on the kernel (back-1219, OR-8198).
// 342 → 345 (defects-1221): a talk's rows in the runner with their own leaves, on the probing and the inhabitants
// (OR-4440); a species like another with its own looks, on the inhabitants (OR-2429); and a danger come to in play
// named once, on the same (CL-37).
// 345 → 347: measured on main after the rebase (88c615442).
// 347 → 350 (defects-1222), three:
// +1: one of the four asking only the question its label says, on the probing and the inhabitants (defects-1222,
// OR-8201).
// +1: a sign of life told once, on the belongings (defects-1222, OR-7265).
// +1: a device's warning in a device's words, on the inhabitants (defects-1222, OR-1863).
// +1: a way by water told in water's words, on the kernel (defects-1223, OR-7225).
// +1: the pedlar in the ditch greeting as one hurt, on the inhabitants (defects-1224, OR-7267).
// +1: the aim's way out of the undercroft by the ways known, on the probing (defects-1224, OR-2326).
// +1: an aim toward a place under the ground gilded from the place above, on the probing (defects-1224, OR-1991).
// +1: a find put on a shelf, said so by the one schema, on the belongings (defects-1225, OR-8203).
// +1: a row titled for asking someone to join joins them at its press, on the inhabitants (defects-1225, OR-8017).
// +1: something given to who wants it, and handed back, on the belongings (defects-1226, FH-20).
// +1: a mark's promise read whole (a press's every event, a telling's sway), on the inhabitants (OR-8303, OR-8304).
// +1: a line that teaches, shown on a life's first page, told once, on the kernel (scene-traps-1209, OR-8380).
// +1: the inventory alone, its every move the page's, on the belongings (pack-1214, OR-8572).
// +1: the two-sense labyrinth, each wall lying to one sense, on the kernel (feel-1214, OR-8573).
// +1: whoever joins the company told once, on the kernel, and a spell learned, on the fantasy (spine-1214, OR-8574,
// OR-8575).
// +1: a figment seen through by a sense it does not fool, on the figments (figment-1214, OR-8585).
// +3: the waterside's boat, chalked riddle and drawing, Fun Friday's pins, on the inhabitants, belongings and
// probing (pins-1214).
// +1: who comes at the company as something is done told once, on the inhabitants and belongings (prose-1218).
// +1: a first town's kit told at the house's board and asked of its keeper, on probing (vary8-1219, OR-8904).
// +1: a room seen again by a light lit again, recalled, on the belongings (prose-1218, OR-8570).
// +1: a band that comes at the company as it fights another, met in the same command, on the inhabitants and
// belongings (assault-1218, OR-8700).
// +1: a calling declared in Kyr, read by the company's choices and a level gained, on the belongings (calling-1219,
// OR-8713).
// +1: what the company perceives, assembled part by part, held to the whole by its oracle, on the kernel
// (perceive-1219, OR-8596).
// +1: a command's result open until it closes, what is heard after its act kept by its hand, on the kernel
// (tell-1219, OR-8739).
// +1: the first town's encounters drawn from a repertoire, each played on its town's three rooms, on the probing,
// inhabitants and belongings (vary2-1219, OR-8754).
// +2: a fact read by another than its thing, on the inhabitants and probing, and a known way on toward a site, on the
// inhabitants (regress-1219, OR-8840, OR-8860).
// +2: a beast in the race and a debt come due, kits decomposed from the adventures, on the probing (shapes-1219).
// +2: a neighbour on trial and a toll on the crossing, two more kits so decomposed, on the probing (shapes2-1219).
// +1: a lens of more than four by its question's pages, the terminal and the runner beside it, on the inhabitants
// (four3-1219, OR-8960).
// +1: fewer questions at the decision's askers, the same answers, on the kernel (perf-1220, OR-9100 to OR-9102).
// +1: a temperament's rules asked of whom the company faces, on inhabitants and canon (act-1221, OR-9140).
// +1: a command's checkpoint of who is in each group, on the kernel (act-1221, OR-9142).
// +1: a thing of several acts asked in place of the four, in the one frame, on the probing (exit2-1221, OR-8669).
// 460 → 462 (lower-1222, OR-9510): a search broken off by its light, and the inn's work and song, each off a drawn
// world onto a tiny one on the services.
// +1: the adit's three statements in the script dialect (a member put at risk, the catalog's bread eaten), on the
// belongings (adit-1224, OR-9162).
// +1: a talk opened that pays nothing, its payment its own row, on the probing (run1fix-1224, OR-9890).
// +1: a way beyond the hex never led with the map carried but as the aim's gold, on the belongings (maponly-1224,
// OR-9840).
// +1: the presenter's queries on the presenter graph, a corn-store's padlock, on the probing (graph-1224, OR-9743).
// +1: what was only heard, never seen, on a tiny world of its own horizon (run2b-1225, OR-10046).
// +1: the telling's contract, its changes told, its presence and a row's promise, on the belongings (told-1225,
// OR-10066).
// +1: one of the company down never carried into a band that would fall on it, on the care and the inhabitants
// (run2c-1225, OR-10022).
// +1: an aim's reasons, each class of what stands said and led by, on the probing, services, belongings and inhabitants
// (round-1228, OR-10378).
describe('the specs by horizon', () => {
  const now = SpecHorizons.census();
  it('moves no spec off its horizon, and starts no new tiny world on the whole of the shared rules', () => {
    expect(now.horizon).toBeGreaterThanOrEqual(kept['spec-horizons.horizon'].value);
    expect(now.rules).toBeLessThanOrEqual(kept['spec-horizons.rules'].value);
  });
  it('keeps its counts as they move toward the cheapest', () => {
    expect(kept['spec-horizons.horizon'].value).toBeGreaterThanOrEqual(now.horizon);
    expect(kept['spec-horizons.rules'].value).toBeLessThanOrEqual(now.rules);
  });
});
