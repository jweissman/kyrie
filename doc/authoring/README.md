# Authoring Westernesse: start here

This is the one way in for someone who wants to write something new for Westernesse today. It is a short trail of
ten pages, now the introduction to Kyr's user guide, each a few minutes long, in the order you will need them. Every command on them was run on `fbf38d58`
(6 November 2026) and its output is quoted; page 3's were run again, whole, on `5a8f652f` (11 November) and hold. Where something does not yet work soundly, the page says so and names the
open finding (doc/history/findings/index.md (archived: docs-archive-2026-12-28) lists every one).

The trail itself is now the introduction to Kyr's user guide: [the user guide](../../packages/kyr-lang/doc/user-guide/index.md), in
kyr-lang, read in order.

**A scene script** (`.scene`) is written in the script dialect, read aloud like a screenplay and lowered to Kyr: [its
guide, line by line](script-dialect.md).

**Before handing an adventure in,** take [the author's checklist](checklist.md): `bin/kyrie new` prints it, and
`bin/kyrie verify <id>` runs it whole and says which kinds of evidence there are and which there are not.

**Before writing a flag by hand,** see [forms the engine already has](../../packages/kyr-lang/doc/reference/forms.md). For the stale story forms found in
the current corpus and the rules for avoiding them, read [corpus friction](friction.md).

**For ideas,** `bin/kyrie suggest names` draws new names in a people's manner or an adventure's, none of them taken by
any adventure, `bin/kyrie suggest paintings` lists the paintings of places that no place uses yet, and `bin/kyrie suggest
adventure` says what kind of adventure the world has least of ([the
guide, §9](../../packages/kyr-lang/doc/manual/authoring-a-world.md#9-check-it)).

**To hear a play as a script,** `bun scripts/teleplay.ts <steps> --world <seed> --as <race/calling/Name> [--opening id]
[--out dir/name]` replays a run (a cold run's lines.txt, or labels one a line) and writes it three ways: the full
transcript, the dialogue by the engine's own speakers, and a dramatic script cut into scenes
(doc/design/teleplays/radio (archived: docs-prune-2026-12-28)
(doc/design/teleplays/radio/README.md (archived: docs-prune-2026-12-28))). Compare it with the teleplay the scene was
written
from (doc/design/direction-2026-12-06-contested.md (archived: docs-prune-2026-12-28)).

**To hear it as radio,** `bun scripts/radio.ts <script.dialogue.txt|script.dramatic.txt> --out /var/tmp/kyrie/radio
[--narration full|brief|none]` reads the script aloud with a free, local TTS: Piper (`pip3 install --user piper-tts`,
its voices' .onnx in /var/tmp/kyrie/radio/voices, `--voices` to move them), else espeak-ng. Each speaker keeps one
voice by a hash of the name; the narrator reads quieter, by default only a telling's first sentence; choices and the
editor's notes are pauses, scenes and acts longer ones. It writes one WAV (and OGG where ffmpeg is) and a cue sheet
of each line's speaker, start and end. Run without an engine, it says what to install. The audio is never checked in.

**The reference behind the trail.** The [authoring guide](../../packages/kyr-lang/doc/manual/authoring-a-world.md) is the full manual of the language: every
construct, with the adventure friction that shaped it; its examples are played by `test/authoring-guide.test.ts`.
[narrative.md](narrative.md) is how the page's words should read. [data/README.md](../../data/README.md) says where
each kind of content lives. Mission 19's authoring workflows, doc/history/missions/19/authoring.md (archived: docs-archive-2026-12-28) are the three
data changes made end to end during that mission, with their commits.

**Historical, not instructions.** if-fitness-and-affordances.md
(packages/kyr-lang/doc/reviews/2026-10-30-if-fitness-and-affordances.md (archived: docs-prune-2026-12-28)) is an
independent
review of Kyr as an interactive-fiction language (30 October; its ten remedies are IFR-01 to IFR-10, deferred);
doc/history/reviews/findings-response.md (archived: docs-archive-2026-12-28) and doc/history/reviews/adventures-response.md (archived: docs-archive-2026-12-28) are the builder's
answers to the October authors' findings.
