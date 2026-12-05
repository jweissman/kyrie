# A causal world composing one next question: an architecture to aim at

**28 November.** The external reviewer's "dream architecture", shared by the owner beside the seventh review
(doc/architecture/mission-22/beta/review-2026-11-28-questions.md). It is kept whole: a direction to think with, not a
commission. The lead's note at the end says where it meets work in hand.

---

My dream architecture would treat the game as a causal world that continuously composes one compelling next question.

Not a content database with a rules engine attached. Not a branching story graph. Not a simulation that dumps all legal
actions into a menu.

The central loop would be:

```text
authored meanings
      ↓
persistent world truth
      ↓
what this character can perceive and understand
      ↓
what matters now, with causal witnesses
      ↓
one composed question
      ↓
one consequential command
      ↓
atomic world transition + durable telling
      ↺
```

The architectural north star would be:

> The player always understands enough to want to act, but never so much that the world feels exhausted.

## 1. A small causal kernel

At the bottom, I would want a compact relational transition engine:

```ts
World + Command + Context
  → Transition {
      world,
      changes,
      events,
      draws,
      trace
    }
```

Its properties: immutable worlds or revisions; atomic commands; keyed deterministic randomness; explicit reads and
writes; incremental rule settlement; no presentation concepts; no setting globals; no hidden mutation in callbacks; cold
execution as the oracle for warm execution.

Every transition would explain: what changed; what caused it; which authored process advanced; which resources were
spent; what became true or false; which possibilities opened or closed.

This is the boring, trustworthy heart. It should be extremely fast and almost impossible to surprise accidentally.

## 2. Authored processes, not quest flags

Above the kernel, authors would write meaningful processes:

```kyr
Promise RecoverTheBell {
  made-by: Abbess
  entrusted-to: Company
  desired: bell returned to shrine
  complications:
    - smugglers want its silver
    - bell remembers the drowned
  aftermath:
    - shrine calls across the marsh
    - drowned path becomes visible
}
```

The engine would preserve that as a first-class semantic object rather than lowering it into anonymous facts and losing
its identity.

The essential constructs might be only:

- `Situation`: bounded circumstances capable of changing;
- `Occasion`: a focused encounter asking for participation;
- `Promise`: an intention between people with stakes and aftermath;
- `Route`: a materially traversed connection;
- `Practice`: something a character can learn to perceive or do;
- `Wonder`: a persistent contradiction or mystery worth returning to.

Each would compile to ordinary rules and facts, but survive as a causal spine linking:

```text
source → participants → present phase → transitions → consequences → history
```

This gives the simulation literary memory.

## 3. Truth and knowledge as separate worlds

The world knows what is true. A character knows only what they have grounds to know.

I would make projection an explicit function:

```ts
project(
  truth: World,
  character: CharacterPerspective,
  memory: DurableMemory
): KnownWorld
```

`KnownWorld` would distinguish: perceived now; remembered; explicitly learned; inferred; suspected; misunderstood;
mechanically possible but narratively unknown.

Everything player-facing would consume `KnownWorld`, never `World`.

That enables one of the richest sources of RPG depth: the same place becoming different because the character has
changed.

A novice sees:

> A blackened arch under the mill.

A mason sees:

> The arch carries weight it was not built to carry.

A priest recognizes:

> The soot follows the old funerary sign.

Someone who has heard the drowned bell notices:

> The mortar trembles between its strokes.

No new room was generated. Character development altered the meaningful world.

## 4. Affordances with witnesses

The engine would derive possible actions from truth, capability, knowledge, and current focus:

```ts
Affordance {
  identity
  command
  wording
  subject
  cost
  expectedKindsOfChange
  witnesses
}
```

A witness is why the action deserves its visible claim:

- "to learn" because its prospective outcome teaches a knowable fact;
- gold because it advances a held promise;
- danger because a perceivable threat can act;
- payoff because it transfers something owed;
- discovery because it opens a previously unknown route.

No author writes UI facets. No client infers them. No subsystem scans independently.

The action is the unit of truth.

## 5. An attention composer

This is where the engine becomes astonishing rather than merely correct.

The simulation may contain hundreds of facts and dozens of legal actions. The player should receive a composed moment.

I would introduce witnessed attention claims:

```ts
AttentionClaim {
  subject
  reason
  witness
  strength
  expiresWhen
}
```

Reasons might include: immediate danger; answer to the last act; visible consequence; promise demanding attention;
newly available capability; unresolved contradiction; changed familiar thing; quiet opportunity.

Then a small deterministic composer would form the current question:

```ts
Question {
  situation
  invitation
  promoted: Action[]       // generally no more than four
  available: Action[]
  instrument?
  renderHints
}
```

This would not be an engagement-scoring AI. It would be a grammatical composer with strong rules:

1. Pay off the player's last act.
2. Show the most important resulting change.
3. Preserve an immediate threat or focused occasion.
4. Continue a chosen intention.
5. Offer a contrasting possibility.
6. Leave the rest quiet but available.

The player experiences cause and invitation, not inventory.

## 6. A question is the entire player protocol

Every interface would render the same engine-owned question:

```ts
PlayerFrame {
  revision
  scene
  question
  menuTree
  narration
  instruments
  historyDelta
  receipt?
}
```

Title, creation, conversation, fight, exploration, rest, store, astronomy, and ending would all use this contract.

Different activities would not be modes implemented by clients. They would be different questions:

```text
PlaceQuestion
TalkQuestion
FightQuestion
CreationQuestion
MapQuestion
PracticeQuestion
EndingQuestion
```

Each question owns: its available rows; focus; progression; completion and exit; render hints; what constitutes
meaningful attention.

The page would have almost no game logic. It would be a beautiful interpreter of frames.

## 7. Durable telling, separate from current truth

A game's history should preserve what was actually experienced:

```ts
HistoryEntry {
  command
  receipt
  narrationSeen
  knowledgeGained
  semanticProcessesAdvanced
  revisionBefore
  revisionAfter
}
```

This matters because current truth can change: someone was believed dead and returns; a name was unknown and later
learned; a place looked safe before its danger was understood; an inference was false.

History must not rewrite itself using present knowledge.

The journal would therefore not be a database dump. It would be the durable residue of attention: what the player was
shown; promises made; discoveries; consequential changes; unresolved witnessed mysteries.

## 8. Persistent places as evolving systems

The architecture should favor depth over geographic breadth.

A place would not be a static room graph. It would have several interacting state dimensions:

```text
physical state
inhabitants and factions
resources and depletion
knowledge and secrets
danger and control
time and recovery
authored processes
character-specific affordances
```

Returning should alter the action topology:

```text
first visit:
  enter → survive → glimpse locked depth

second:
  prepare with learned need → bypass old obstacle → meet inhabitant

third:
  choose alliance → alter control → expose deeper route

fourth:
  exploit new practice → reinterpret earlier clue → accept cost

fifth:
  confront accumulated consequence → transform place and town
```

The engine should test this structurally: each expedition changes at least one meaningful preparation decision, route,
relationship, capability, danger, or interpretation for the next.

That is pull: not "more content awaits," but "what I did has made the next return newly meaningful."

## 9. Material preparation

Preparation is one of the best engines of anticipation.

The architecture should support explicit prospective causality: light changes what can be perceived; food changes
viable duration; tools change possible approaches; companions change social and physical affordances; knowledge changes
what preparation makes sense; promises change what outcomes matter; injuries and expenditure make withdrawal
meaningful.

Before an expedition, the player should form a theory:

> I know why the lower stair defeated me. This time I am bringing rope, Lysa, and the prayer I learned from the shrine.

Then the game either rewards, complicates, or overturns that theory fairly.

That produces pull before the player even leaves town.

## 10. Character development as new verbs and perception

Most RPG advancement raises numbers. My ideal engine would emphasize: new verbs; new interpretations; new
relationships; new tolerable costs; new forms of preparation; new ways to transform recurring situations.

A calling grants named capabilities. A practice changes perception. A book teaches a conceptual instrument. A
relationship changes what can be asked or entrusted.

Leveling should make the existing world richer, not merely unlock geographically later content.

This is also economical: authored places yield more play because different characters expose different affordance
layers.

## 11. Generation at the level of causes

Procedural generation should not primarily generate prose or rooms. It should generate structured causes:

```text
need
holder
obstacle
resource
contradiction
pressure
possible transformation
aftermath
```

Deem templates would produce silver semantic objects with provenance:

```ts
GeneratedSituation {
  template
  seed
  bindings
  variationChoices
  semanticProcess
  sourceProvenance
}
```

Human authors could: sample; compare; inspect why a result exists; reject; lock a choice; revise a table; replay the
same case.

Generation should create material for judgment, not evade judgment.

## 12. Explanation as a native capability

In development, every visible or absent thing should be explainable:

```text
Why is this row here?
Why is it blue?
Why is this person promoted?
Why did the journey stop?
Why did this promise advance?
Why is this route unknown?
Why did this rule run?
Why was this cached result reused?
```

The answer should lead through semantic identities back to authored sources.

A "Fortune Glass" or oracle could expose:

```text
Ask Maelin about the flooded stair
  offered because:
    Maelin is present
    you heard Maelin survived the lower vault
    the held promise needs a route below
  marked blue because:
    success may establish knows(company, lower_floodgate)
  promoted because:
    it answers the consequence of your last expedition
```

That is transformative for both debugging and authoring.

## 13. Architecture with hard absences

A mature modular engine should make absence cheap: no map means no map calculation; no fantasy rules means no fantasy
catalogs; no journal means no journal projection; no combat means no combat domain; no long-distance world means no
regional planner; no calling means creation does not pretend one exists.

Optional capabilities should disappear from computation, protocol, and dependency horizons—not merely from CSS.

## The resulting package shape

I would aim for something like:

```text
kyr-lang
  parsing, typing, semantic declarations, compiled modules

kyr-interpreter
  pure transitions, settling, change sets, causal traces

kyrie-runtime
  campaigns, installation, persistence, keyed draws, time

kyrie-projection
  truth → knowledge → affordances → attention claims

kyrie-player
  questions, menu tree, frames, receipts, history

rules domains
  fantasy rules, civic rules, scientific rules

settings
  Westernesse, Tethys, others

renderers
  web, terminal, automated players

author tools
  Deem workbench, oracle, replay, semantic trace inspection
```

The important boundaries are functional, not the folder names:

```text
Language declares meaning.
Interpreter changes truth.
Projection limits and interprets truth.
Player composes the next question.
Renderer presents it.
History preserves what happened.
```

## Guidelines

1. **The world notices.** A small act changes later behavior, language, opportunity, or preparation.
2. **The world exceeds present understanding.** Things are visible before they are understood, and later knowledge
   recontextualizes them.
3. **Attention is rewarded.** If the player notices a name, behavior, object, contradiction, or promise, following it
   leads somewhere material.
4. **Return is transformation.** Familiar places reveal consequences and new affordances rather than resetting or
   merely restocking.
5. **Capability changes meaning.** Growth lets the player perceive and attempt qualitatively different things in an
   already-known world.

The pull would come from a repeating emotional structure:

```text
I notice something.
I form a theory.
I prepare around it.
I act and pay a cost.
The world answers.
That answer reveals a more interesting question.
```

That is the architecture I would want everything to serve. The renderer can be quiet because causality supplies the
drama. The world can be small because knowledge, consequence, and return continually deepen it.

---

## The lead's note: where it meets work in hand

- **§1, the causal kernel:** the change set and dependency vocabulary of the sixth review's step 4 (OR-1436, OR-1700),
  with the full evaluator as oracle.
- **§2, authored processes:** Occasion, Promise and Route exist, and MT-30's semantic records keep them as objects.
  Situations with parameters (OR-1335) are the next construct. `Practice` and `Wonder` are new.
- **§3, truth and knowledge:** the knowledge door (624 reads outside it, from 738). Belief apart from truth is OR-1336.
  The mason, the priest and the novice seeing different things is the owner's "knowledge belongs to characters, truth
  to the world".
- **§4 and §5, affordances and attention:** the Atlas epistemology census (atlas-1128) and the attention contract
  (OR-2051).
- **§6, the question as the protocol:** the frame tree (TB-09) and question state in PlayerRevision, the sixth review's
  steps 1 and 2.
- **§8 to §10, return as transformation:** the fifth-expedition transition model (OR-2053), and the owner's book and
  charms notes (perception that grows with education).
- **§11, generation at the level of causes:** the procgen direction's situation grammar
  (direction-2026-11-27-procgen.md).
- **§13 and the package shape:** subtraction (OR-2056), and the sixth review's order, packages last.
