# The ply as it stands (18 December, r4 §8's starting map)

r4 §8 asks whether execution can be one coherent protocol, with logical phases rules attach to, instead of
partially overlapping lifecycles. Read from the code (src/campaign/campaign.ts `execute`/`executeAsync`/`complete`,
src/campaign/watch-loop.ts, src/session/play-session.ts `performing`), there is already **one** lifecycle; its phases
are a fixed order of calls across two classes, unnamed, and the command's result is made before the lifecycle ends.

| Phase (r4 §8's words) | Where it is now | What runs |
|---|---|---|
| context, authority | PlaySession.resolving; Campaign.action | the command resolved against the presented rows (maturity-status: 97.7% abbreviations), the offered check |
| commitment | PlaySession.performing | `campaign.command` set; a checkpoint taken; no frame or save while open |
| challenges | Campaign.execute | a fight played to its end through the client's callback, if the act resolves by combat |
| costs, effects | Campaign.complete | settle; guards read once (Guards.settled); checks; the act applied, or deferred (an interruptible activity, a journey's leg) |
| authoritative changes | Campaign.complete | journey departed; projection refreshed; Aftermath recorded; module resolutions (own) |
| time, scheduling | WatchLoop.pass | the watches spent: NPCs, rules, arrivals, interruption; the deferred act applied or cut |
| consequences | Campaign.complete | shelter, survival, resolutions (others'), the outcome; **the event built here** (changes diffed, consequences typed) |
| observable consequences | Perceptions.settle, after the event is built | what was perceived; rules answering what was learned; **the event amended** (changes appended; since OR-8577, a milestone's experience) |
| reactions | Engagement.assault / Engagement.after, after it | a band that came at the company met in turn (OR-8700); **the event amended again** |
| telling | PlaySession.performing, after the campaign returns | the country beyond expanded; RuleWords.tell and Telling; the aims settled (Pursuit.after); **the event amended a third time** (voiced, unsaid) |
| receipt | PlaySession.performing | the digest, the step kept, the receipt; the command closed |

## What it says

- **The protocol exists; it is not yet a protocol.** The order is right and stable, but it is code order: a rule
  cannot say which phase it belongs to, and every act passes every phase whether it needs it or not (a word said
  passes the watch loop's rules; an act of no time still asks the time).
- **The result is made too early.** The event is built in the consequences phase and amended by three later phases,
  each with its own hand (`event.changes.push`, `amend`, `event.voiced =`). OR-8671's complete result is the same
  finding from the other side: one result assembled when the lifecycle ends, the phases each contributing their part,
  in place of a result mutated after it is made.
- **Phases already declared by data** would let an act pass only the phases it needs: an act's resolve kind
  (combat, check, none), its time (none, minutes, watches, a journey), and whether it is interruptible already say it.

## The smallest proving step

Name the phases once (a typed list the lifecycle walks), give the event a builder each phase writes its part into,
and assemble the result once at the receipt: the order unchanged, every kept trace and digest byte for byte, the three
amendments gone. Then a rule may name its phase, and a phase an act does not need is skipped by data, which is where
"a rule package should not require continual evaluation merely because it is installed" begins. This is OR-8671's
first slice and OR-8696's coordinator's inside, not a new workstream.

## The builder's shape, read from the amendments (19 December)

Each late phase writes into a result already made, in its own way:
- **Perceptions.settle** pushes the changes the rules answered with onto `event.changes` and sets `perceptions`; since
  OR-8577 the session also pushes a milestone's experience onto `event.combat`.
- **Engagement.after** (since OR-8700, once for each assault met) does not amend: it makes a new event by merging two
  complete ones (the act's and the assault's), splicing their combat and their perceptions and choosing which of the
  first's perceptions are told between the fights; the log's last entry is replaced (`amend`).
- **PlaySession.performing** sets `voiced` and `unsaid` after the telling, and the campaign is told them (`told`).

So the result is already, in substance, **composed of sub-results**: an act's own, each fight's (the act's, each
assault's), what was perceived after, and the telling. The builder is that composition made the type: `CommandResult
{ act, fights: FightResult[], perceived, consequences, telling, receipt }`, each phase returning its part, the event
assembled once at the receipt (and the log written once), the merge in Engagement.after becoming a fight appended to
`fights` with its onset. The kept traces' digests and the event's serialized form are the oracle: byte for byte, then
the three writers deleted.
