# Westernesse Radio: played runs as scripts

Made by `bun scripts/teleplay.ts` (doc/authoring/README.md). Each run is written three ways: `.full.txt` (everything
told, under the choice it answered), `.dialogue.txt` (speakers as the engine records them, `[chooses: …]`, observable
events in brackets) and `.dramatic.txt` (the same with narration kept, cut into acts and scenes by place, talk,
fight and day; the only added words are the headings and `[EDITOR: …]` lines).

- `rl1-careful-reader.*`: the careful reader of 5 December (doc/cold-play/rounds/2026-12-05-careful-reader, s0,
  Hawise the warrior), its 307 runner acts replayed on today's main. It was played at 09c014671, and a replay on a
  later main can drift; every act was still offered.
- `oubliette-knots-tied.*`, `oubliette-knots-untied.*`: the contested opening (../oubliette.md), played with both
  knots untied by the player, and with neither.
- `home-loop.*` (OR-7792): the owner's basic fantasy played once on s0, Aud the warrior: the oubliette, Wenna won,
  the loft bought of Finnan, down to the back-stone, its beetles fought and a broken dagger taken up, home, Wenna's
  line naming both, the dagger on the shelf. Its acts are `home-loop.acts.txt` (the runner's ids, chosen by a walker
  that knew the way, not by gold): `bun scripts/teleplay.ts doc/design/teleplays/radio/home-loop.acts.txt --world s0
  --as human/warrior/Aud --opening oubliette --out doc/design/teleplays/radio/home-loop`.
- `town-antlers.*`, `town-hero-kept.*`, `town-hero-told.*`, `town-wicks.*`: the owner's town encounters of 6
  December (../town-*.md), played on s0 from their `.acts.txt` labels. Spoken lines over all lines but the choices
  and the editor's (a speaker's tag in brackets after its line, and the dice of a check, folded into nothing): the
  antlers 62%, the hero 48% (kept) and 46% (told), the Wicks 82%; unfolded, 50%, 37%, 36% and 38%. What keeps the
  hero under half is the engine's: its fight is told in the engine's voice, six lines without a word spoken, and a
  Greets or a Result line's speech comes out as VOICE with its tag in brackets, unattributed.

## An honest reading of RL1, by the owner's questions

**Do characters initiate, want, disagree, have personalities?** Rarely. 105 choices draw 25 attributed speeches:
Finnan 9, Levan 5, one each for the wagoner, Thea, Lambert and Old Pendle, and 7 the engine gives no speaker
(VOICE). Every speech answers an act of the player's; no one speaks first except Swein Pendle in his niche. Wants
are stated once ("I will come for 6 coin") and never pressed. No one disagrees. Levan has a voice of his own (grave
goods, "I do not ask whose they were"); the rest are functions.

**Do conversations develop and change things?** Short ones do: Finnan's question turns herbs into an aim, and the
robbers' captain, deceived, tells of the ossuary tunnel. None runs past two exchanges, and none changes who someone is.

**Are events intelligible through the fiction alone?** Mostly, in the dungeon. The town's half is lists: tally rows,
prices, "Rain on the thatch, and the price of skins". A listener could not tell why Hawise went back down a third time.

**Are there scene boundaries?** The engine gives them cleanly: 43 scenes, 7 fights, 7 talks. All in one act: the run
never turns a day by the clock it keeps, so the script has no act break, where the play plainly has three expeditions.

**Does combat have exchanges?** Not in the record. Each fight is told by its last blow ("Lambert hits Zombie 3 with
the battleaxe, for 8. It falls. The fight is won."): the rounds the runner showed are not kept in the session's
SaidRecord. In the oubliette, which records the fight from its first act, there are exchanges, but in the engine's
voice ("uses Sweeping Strike on Rat 1, and it lands, for 3"), never a word spoken in them but one "As expected."

**Is there pulp exuberance?** Twice: the robbers' business overheard ("nobody breaks the king's door"), and Levan's
man with his hair gone white. Otherwise plain, careful, quiet.

**Where does the narrator assert what the simulation never realises?**

- "You make a noise ... Something comes." Nothing comes: the robbers' captain was already standing there.
- "You eat on the house tonight" (Finnan): nothing told afterwards shows a meal (not checked against the world).
- "The wisdom that came to Hawise wears off, and leaves {target} as before": an unfilled template, said aloud.
- "Taken at your word, for as long as you are here", and the captain ambushed the company again on the next
  expedition (the run's own log, T187).
- In the oubliette: the captain "with his sword already out" swung a battleaxe (fixed: the prose now says axe), and
  "You are beaten, and yield" was told twice in a fight that went on and was won.

An Event's quoted speech is now its speaker's where the author names them (`Event … "…" said by morrow.`: OR-7919),
and a person's Warns, Comes and Pleads in a fight are theirs.

- `oubliette-pulp.*` (OR-7920): the oubliette after its pulp pass, its acts `oubliette-pulp.acts.txt` (`bun
  scripts/teleplay.ts doc/design/teleplays/radio/oubliette-pulp.acts.txt --world s0 --as human/warrior/Aud --opening
  oubliette --out doc/design/teleplays/radio/oubliette-pulp`). Spoken lines 48% of the dialogue's told lines (was
  17%), 56% with each beat's run of narration folded into one, 51% of its words.
