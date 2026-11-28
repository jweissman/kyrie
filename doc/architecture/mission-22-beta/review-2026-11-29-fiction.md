# What the world keeps: fiction against state (an external review shared by the owner, 29 November)

**Status: adopted** (the owner: "Yes, I think that sounds right"). It is the middle architecture review
(review-2026-11-28-middle.md) seen from the language's side. That review found the shared subjects missing (durable
entities, custody, belief, intention); this one finds the typed effects over them missing. Together they describe
Mercy's ontology over the middle layer's subjects.

## The finding

Three failure levels:
1. **Loose talk:** prose asserts something, and execution writes nothing corresponding to it.
2. **Tokenized fiction:** execution writes a private Boolean such as `restored(trader)` or `courtTaught(party)`, a
   synopsis of what the prose claims, which no other module can read as what it means. This is the largest and most
   deceptive level.
3. **Locally real, globally fictional:** the scene has real mechanics, but its claimed consequence (casting, law,
   custody, damage, history) does not enter shared semantics.

**The test:** "If another independently authored situation knew the relevant people, things and places, could it
discover what happened and respond without importing this scenario's private flag?"

**The families found:**
- generic spell-like change (OR-1097), and the planes' prose asserting laws of place that hold only in combat;
- physical changes reduced to a synopsis flag (the boundary stones);
- teaching that grants a badge, not a capability (the circus's court forms);
- NPC promises made instantly true or never (Maule and Dov);
- social change as bespoke relations;
- reputation asserted and not propagated ("by evening the whole town knows");
- custody as scenery;
- offices and law as labels;
- world-scale endings overclaiming (the Patient Star);
- descriptions claiming active systems;
- facts as compressed prose atoms;
- time compression fictionalizing processes.

**Good exemplars:** the Dorothea's leak, the Empty Seat's escort, ordinary object transfer, and the sick child (as an
authored situation).

**The classification:**

| Level | What it is |
|---|---|
| 0 | decorative |
| 1 | remembered fiction (a bespoke flag) |
| 2 | locally operational |
| 3 | shared systemic |
| 4 | compositional |

"Only in fiction" means a sentence at levels 0 to 1 that promises level 3 to 4.

**The rules it proposes:**

> Prose may enrich how an event felt, but it must not be the only place where a consequential event exists.

> A private flag may remember a scene; it may not stand in for the world change the scene claims.

## The lead's reading, adopted with the owner

- **Fiction may exceed simulation where it is told.** The past, rumour, myth, a person's claim and an ending's told
  aftermath are narration, and honest as long as they are framed as told. The binding claims are present-tense
  consequences of the player's own acts. This is the Atlas trust contract extended: "a pip has a witness" becomes "a
  claimed consequence has a write".
- **The typed effects it asks for are Mercy's:** capability acquired, condition applied, form changed, right
  transferred, custody begun, relationship changed on grounds, office assumed, promise made or discharged, evidence
  observed, report propagated, process begun or ended, passage transformed. The five module verbs (Deal, Heal, Grant,
  Kill, Try) are the first.

## The steps (rows)

- **OR-2350:** the authoring rule and the five levels in AGENTS.md and doc/authoring (this commit).
- **OR-2351:** the two lints. A successful learn or teach must change repertoire or knowledge. An NPC's "I will"
  must make a promise or intention, act now in the present tense, or be marked as talk.
- **OR-2352:** a consequence census on the reference country, built like the Atlas census: each act's prose claims
  against its settled writes, in a strict mode.
- **OR-2353:** honest classification of the planes' laws and the overclaiming endings: made real, or reworded as told.
