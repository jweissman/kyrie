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
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md), Platform › Authoring (Writing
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
      OR-8068's. Receipts keyed by it follow (OR-7634) | the owner, 7 December (asks/2026-12-07-maturity-path.md,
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
      Action and Topic slice alone (asks/2026-12-07-maturity-path.md, Slice 1: "Then repeat the pattern … Do not
      generalize them all before the Action slice proves the representation")
    Status: open (8 Dec): waits on OR-7968, which proves the representation
    When: M22-beta, Instruments

  @OR-8079 @P2 @requirement
  Scenario: The offered row carries the act's bound identity, and the session matches by it
    Wanted: A row of the four (and every offered row) carries the ActionId of the act it performs, so that FourAsks
      and PlaySession.says (OR-2324's one-press asking) match a row to its act by identity, not by the command string;
      ModuleNamespace threads the binding result into the installed definition instead of mapping people's act lists by
      name. The second consumer of OR-7968's identity, after the receipt (OR-7634) | the identity builder
      (identity-1214), 9 December
    Status: closed (9 Dec, rows-id-1215; test/small/rows-carry-the-act): every row the frame offers carries the act
      it performs by its bound identity (Choice.act, Act.act, from the row's act as ChoiceGrouping reads it), and what a
      talk is led for carries it too (Promoted.forAct, Offered.forAct); FourAsks finds the word within the talk by that
      identity (by its command only for an act the engine makes, which has none) and PlaySession.says knows a word said
      by the act it performs, not by its command resolved again: one press asks it, the talk's receipt and then the
      question's ({t, father}). ModuleNamespace installs an actor's, an extension's and a topic's question's acts by
      the acts' identities: the name a list writes binds to its act (its own as its module made it, before the shared
      rules'), and what the installation stores it by is that act's (a person's own wait is t__own_wait, {t, wait};
      the shared wait_hour the world's). The kyr-oracle 0 differ (1,170 tiny worlds, 496 agree); quality decision,
      main then the branch twice: 27/24 and 24/29 ms, decision95 73/87 and 61/69, turn 103/103 and 94/110 (the
      machine's noise)
    When: M22-beta, Instruments
