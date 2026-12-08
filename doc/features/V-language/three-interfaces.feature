# V. Language › Generation and coherent worlds.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Player, author and procedural agent meeting one authoritative fiction

  @OR-8136 @P2 @requirement
  Scenario: Minimal Studio: from a scene on the page to its source line, edited, linted and replayed
    Wanted: On the page in a dev mode each line and row carries its source (bound identity's file and line, OR-7968); open
      source opens that line in the editor; on save the module is lowered again (OR-8072's cache), linted, and the
      session replays its commands to the same point; the ordinary languages and corpus, no separate model. The
      demonstration: add a question to a person, save, replay, ask it, in under a minute | the owner, 9 December (asks/2026-12-09-campaign-structure-2.md; doc/design/assessment-2026-12-09-campaign-structure.md, addendum)
    Status: open (9 Dec; the survey, studio-1216: what carries its source today is an act's identity (OR-7968,
      {installation, declaration}) on every act and so on every row and on the committed event (CampaignEvent.act);
      its file and line are had only by reading its installation's files again (the symbol table's spans, a scene
      script's lowered line through SceneMap to the line its author wrote), and an installation does not record which
      files it was read from; no told line carries its source. Replay to the same point is had already: a session's
      transcript is its commands by their stable ids (traces replay by semantic id), begun again from the same world,
      seed and opening, the edited file lowered again (its text's hash: OR-8072) and every other read from the caches.
      What it needs besides: the installation's own files kept with it (in the studio only), a command an edit has
      taken away said as where the replay stopped, and the edited module linted before it is played. Built, parked on
      studio-1216 (10 Dec): installations keep their files in the studio (ModuleDrafts.studio; a stock opening's
      module.json says `from`); StudioSources (a row's and a told line's file:line, a script's line by the lowering's
      origins and SceneMap); StudioReplay (the transcript replayed to the same point through an edited source, stopping
      where an edit took a command away); EngineStudio and the page's ?studio desk (vscode:// Open source); bin/kyrie
      studio (scene and Kyr lint gate the replay; the world's campaign lint, ~70 s, follows as advice in a child
      process). Measured, scripts/studio-demo.ts: a question added to Wenna, save to replayed frame 5.6 s, to the
      answer asked 7.8 s. Spec: test/features/interface/the-minimal-studio.pin.test.ts. Next: the gates (check:fast,
      test:small), a contact sheet looked at, the replayed log's told lines re-made, CI)
