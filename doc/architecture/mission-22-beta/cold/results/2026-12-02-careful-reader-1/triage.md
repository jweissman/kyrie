# Triage: blind cold plays of 2 December (beta's exit condition 7)

Two blind agents of stated kinds on the repaired page (revision 6b71db8b: sky-1202's machine of attention, classes-1202's
calling page and title, and rhythm-1202's press in the narration's place), each given only its session folder:

- the careful reader, painted, 1280x800, world a1, 71 presses (this folder);
- the impatient presser, the Spectrum, 390x844 by touch, from the title into a new world, 47 presses
  (../2026-12-02-impatient-presser-1).

Cold-agent success is not human acceptance. The agents' clarity was 7 and 7; their wish to go on was 7 and 6.

Checked against the transcripts (out.txt, kept in the session folders under /var/tmp/kyrie-cold) and the pictures.
Each finding below was deduplicated against the buglist and given a priority.

## Rows filed

- **P1**
  - OR-7260: a trader in their own shop is not among its four (Aldred's herb-shop, P43–P46). It is in the slice, held
    by test/small/trader-in-shop (it.failing), and still open.
- **P2**
  - OR-7261: a question titled garbled, "Absalom Gosse: Gosse what has happened" (P31). Fixed:
    test/small/question-title.
  - OR-7262: a plate's caption cut, "The two r…" (P30, shots/009).
  - OR-7263: the causeway on piles painted as a river bridge (P19).
  - OR-7264: Aster's pronouns, she and then he (impatient presser, P41–P43).
  - OR-7265: a line told twice on the stair (impatient presser, P19).
  - OR-7266: a row with no verb, "the marks on the kerb-stones" (impatient presser, P36).
  - OR-7267: the bleeding pedlar "sets down what he is doing" (P20).
  - OR-7268: the Spectrum's status line cut mid-word on a phone (impatient presser). Fixed:
    test/small/spectrum-busy-place.

## The kit's own (not the game's)

- **The first look listed no rows:** the walk skipped the frame's slots (display: contents, no box of their own).
  Fixed in scripts/cold-play/blind-page.ts before the plays began.
- **P16–17 (careful reader), "Set out into Marshfen" held and nothing came:** the kit's press was a click. A hold
  verb was added, at first shorter than the long hold that makes a life (4 s); it now holds past it.
- **"WHAT IT COSTThora 3 of 15":** innerText joining a label to its line. The page draws them apart.
- **Edith hired for 6 coin "with 1 coin":** the purse is checked by the rule (people.kyr, recruit), and "1 coin" was
  read before the barrow. Not a defect.
- **Digits:** `press 1` is the kit's word match; a digit is the page's key (`key 1`).

## Noted, not filed (design, or already a row's)

- **P28, round 3 with "no action" for Thora:** the foes act first in that round's order, and her turn is then asked
  (shots/008). This is not a defect, but the round's head could say whose turn comes.
- **"Stand up to the robbers · an even chance" against the fight's "You would likely beat them":** the row's odds are
  the check's, the fight's reckoning is the bout's. They differ, but are not a contradiction. The stake of failing the
  check is said only after it.
- **A drawer's lens hiding a led row (the compass open, "Search Ironkeep" not pressable), and a second press on an item
  closing its acts:** these are OR-240's family.
- **"Take up this aim" offered again at later places** (impatient presser): a different aim each time is plausible.
  Not checked.
- **The opening's creation:** CALLING dropped from the steps once the ancestry gave one calling. The summary did not
  name the standing or the trait.

## How long the first screens took (for the pacing of the first screens)

The counts are presses, one screen each, read from the transcripts (turns.txt and out.txt). They are approximate
where a kind of moment is a judgement.

| | careful reader (painted, a1, a life made step by step) | impatient presser (Spectrum, a new life at once) |
|---|---|---|
| creation | presses 1–17 (17 screens) | press 2 (one screen) |
| first scene | screen 18 | screen 3 |
| an Atlas indicator | screen 18: the first scene's rows carry coloured marks | not measured: the kit names no colours on the Spectrum |
| a confrontation | screen 18: robbers robbing a pedlar on the road; stood up to at screen 22 | about screen 24: the barrow's dead below the stair |
| a fight | screen 23 | about screen 25 |
| a deep talk | screens 32–41: Averil hired, then Gosse at length | from screen 4 (Gareth, the debt), then Aster |

Neither play saw the opening's pages. The kit drives a browser that says it is automated, and the page spares
automation the opening unless the address asks for it (`?opening`, ReaderOpening.apart). A player meets those pages
between creation and the first scene: two to four more screens. The kit now asks for them (`?opening`).
