# Tension, turns and hooks, as something the engine knows (the owner, 31 December, morning)

> There's an interesting idea about dramaturgy we should explore before much longer --

The piece that came with it is given word for word. What was taken from it is DR-677, and the table at the end says where each
part is held. What it ascribes to Emily Short and to Failbetter was not looked up.

### 1. Treat "Dramatic Tension" as a First-Class Quality, Not a Vibe
Emily Short explicitly names "Dramatic Tension" as a transferable quality type—one that's less evocative than "Number of Times You Fed the Chameleon" but far more reusable across storylines. For a builder, this is the key architectural move: **model tension as a numeric quality with thresholds, not as prose you hope reads as tense.**

- **Define the quality**: `Tension` rises when a scene's promise is deferred, a threat is introduced, or a relationship strains. It falls when a reveal lands or a pressure releases.
- **Gate content on it**: A high-`Tension` state should unlock different storylets than a low one. A scene that would be a calm character beat becomes a confrontation when `Tension > 7`.
- **Use it as an eligibility filter**: Storylets can require `Tension` ranges, so the system can surface a *set-piece* when tension peaks, rather than dumping one randomly.

This gives you the "prestige TV" feel mechanically: the system knows when it's time for a turn, and it can withhold or release accordingly.

### 2. The Set-Piece Contract: Deliver the Expected, Then Spin
Emily Short's guidance on set-pieces is the closest thing to a dramaturgical rule you can encode. A set-piece must:

1. **Deliver information the player was expecting to find out** (the promise of the arc).
2. **Bring in conflicts or connections anticipated** (the payoff).
3. **Provide a spin that sends them looking for something new** (the hook into the next act).

For a builder, this means **every set-piece storylet should have two output slots**: one that *pays off* a tracked quality (e.g., `Mystery_Resolved`), and one that *sets* a new hook quality (e.g., `New_Threat`). The system then guarantees the prestige-TV rhythm: closure followed immediately by a new question.

### 3. Every Scene Must End with a Hook
Short's most directly actionable rule: **a scene should end with a new take on what's happening, a new problem to solve, or a new question about what happens next**. This is not optional garnish; it's a **structural precondition**.

- A storylet is not eligible to be drawn if its `effects` block does not include at least one of: `+New_Question`, `+New_Problem`, or `+Reframed_Understanding`.
- This forces the writer (or generator) to think in terms of *hooks*, not just *content*. A scene that doesn't change the player's model of the situation is a dead end.

For your prose-generating system, this becomes a **validation rule** on generated storylets: if the output has no hook-quality delta, reject or regenerate it.

### 4. Quality Parsimony and the "River, Not a Tree" Structure
Failbetter's parsimony guidance is a direct antidote to the "10,000 commits, 100,000 lines" combinatorial explosion problem.

- **Keep the number of qualities low, and get a lot from each.** A quality like `Nightmares` or `Suspicion` can be raised across many storylets and spent in many others.
- **Make sure any one character sees 90% of the content, not 50% or 10%.** The structure should be a *river*—most characters flow through most content, with variation in tone and order—not a tree where each branch locks out the rest.

For a builder, this is a **data-model constraint**: before adding a new quality, ask whether an existing quality can do the job. If you have `Tension`, `Suspicion`, and `Debt`, you probably don't need `Scene_Is_About_To_Turn` as a separate quality; you can derive eligibility from the existing three.

### 5. Pacing Storylet Structures: Tight vs. Open Sections
Short's pacing methodology maps directly onto prestige TV's act structure:

- **Distinguish sections that are fairly open and player-controlled from sections that are fairly tight.** A prestige drama has "runway" (character beats, exploration) and "landings" (set-pieces, reveals). Your QBN system should have storylet pools tagged as `Open` (low prerequisites, high variation) and `Tight` (high prerequisites, specific quality states, often one-shot).
- **Represent the story concept from start to finish**, then **distinguish sections that reuse shared world parts from sections unique to the arc.** This is your season arc versus your episodic content.

Mechanically, this means your storylet eligibility function should take a **pacing mode** as an input: `if mode == Tight, require Story_Progress >= X and Tension >= Y`. The system then knows when to stop offering filler and force a turn.

### 6. The "Fires in the Desert" Principle: Underspecify Between Storylets
Failbetter's term for leaving gaps for the player's imagination is *"fires in the desert"*: the storylets are the fires, but the paths between them are dark and the player fills them in.

- **Don't specify what happened during time-skips.** If a storylet says "you were away for two weeks," don't generate the two weeks. Let the player's model supply the continuity.
- **Don't fill in every detail of a character's past** if a vague reference ("Haven't we met before?") lets the player construct a coherent backstory.

For a builder, this is a **generation constraint**: the system should *resist* the urge to over-explain. A storylet that ends with a gap the player can fill is more engaging than one that closes every loop. Your prose generator should be prompted (or validated) to leave *deliberate* ambiguity at the edges of scenes.

### 7. Moments of Non-Choice: Start After the Decision
Short's tactical guidance for when the plot *must* move but you don't want to offer a fake choice is directly applicable to a simulationist system:

- **Start the story after the choice has been made.** The inciting incident is not a choice; it's a *situation*. Assume the player is already committed (they started the game, they entered the dungeon), and get to the first *interesting* choice after that commitment.
- **Use act breaks or the space between episodes to skip ahead** to after a necessary decision. This is the prestige-TV "cold open": you cut in *after* the thing that would have been a boring choice, and deal with the consequences.

For a builder, this means **the first storylet of an arc should set the situation, not ask permission**. The system should have a `NonChoice_Opening` storylet type that is always eligible and always advances to a state where real choices exist.

### 8. Storylets Play Together: Interlocking Arcs
Short's "Storylets Play Together" is the argument for why QBN beats branching for prestige-TV-style complexity: **episodic stories can feed into a larger arc, and different episodes interact mechanically and fictionally**.

- **Large arc progress** (`Season_Progress`) and **small arc progress** (`Character_Relationship`, `Mystery_Stage`) should be separate quality tracks. A player can advance a relationship rapidly while the main arc crawls, and the system should surface content from *all* active arcs.
- **The "guided but not constrained" property**: at any moment, the player sees options from every story they're currently in, plus "always available" elements. This is exactly how a prestige ensemble drama works: multiple threads, one episode.

For a builder, this is an **eligibility aggregation problem**: the storylet pool is the union of eligible storylets from all active arcs, weighted by pacing mode and tension. The system doesn't pick *one* thread; it offers a *menu* of threads, and the player's choice is the dramaturgy.

### 9. The Builder's Checklist (Minimal Viable Dramaturgy)
If you implement only five things, make them these:

| Technique | Mechanical Implementation |
|---|---|
| **Tension as a quality** | Numeric `Tension` with thresholds that gate set-piece eligibility |
| **Set-piece contract** | Each set-piece has one payoff effect and one new-hook effect |
| **Hook validation** | Generated storylets must include at least one hook-quality delta |
| **River, not tree** | Quality count capped; any character sees ≥90% of content |
| **Non-choice openings** | Arc-start storylets set situation and skip the commitment choice |

The deeper point from both Failbetter and Short is that **dramaturgy in QBN is a property of the eligibility graph, not the prose**. Prestige TV feels tight because the *structure* knows when to turn; your system's quality thresholds and pacing modes are what make that structural knowledge explicit and checkable.

## Where each part is held

| Part | Where |
|---|---|
| 1. Tension as a quality; 5. open and tight sections | OR-14090: read from what the world holds, and tried on lives already played before anything is chosen by it |
| 2. The set piece's contract; 3. a hook at the end of every scene | OR-14091: counted first; OR-13918 counts the turns within a scene |
| 4. Few qualities; a river and not a tree | OR-13850, the stories near a life that it never hears of; OR-13921 |
| 6. Fires in the desert | DR-017 and DR-661: a gap is left in the telling, and never in what the world keeps (DR-045) |
| 7. Begin after the decision | DR-638 (a life begins in the middle of something), DR-675 |
| 8. Arcs that lock together | OR-13964, OR-14020; a page still offers four rows at the most (DR-267) |
