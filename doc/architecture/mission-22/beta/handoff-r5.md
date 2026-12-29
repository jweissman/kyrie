# Beta r5 lead handoff

*Kept as history. [handoff-r6.md](handoff-r6.md) takes its place (29 December).*

**Beta stays open.** Start with [STATUS](../../../STATUS.md), [the seven exit conditions](BRIEF.md#11-exit-conditions) and [the owner's critical path](critical-paths-2026-12-28.md). The reference question is whether a player wants another expedition.

## What changed for a player

- At Clovis's shrine the ranger used to repeat the same answered question on decisions 87–129. The corrected replay agreed for 86 choices, then the ranger left, collected a bounty, obtained the Delver lamp and reached the smithy fight on decision 123. Leave leads when a trader has nothing fresh to say or useful to trade. Old questions and the shop stay reachable. This landed at `7a8b7e109`. [Replay](https://github.com/jweissman/kyrie/actions/runs/50886574077) · [Green main](https://github.com/jweissman/kyrie/actions/runs/50898438044)
- A followed aim's route keeps its place however often the company passes it over. In the regression it leads both the engine and the runner through 27 ignored choices. An ordinary first exit with no followed aim may yield after seven actual scene choices at one place. Another lead has to remain and the exit stays accessible. Questions inside a conversation do not count toward that seven. Immediate danger and light in the dark keep their normal priority. [Proof](../../../../test/small/led-unchosen.test.ts) · [Scene-choice correction](https://github.com/jweissman/kyrie/actions/runs/50890062436)
- Resuming a saved fight could compete with new-game preparation. Cancelling that work put all 38 measured presses under 300 ms at 1280 and 390 pixels, with a maximum of 276 ms. OR-9214 also covers the original longer life and remains open. [Browser reading](https://github.com/jweissman/kyrie/actions/runs/50888423288)
- A matched comparison of the carter's offer and the next choices held the final screen constant as passage checks got cheaper. At zero installed adventure heads the comparison fell from 220 to 180 ms and at 59 from 393 to 298 ms. This is a particular decision. The ordinary turn and fresh-start budgets still need their own readings. [Kept instrument readings](../../../../scripts/performance/readings.json)
- The listening pass repaired an audible contradiction. Finnan now recognizes beetles already cleared, says the company is owed twelve coin, and pays the posted job. The standing bounty for bands is a separate payment. [Listening pass](listening-r5.md)

## The seven conditions

| §11 | Last evidence | What the next lead must still establish |
|---|---|---|
| 1. Defects | The last nightly counted 1 P0 and 10 P1 in the supported slice at `6feae5c96`, down from 15 combined at r5's start. | Re-read the unchanged slice after landing. OR-9660 needs the iPad flight record and a replay on the affected device. |
| 2. Trust and integrity | Structural proof holds. The nightly found zero first-act Atlas breaches and zero client parity differences. | Revisit the opening and the return with an independent rendered player after the fixes land. |
| 3. Responsiveness | The prepared browser start took 2.00–2.17 s against 1.5 s. Ordinary Chromium act p95 ranged from 288 to 379 ms against 300 ms. | Measure a fresh and a returning player on one quiet revision. Keep startup, turn, leg and saved-fight timings separate. |
| 4. Played quality | The reference loop has a headless proof. The shrine replay now gets beyond talk to equipment and danger. | Prove a rewarding second return, conversation with a consequence, and worthwhile site-specific resistance. OR-8129 and OR-8125 remain open. |
| 5. Authorial leverage | Structural proof holds for the authored oubliette and the sampled Deem work. | Complete the first real lake–hut–fisherman chain through world assembly and measure what it costs to author and install. |
| 6. Portable platform | Structural proof holds for Tethys through the public lifecycle. | Keep its lifecycle and layer checks green as the shared engine changes. |
| 7. Independent acceptance | The collection and lower-rung regression process exists. Reference-loop v2's headless median is 39/100 over 27 scored runs. | Obtain independent rendered runs on the consolidated revision. No new human fun reading was taken. |

Running `bun scripts/planning-views.ts` on main at `6b07a36e0` again counted 11 live supported P0/P1 rows among 326 declared. Three conditions met, four structurally proved at the last exit reading. The nightly and branch experiments measure different revisions. [Nightly](https://github.com/jweissman/kyrie/actions/runs/50756729877) · [Rendered cold-play notes](cold/results)

**Language and restore.** OR-10294 closed on the rebuild of all seven semantic record kinds from declaration inputs and installation bindings. OR-10218 is still open. The oubliette has source lines for 46 acts and eight incidents, including repeat questions. Its remaining end-to-end obligations are in [the authored-patterns feature](../../../features/V-language/authored-patterns.feature). OR-9547's census still counts 30 reads of meaning from words, one in speech. [Census](engine-word-reads.md)

## Where to resume

First check the landing records below against current main. Then revisit the last six cold rounds with the careful reader and impatient presser on the same build. Record failures per hundred presses, depth reached, and clarity and desire to continue where the basic elements hold. Use the flight recorder for the iPad hang. Keep the supported slice and its ratchets intact.

For the shared world and authoring work, continue with the first chain in [the story-shapes findings](story-shapes-findings.md). Its Tiny prototype does not settle whether a hut on a real shore is reachable, painted and drawn on the map. Test that before expanding placement. The larger adventure library, threads and beats belong behind that proof. The prepared-world browser start remains r5's principal performance lever.

## What reached main

Main at `6b07a36e0` contains the shrine and saved-dialogue fixes, the saved-fight startup fix, the gold changes, and the following smaller repairs. The gate passed check:fast and the full small suite. [Batch CI](https://github.com/jweissman/kyrie/actions/runs/50909635810)

| Commit | What it proves or changes |
|---|---|
| `ad1f53727` | Saved dialogue uses the words on the chosen row. [Main CI](https://github.com/jweissman/kyrie/actions/runs/50904549632) |
| `e9e3d06d9` | A filled lamp stays ready outdoors and shows how much oil is in it. One hour in the adit burns one hour of oil. [Full suite](https://github.com/jweissman/kyrie/actions/runs/50894972226) |
| `da6a8db76`, `9f4efd9fe`, `34196760e` | Wenna warns before the party slips away, wax can be reheated in the chandler's shop, and a clear midnight sky is described as night. |
| `f5b71741f` | The Lamp Below checks an actual crossing after the Principal falls and the seal is cut. [Full suite](https://github.com/jweissman/kyrie/actions/runs/50890219892) |

**The final landing batch** pairs this handoff with two changes that passed independent full CI. The standing bounty (`9752d177f`) says exactly what enters the purse and keeps the receipt in history, four coin for an ordinary member and eight for a warden on four owed. Stable town identity (`6477cfabd`) keeps both families and the inn animals through a settlement rename. The protagonist who comes home belongs to the same family as the waiting brother. [Bounty CI](https://github.com/jweissman/kyrie/actions/runs/50904336293) · [Family CI](https://github.com/jweissman/kyrie/actions/runs/50904414287)

## Parked work

- **Ford, OR-10090.** Keep this row open. `r5-ford-ways` (`d43a172fb`) fixes a real false route from the cellar through Morrow's guarded yard. Its fragment proves the gate in both directions, including the ban and the mill freed. The broader walk on seed 7 found the fight at 10 and the companion at 8 but never reached open country within the walk. The kept bound is 17. Other gold and calling walks also failed. Start from that trace. The [opening sheets](https://github.com/jweissman/kyrie/actions/runs/50902306421) reached all 26 frames at 1280 and 390, through the cellar. [Combined run, stopped after failures](https://github.com/jweissman/kyrie/actions/runs/50902300775)
- **Country and creation identity.** `r5-town-identity` (`554e8a976`) also changes the country key for birth signs, perks and circumstances. Its first full run lost the mage's offered Light in the first-hour walk and cycled between the drowned stair foot and the haulage seal on owner10. Keep those gameplay assertions. Only the settlement change went into the final batch. [Original full run](https://github.com/jweissman/kyrie/actions/runs/50895510266)
- **Startup.** `r5-prelude` (`7bfe0b808`) is a prepared-title parse-deferral experiment. Its focused engine-prebuilt cases passed, lint failed, and it has no browser reading. Compare against the current worker before trying it.
- **Fight calibration.** `r5-yard-trials` (`38cdac458`) removes 677 fighter snapshots across 24 fights while preserving all 653 commands and outcomes. The loaded-machine forecast-yard run timed out. There is no verified latency gain. Keep the sample and timeout intact.
- The shorter match line from the old `r5-wick` checkout is on main. `r5-lamp-photos` held the two failing-before identity tests. Neither needs a landing.

The last nightly predates these landings. Re-read WebKit's first hour, both failing browser shards and quantity's second-return purchasing measure. For the local landing history, use `/tmp/r5-tally-reading-queue` and `/tmp/r5-tally-queue-run`; the remote branches and CI links above also work on a clean machine.
