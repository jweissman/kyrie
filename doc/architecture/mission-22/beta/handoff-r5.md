# Beta r5 lead handoff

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

Running `bun scripts/planning-views.ts` on the tree at `7a8b7e109` again counted 11 live supported P0/P1 rows among 326 declared. Three conditions met, four structurally proved at the last exit reading. The nightly and branch experiments measure different revisions. [Nightly](https://github.com/jweissman/kyrie/actions/runs/50756729877) · [Rendered cold-play notes](cold/results)

**Language and restore.** OR-10294 closed on the rebuild of all seven semantic record kinds from declaration inputs and installation bindings. OR-10218 is still open. The oubliette has source lines for 46 acts and eight incidents, including repeat questions. Its remaining end-to-end obligations are in [the authored-patterns feature](../../../features/V-language/authored-patterns.feature). OR-9547's census still counts 30 reads of meaning from words, one in speech. [Census](engine-word-reads.md)

## Where to resume

First check the landing records below against current main. Then revisit the last six cold rounds with the careful reader and impatient presser on the same build. Record failures per hundred presses, depth reached, and clarity and desire to continue where the basic elements hold. Use the flight recorder for the iPad hang. Keep the supported slice and its ratchets intact.

For the shared world and authoring work, continue with the first chain in [the story-shapes findings](story-shapes-findings.md). Its Tiny prototype does not settle whether a hut on a real shore is reachable, painted and drawn on the map. Test that before expanding placement. The larger adventure library, threads and beats belong behind that proof. The prepared-world browser start remains r5's principal performance lever.

## Landing record and retained experiments

This checkpoint starts at green main `7a8b7e109`. The landing script rebases commits, so match their subjects or patch content when reconciling. On the lead machine the queue file is `/tmp/r5-tally-reading-queue`, its log is `/tmp/r5-tally-queue-run`, and gate logs are under `/var/tmp/kyrie/2026-12-21-r5-landing/logs`. On another machine the remote branches and CI links are the evidence.

| Work in the landing queue | Branch evidence |
|---|---|
| Saved-fight first blow and its timing record | `r5-first-blow` at `b9c77900a`, [full suite](https://github.com/jweissman/kyrie/actions/runs/50888497521). Timing record `289d3fb66` cites the browser run. |
| Past dialogue uses the words on the chosen row | `r5-spoken-row` at `d059a7d49`, [full suite](https://github.com/jweissman/kyrie/actions/runs/50888809600). |
| Scene choices alone count as ignoring a lead | `r5-offers` at `418145159`, [full suite](https://github.com/jweissman/kyrie/actions/runs/50890062436). The AGENTS clarification is `dd2cbcc74`. |
| Lamp Below properties for the Principal and the seal | `r5-lamp-properties` at `c35b7158d`, [full suite](https://github.com/jweissman/kyrie/actions/runs/50890219892). |
| Clear night sky, unambiguous warning before Wenna leaves, recoverable wax scrape | `r5-midnight-sky` at `8667a15c4`, [full suite](https://github.com/jweissman/kyrie/actions/runs/50891113177). `r5-ford-warning` at `be1219062`, [full suite](https://github.com/jweissman/kyrie/actions/runs/50892932309). |
| Oil in a prepared lamp distinguished from spare oil | `r5-lamp-light` at `83560fc4d`, [full suite](https://github.com/jweissman/kyrie/actions/runs/50894972226). Six hours stayed in the lamp outdoors. An hour in the adit burned one. [Character sheets](https://github.com/jweissman/kyrie/actions/runs/50895317450) |
| Register closure for Clovis | `r5-shrine-close` at `a0131161a`. Runtime on main at `7a8b7e109`. |

**Stable identity.** The wider `r5-town-identity` experiment is parked at `554e8a976`. Its original full run exposed a mage who no longer encountered Light in the first-hour walk and a 160-step gold follower cycling between the drowned stair foot and the haulage seal on owner10. It also exposed stale name expectations and a genuine split household on thorn. Keep the gameplay assertions. The narrower `r5-town-families` at `6477cfabd` supplies the same household key to the returning protagonist, the drover and the fever family, and keys the inn animals to their settlement. The country/creation change remains separate. [Original full run](https://github.com/jweissman/kyrie/actions/runs/50895510266) · [Run that caught the hard-coded returning surname](https://github.com/jweissman/kyrie/actions/runs/50901394907) · [Corrected family branch](https://github.com/jweissman/kyrie/actions/runs/50904414287)

**Fight calibration.** The local small suite timed out in forecast-yard under concurrent gates. The trial on `r5-yard-trials` at `38cdac458` uses the read-only battle view when checking for the next blow. Across 24 fights on the two kept yard encounters it gave the identical 653 commands and outcomes while removing 677 fighter snapshots. The loaded-machine timing did not establish a green local gate. Do not expand timeouts or reduce the sample to land it.

**Do not land the combined ford batch.** Its full suite reached the first fight at decision 10 and the first companion at 8, but the gold follower on seed 7 never reached open country within the regression walk. The kept upper bound is 17 decisions. Diagnose that walk before proposing this repair again. The bounty change alone is `r5-bounty-receipt` at `9752d177f`, with its [own full suite](https://github.com/jweissman/kyrie/actions/runs/50904336293). `r5-ford-and-bounty` at `1a81dc8a8` contains two independent changes. OR-10090 gives the ford distinct outward and return rules. With the old script, KnownWays returned cellar → yard → road while Morrow held the gate. The regression now proves that route closed, lawful entry from town possible, entry under a ban refused, and both directions restored after the mill is free. OR-10303 gives the keeper a record of the standing bounty actually paid. On four coin owed, the test sees four in both the purse and the line for a member, or eight in both for a warden. The sum is preserved in the command history. Both branches passed check:fast. Their local full-small runs hit the same forecast-yard wall-clock timeout under concurrent load. [Full CI](https://github.com/jweissman/kyrie/actions/runs/50902300775) · [Oubliette sheets](https://github.com/jweissman/kyrie/actions/runs/50902306421)

**Delivery baseline.** Main's last scheduled nightly was red before these branches. Check WebKit's first hour, the two browser shards and quantity's second-return purchasing measure. Do not mark those repaired based on a green branch suite. The iPad reproduction and an independent rendered verdict remain outstanding.


**Other checkout residue.** `r5-prelude` at `7bfe0b808` preserves an earlier prepared-title parse deferral experiment. Its focused engine-prebuilt cases passed but lint failed, and no browser improvement was measured. Compare against today's worker before reusing it. The old `r5-wick` checkout's shorter match line already appears on main. The two files in `r5-lamp-photos` were the failing-before controls for the identity tests. Neither checkout needs a landing.

The final batch's [opening sheets](https://github.com/jweissman/kyrie/actions/runs/50902306421) reached all 26 frames at 1280 and 390 with zero contrast failures. The walk stops in the cellar. The directional ford and the standing-bounty receipt are covered by the engine regressions.
