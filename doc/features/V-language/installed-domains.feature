# V. Language › Generation and coherent worlds.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Installed Kyr domains that say what a world holds and what may be done in it

  Scenario: The setting installed for every spec
    Spec: test/small/setting-installed.test.ts
    In: the setting installed
    Test: is given for every spec by the preload, Imbar's reckoning and sky

  @OR-3188 @P3 @direction
  Scenario: An author's custom rule hooked into reactions and trade-offs
    Wanted: World rules that carry their own consequences: a custom rule, faction, magic or setting quirk an author
      introduces hooks into world state, reactions and trade-offs instead of floating as flavour
    Status: open (29 Nov)
    How: a domain's rule read by the people, prices and Atlas of the world it is installed in (facets inferred from
      what Kyr does), proved on one installed quirk
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Authoring (Writing
      Rules, Situations, and Worlds That Compose): "World rules that carry their own consequences"
    Note: crosses VI shared-mechanisms
    When: M22-beta, feature map

  @OR-7968 @P1 @direction
  Scenario: is what the committed act's event and receipt record, whatever its installation stores it by
    Spec: test/small/act-bound-identity.test.ts
    In: an act known by its identity (OR-7968)
    Test: is what the committed act's event and receipt record, whatever its installation stores it by
    Wanted: Every Action and Topic declaration has one installation-qualified identity ({installation, declaration})
      bound into the conformed module, every reference to one bound or refused before installation, its authored span
      kept through Scene and Mercy's lowering; a rename at installation changes the names shown and stored, not the
      identity; one runtime consumer (receipts, offers or tracing) reads the identity and looks no name up again, and
      nothing reparses source or searches prose for it; compile and bind budgets held. The families after it are
      OR-8068's. Receipts keyed by it follow (OR-7634) | the owner, 7 December (asks/2026-12-07-maturity-path.md (archived: docs-decisions-2026-12-28),
      Slice 1)
    Status: closed (8 Dec, identity-1214; test/small/act-bound-identity): every Action and Topic has its identity
      ({installation, declaration}: packages/kyr-lang/src/action-identity.ts) on the act itself in the conformed module
      (ModulePhases.conformed gives it; a topic asked again its own), qualified by its installation as installed
      (ModuleNamespace), so that two installations of one bell keep two identities and a module's own `wait`, stored as
      home__own_wait apart from the shared rules' (ModuleShadow), is still home's wait. The conformed module carries
      its act references (people's acts, pursuits' using, `done(<act>)`, a topic's answering and asking again), each
      with its span and, where the Kyr is a scene script's or a persona's lowering, the line its author wrote (SceneMap);
      each is bound before installation by the symbol table's resolution (its own acts by their declared names, then
      the shared rules': ActionBinding), or refused there at `file:line:col`. The consumer: the act carried out writes
      its identity into the committed event (CampaignEvent.act), the session's receipt (Receipt.act) and the reference
      interpreter's trace, read off the act, no name looked up. Kept traces unmoved; the corpus digest written again
      for the identities and references alone (stripped of them, 0 of 1,159 texts differ); the kyr-oracle 0 differ.
      Compile and bind held: the binding costs 2–3 ms of a start's 37 installs, inside `compile` (warm A/B on this
      machine, main 1,235 ms and the branch 1,327 ms, within the run-to-run spread of 1,235–3,392), `bind` untouched
      (9.1 and 10.2–10.9 ms over 4 bindings). What remains is other rows': a receipt keyed by the identity and the
      `done_<id>` latch deleted (OR-7634); the offered row carrying the identity (FourAsks matching the word a row leads
      for by identity, not by its command) with OR-2324's slice; the other families (OR-8068)
    When: M22-beta, Instruments

  @OR-8068 @P2 @direction
  Scenario: Every declaration family after Action and Topic bound authoritatively
    Wanted: Every declaration family after Action and Topic bound authoritatively into the conformed module, one family
      at a time: relations, measures, observations, rules, routes, promises; catalog and language names with their
      external origin (OR-1371's remainder); each family's references spanned at their own identifiers where the walker
      does not yet reach (OR-1370's remainder); each family read by the runtime without a name looked up again, the
      compile and bind budgets held | split from OR-7968 (record-1214, the lead, 8 December), so that OR-7968 is the
      Action and Topic slice alone (asks/2026-12-07-maturity-path.md (archived: docs-decisions-2026-12-28), Slice 1: "Then repeat the pattern … Do not
      generalize them all before the Action slice proves the representation")
    Status: open (8 Dec): waits on OR-7968, which proves the representation
    When: M22-beta, Instruments

  @OR-8079 @P2 @requirement
  Scenario: A led question carries its own act and whom it is asked of, and the session matches by it
    Wanted: A row titled by a question within somebody's talk carries the question's own act and whom it is asked of, bound
      as it is offered, so that FourAsks and PlaySession.says (OR-2324's one-press asking) match a row to its act by
      identity, and not by its title or its place on the page. The second consumer of OR-7968's identity, after the
      receipt (OR-7634) | the identity builder (identity-1214), 9 December; DR-544, one led conversation first
    Spec: test/small/led-question-bound.test.ts
    In: a led question
    Test: asks the act it was offered with, whatever it is called and wherever it stands, and its receipt says which
    Status: closed (29 Dec, led-question-1229): the row's title and its act are made together, from the one row the offer
      makes (Row.asks, Choice.asks); called otherwise, or stood on another page, it does the same act; where that act no
      longer stands, though one of its name does, the talk is opened and nothing asked; the receipt names the act and the
      person; and a word that costs coin or rules out others is never bound (test/small/talk-opened-pays-nothing)
    When: M22-beta, Instruments

  @OR-13504 @P3 @requirement
  Scenario: Every other offered row matches its act by the act's identity
    Wanted: What OR-8079 left beside the led question: a row that sends its command with its act (Choice.act, OR-8750) is
      still found by the command's words where the act no longer stands, and ModuleNamespace maps people's act lists by
      name where it could thread the binding's result into the installed definition
      | split from OR-8079 (led-question-1229), 29 December
    Status: open (29 Dec)
    When: M22-beta, Instruments
