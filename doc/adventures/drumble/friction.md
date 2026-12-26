# A Move at Drumble: friction

## Creative intent
A hill village has played a giantess (Ashtread, of the tall gentry, cousin to the Lady of Hollins) at stones across a valley for 140 years. Its Caller, Hetty Quenby, is dead; one move is due by dusk on day three. The twist is not a ledger: the game on the board was the one the village was let watch. Hetty and the Dame spent thirty-nine years moving each other's stones by night and putting them back. The Moot treats the dead woman's last stone as sacred. It was set by the Dame in grief, in the wrong square, and it is the one thing losing the game. The player finds that out, or does not, and chooses: draw (Hetty's Long Draw), press (Reeve), resign (miller), cheat by night (and learn the Dame puts it back), or do nothing.

## What works
- The Dame's confession and her horror of a resignation; the Reeve's "it was so polite"; Marrick talking to the ox.
- Three routes to the same truth: tracks (woodcraft, or Tobe), the box (lockwork, or Dorrit's key), the sledge (Marrick). A cheat made at night teaches the tracks too, so failing forward works.
- A Deem roll at install, `(1d4)`, picks which of four named stones stands wrong. Reeve, book, and draw act change with it, so the evidence changes per seed. Test sweeps seven seeds.
- Ten tests pass, covering the draw (with and without Tobe taught), concede, press, lapse, night nudge, persuasion of the Reeve.

## Incomplete / honest
- Passing tests are not satisfying play. No human or browser play beyond a successful preview build; the page was not looked at (DR-019 contact sheet not done).
- The Deem variation is four text variants of the same beat, not four stories. It is cheap and a little mechanical.
- Companion/calling beats are thin: only woodcraft and lockwork are used; no cleric or bard way. No preset party tested (test company of one).
- The press ending is deterministic and always a loss; the player cannot win the game outright.
- The Dame's own side is two conversations; she cannot be bargained with beyond leave. No Whitbread/Merrowdale consequence beyond mention.
- Not registered in data/adventures/countries.json (a global registry; left alone), so it is reachable by its own campaign only.
- The corpus is over its word budget (authoring.md); I did not check or prune. `test/small/corpus-words` may fail this branch. test/timings.json not updated.
- scene lint gives clause and turn advice on the Dame's long speeches; kept on purpose.

## Authoring difficulties
- A topic cannot take time; any act with `(an hour)` must be a SITUATION choice. Found only by the lowering error.
- A Rule cannot assert `knows`; only `teaches` one fact per rule.
- An Inference needs a Discovery of the same name, which the guide does not say.
- `foot` is a reserved parameter name in shared rules; the error names the rule but a namespaced id would avoid it.
- A scene file ending in `---` fails with an unhelpful parse error; an empty scene file does too.
- The ending text is shown without its title in the page, so tests assert on prose.
- A blind journey cannot see unreached branches of four variant ids; reach lists them as unanswered though journeys cover them.

## Proposed
- Deem: a per-install draw that picks one of N *fact bundles* (stone, square, line) from one table, so a variant needs one row, not four sets of ids.
- Lint: warn when a Topic carries a time effect with a clear message before lowering.
- verify: accept the test journeys as answering "unanswered" ids.
