# Remote play cold tests

## Loop 1: two players, one DM, generated Merrow

Three agents were given no source access or implementation knowledge: two players described characters and a DM used
only the advertised service operations through an authenticated gateway. The engine could make only one protagonist,
so Nera Voss (human ranger, bellwright) was canonical; Mara Venn remained explicitly absent and contributed only
labelled player suggestions. The durable session `cold-authority-longman` reached revision 6.

The play began with a boy, hare, snare and approaching keeper. Nera proposed dismantling the snare, releasing the hare,
taking its wire, sending the boy away and explaining herself to the keeper. `available_actions` and DM `inspect`
proved that the vignette's props had no grounded identities or composable acts. The DM refused to silently reinterpret
that intent as the offered distraction. Nera instead attempted `origin__poacher_cover`; it failed, the boy escaped, the
keeper remembered her, and the receipt recorded the actual facts and roll. She followed the work lead, entered
Broadcarr, spoke with Hild the tinker, and reached the Stone Skull. The generated world independently connected her
bellwright background to Hild, a stolen bell at Rainwatch and a mill lock, although the specific question about marks
left on the bell frame was not expressible.

### Findings that caused immediate repairs

- A 30-second HTTP timeout returned 504 while both cold world assembly and a command continued and later committed.
  The default and container/Fly settings are now 120 seconds, above measured cold assembly, pending a genuinely
  cancellable engine operation. Request ids still made retry verification exact.
- `start_session` conflated an authored campaign with generated-world `chain`. It now accepts an exact catalog
  `campaign` or a generated `world` seed, never both, and validates the three debt-chain values before assembly.
- A session-only `follow` receipt copied the preceding world event's roll and prose. Receipt attribution now compares
  the engine receipt before and after execution; focus/follow commands cannot claim a stale event, while a menu choice
  whose stable id differs from its resolved transition still receives its real event.
- Canonical speech in `CampaignEvent.response` had an authoritative speaker but an empty service `dialogue` array.
  The service now uses that typed speaker/response when no voiced speech record exists.
- A category request returned the entire creation catalog. `catalog(category)` now returns only the requested stable
  category.

### Design pressure

The existing `things` lens appeared as soon as Nera reached Broadcarr: plants, receipt, dog, bench, puppies, lockup
door and hill all had stable command-bearing rows. The missing abstraction is therefore not a new lens. It is a way to
ground salient scene nouns consistently and to focus or contemplate one without immediately performing the one act an
author anticipated. That focus supplies the bounded subject for ordinary affordance discovery and later Mercy-backed
wish, miracle or adjudication.

The cold DM was repeatedly tempted to invent causal credit, player-authored dialogue, a mill undertaking, bell damage
marks and a second party member. Explicit receipts, exact actions and DM inspection made each temptation visible. The
remaining hard gaps are canonical multi-protagonist creation, inspectable prose props, higher-bandwidth dialogue
intention, and a bounded transition proposal for the physically possible but unoffered snare action.

This is a local proof, not the required ChatGPT or Fly acceptance. The session record is held in the local container's
checkpoint volume; its canonical transcript is retrievable with `history` and `teleplay`.

## Loop 2: authored company, restart and dialogue receipts

A new cold player proposed Mara Venn, a ranger and beekeeper, while the DM selected the exact authored Long Man
campaign. The service first rejected an inapplicable generated-world `standing`, then the engine honestly rejected a
single-character substitution because this campaign requires three companions. This led to a smaller and useful
inversion-of-control contract: omit `character` to preserve the campaign's authored Elen, Bran and Dori company. The
returned manifest identifies that decision as `campaignParty`; it does not pretend Mara entered canon.

The company entered Merrow, spoke with the people at the well and asked about the Long Man. The first greeting proved
the speaker/response dialogue fallback. The next choice exposed a second attribution bug: the offered stable choice id
was not the transition's internal id, so the engine committed the dialogue but the service receipt was blank. Receipt
correlation now uses the appearance of a new engine receipt instead of identifier spelling. A regression inquiry about
the steward then returned the committed action, fact change, narration and attributed dialogue in one receipt.

After a restart, `focus:on` separately presented “The Mower walks.” Its receipt correctly contained neither an engine
act nor copied narration. The restart also exposed that Runner's presentation turn counter reset while the durable
service revision did not. Service-created Runners now begin at the durable receipt count; the revision remains the
authoritative concurrency token.

The loop independently reproduced the environmental grounding gap. The unnatural ridge was salient canonical prose,
but it had no stable entity or focus/search/contemplate affordance. The player enjoyed the terse folklore and trusted
the explicit refusals, but could not investigate the most obvious physical clue. This reinforces the next design slice:
generalize the existing things/focus machinery to authored scene nouns before adding broad Mercy execution.

Both loops were local authenticated HTTP tests mediated by cold agents. They are evidence for the service boundary and
design findings, not a claim of Fly deployment, ChatGPT client integration, scenario governance or adjudication.

## Loop 3. Reed Lanterns in Merrow

A fresh DM and a fresh player worked from MCP tool discovery through separate Streamable HTTP clients, with no
source or walkthrough. The host could commit. The invited advisor could suggest and verify player history for just
`merrow-watch`. The [original 14-turn record](merrow-watch.json) contains the build and module fingerprints, party,
opening, commanded and resolved actions, checks, typed consequences, event sources, narration and dialogue as recorded
before repairs. It deliberately preserves the flaws below. The excerpt is for reading. Recovery needs the private
checkpoint and its matching release.

Fen Rill, a human navigator and ranger, replaced the original lead and retained Bran and Dori. They examined a ridge,
questioned the villagers, investigated the cut turf, followed a buried drain, lit a torch and reached a sluice without
the steward's key. The player hesitated, then explicitly chose to open it. The culvert filled with fast brown water.
The DM resisted claiming the field was saved. The cold player rated this run 7/10 and wanted to return to the field.
That is one model's judgment. Human enjoyment remains unmeasured.

The pair linked nine suggestions to commands and agreed five other actions directly. A mismatch was rejected and
corrected. The player compared the DM account against all 14 receipts and the DM compared all 14 teleplay scenes
against history. There were no checks. The evidence concerns the recorded actions and their retelling and cannot
establish how faithfully an arbitrary future DM will describe a die roll. Mixed startup and CLI overhead rendered
each separate invocation noticeably slower than a persistent client. Use a connected SDK client for an evening.

| What surprised the players | Change and proof |
|---|---|
| Looking taught a fact with no typed consequence | Settle perceptions before deriving consequences and the command resolution. The ridge test requires `learned`. |
| The same menu row asked about water and later spent four crowns. Another looked, opened, then shut. | Offer grounded commands throughout service actions and observations. Reject a former question ID and the ambiguous row before any purchase. |
| A ten-foot pole could only be mentioned as a flourish | The installed probing rules now allow sounding the spring-heads. A company without a ranger can open the drain by carrying the pole. This is a new authored affordance. No prior outcome was changed. |
| A ranger named the Mower's blade without having seen it. The drain shrank to pail width. | The line reports observable cut grass and masonry. The passage fits a person on both sides. |
| Listening to the flooded culvert yielded silence | Listening now addresses the actual grate and reports the water state. Opening the shutter also records a typed direct state change. |
| No one knew whether a local fix would save the whole dale | The ordinary rules test compares doing nothing with paying a crew. The workers move and return after twelve watches. The low field stays dry past watch 240 only in the intervention branch. The wall still fails on the third night without further action. |

The second loop's creation restriction is superseded by explicit lead replacement and full authored party selection.
Speech now comes from the played lines. A greeting or a withheld continuation must not be exported as spoken dialogue.

## How far the requested exercises got

Ordinary play reached a generated settlement and an authored expedition, conversation and resumption in distinct
trials. A continuous cold town–fight–return arc remains unproved. The steward, keeper, miller, buried route,
scheduled flood and competing resolutions supplied real scenario pressure. The team could enlist villagers under
their authored terms. They could not direct an arbitrary NPC or install a new hidden fact. The unexpected pole
proposal first failed honestly, then became an authored interaction exercised by an engine test. There is no live
adjudication for a simultaneous distraction and independent investigation. The transition experiment in kyr-lang
exercises social admission and both outcomes with a test host. It has no campaign dice authority.

For the next human test, record the players' original intention before each DM decision. Read the same turn twice,
first as player history, then alongside the DM's labelled gloss. Count unsupported claims about causality, dialogue,
resource costs and rolls separately. Ask each participant which pending decision they would return to resolve.
## Engineering follow-up to the cold sessions

These are deterministic SDK trials, separate from the blind agents' scores. The campaign is The Long Man.
With seed rain and lean pressure Deem chose food and a ten o'clock cutoff. The party walked to the green,
heard the terms, and proposed standing surety. The preview left the ordinary menu untouched. The party's first
member rolled 12 with zero modifier against 13. The carter laughed, the workers scorned the party, and the
campaign resumed at revision 3 at 8:33 a.m. Retrying returned that roll. The company could still give one
ration. In the second room wages and noon were specified. A crown sent the crew to the springs. The MCP
spec checks both rooms, ordinary actions, refusal to accept a supplied die and the worker's actual location.
The [walkthrough](play-service.md) repeats these decisions with the CLI and the same server.

The interaction that mattered was getting back to a live choice after failure. A failed new approach can close
one door while the bargaining deadline keeps running. A DM needs to see which commitments survived, who can
still act and when the choice disappears. Those questions are a better next test than how much text an agent
can generate about the scene.
