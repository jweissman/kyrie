# Bounded adjudication on Mercy's transition IR

**Spike, 25 December 2026.** This answers one narrow question from the agentic-DM commission: can an extraordinary
intention use Kyrie's authoritative transaction machinery without turning remote MCP access into arbitrary Kyr, fact
or native-code execution?

## Finding

Mercy is not presently an interpreter for new acts. `MercyCommands` parses and prints command identities;
`Invocations.read` deliberately selects an already-declared transition and constructs none. This is a useful safety
property. The reusable execution core is `Transitions`: ground, require, resolve, plan, admit, commit and emit. The
campaign supplies atomic rollback around that core and the host supplies checks and dice.

The smallest safe adjudicator should therefore accept **values, not source text**. A proposal selects a form installed
by the rules domain and fills its roles and check. The installed form, not the remote caller, supplies:

- actor and target kinds;
- physical requirements;
- separate social or political requirements;
- supported skills and declared difficulty identities;
- time and cost;
- success and failure steps.

The caller supplies author, actor, target, intent, reason, skill and difficulty. It cannot supply a predicate, change,
capability, die result or executable text. `Adjudications` is the small proof of this contract.

## Lifecycle and honesty

`prepare` validates authority and the installed form, checks physical and social viability separately, verifies its
effects against the host policy, and returns frozen terms plus the authoritative world's digest. It neither rolls nor
changes the world. Those terms can be shown to the player before resolution.

`resolve` refuses if the world changed after terms were established. It asks the existing transition engine to run the
installed check and outcomes. Dice remain a host callback and are absent from the proposal. The trace records the
`Adjudication` source form, binding, chosen means, changes and all seven transition phases. A service receipt can retain
the proposal, trace, host roll and narration with category `adjudicated`.

The proving test uses `distract`: company and keeper must be together and the world must say influence is socially
possible; the DM principal must be allowed to choose for the company; deception against a declared fair difficulty
either establishes `distracted` or `suspicious`. The test also refuses an unauthorized author, missing social viability,
resolution against a changed world and a form that writes protected death.

## Guardrails

This is intentionally a catalogue of small extraordinary forms, not unrestricted fact writing.

- Forms are installed and reviewed with the rules/content version. Proposal effects are not accepted.
- Native capabilities are deny-by-default and explicitly allowlisted per host. Capability arguments may not prescribe
  a roll.
- A host lists protected domain relations (death and identity at minimum); history and dice are not World relations
  and are inaccessible here.
- The author is a service principal checked separately from the actor. This does not pretend OR-2159's general
  `chooses(author, body)` model is complete.
- Physical and social predicates are distinct. “Physically possible” does not silently mean an institution, crowd or
  sovereign will accept it.
- Prepared terms bind one world digest. A retry should use the service's request-id receipt, not roll again.
- MCP and HTTP should expose the same proposal operation and never expose form registration, Kyr parsing, arbitrary
  relations or capability installation.

## Exact integration seams

1. The fantasy-rules installation registers a first form such as `distract`, using existing `check(group,
   capability,difficulty)` and ordinary World predicates/effects. Later forms may cover an improvised tool, forcing a
   mundane barrier or imitating a lower-level spell.
2. A campaign method performs `prepare`, records/returns the terms, then resolves inside the same checkpoint/rollback
   boundary as `Campaign.execute`. It must use the existing `Checks` implementation so rolls and modifiers enter the
   normal command receipt.
3. `PlaySession` records an adjudication step distinct from an ordinary command. The service requires DM authority,
   expected revision and request id, then persists proposal, terms, trace and receipt atomically.
4. Presentation may offer the same form through wish/miracle after object focus. MCP makes proposal composition easier
   but grants no additional simulation power.
5. The first end-to-end acceptance should distract one grounded NPC while a companion uses an already-legal inspection
   action. This proves composition without inventing the distant inspection or allowing a free-form success effect.

## What remains risky or absent

- Most of the campaign still commits Operators rather than transition traces. There is no public campaign entry for a
  dynamically prepared transition, nor a receipt type carrying the host check. That is the next implementation seam,
  not something the language spike should bypass with `commitWorld`.
- Creature health, combat, inventory and some death/identity semantics live outside World facts. Any form touching
  them needs a narrowly installed capability and the campaign's rollback, never a direct transition-only call.
- The current `TransitionContext.check` returns only a boolean. Complete receipts need the host's roll, modifiers,
  difficulty and evidence, likely by recording a typed check result alongside the callback without letting the caller
  choose it.
- Social viability is only as honest as the installed predicates. Kyrie still needs more explicit institutions,
  allegiance, office, claims and authority before ambitious political adjudication can be admitted rather than
  honestly refused.
- General wish remains broader: imitating a declared transition with substituted cost is safer and should precede
  novel forms. Truly novel physical transformations need an installed vocabulary of possible forms and constraints.

Mercy's present command layer is therefore insufficient by itself, but its transition IR is sufficient for the first
bounded proving case. The correct lift is a guarded compiler from a typed proposal to installed transition structure,
not an evaluator for arbitrary Mercy code.
