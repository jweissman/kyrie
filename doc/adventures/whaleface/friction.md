# A Face for the Whale: friction

Branch `adventure/a-face-for-the-whale`. Story first:
doc/adventures/whaleface/story.md (archived: docs-prune-2026-12-28).

## Creative intent
The collection's least-written form is the wonder. This is one: a still mere that holds the sky, a girl who netted a
whale's reflection, and a night's procession of boats towing a whale across the sky to the one place it can be given
its face back. Reflection is the theme: Carys cannot look at her own face, Mererid never said what she did, the whale
cannot leave without its own. No ledger, inheritance or bureaucracy; the old rule turns out to be one woman's guilt.
Lore: Tramontane's cattle (the Grand Tour's North Wind and its sylphs), Sennet's lamps.

## What works (played)
- The walk is a real journey: a squall that punishes a late start, a fouled line, a miller who wants to look, a village
  whose wish-boats would ripple the face, an ebb window. Each obstacle has several approaches (oil, a ring of boats,
  Tippet's favour; Carys, a boathook, sickles; sight of the whale, or a crowbar and a grudge; persuasion, Carys, Mererid).
- Describing the whale to a blind woman (answers differ, one is a deliberate wrong answer) and Mererid's later echo.
- The jar of whale-light resolves the hauling dispute without a villain: it is found by putting Mererid's story and
  Pellick's price together.
- Five endings; 10 journeys pass (`bun test test/whaleface.test.ts`). `verify`: all checks hold.

## Not done or not satisfying
- Not played by a human; the browser preview served (HTTP 200) but I did not look at the page.
- Not installed in `data/adventures/countries.json` (a global registry; left for the integrator: terrain "mere"
  country, side east, marker `mererid`). Standalone and placed bundles both load.
- No world event for the outcome (a whale freed, or grounded); `data/imbar/events.kyr` is global, so the Grand Tour's
  sylphs and other countries cannot yet remember it.
- `wait_ebb` lints as inert; the Observe lines at later stages of sag (hanging, low, roofs at the quay) and the
  Lenn/Sheen scene lines were not seen by reach. The whale being "at" every place is by rule, not by sight.
- Rhodri's haul clock (watch 36) is felt only if the player lingers; talk takes no time.
- Mid-walk the crew are a number (`oars`), not people.

## Authoring difficulties
- A thing's state description repeats in every room the whale follows into ("the whale hangs lower…", the net-line
  line). A thing following the company wants a "once per stage" voice, not a state line each time.
- Travel text for a ferry is the shared road voice ("night comes on while you are still on the road").
- `at(site, room)` is not a thing; an action tied to one room needs `at(actor, room)` and no `site` parameter, which
  the docs do not say. `state` names collide with place ids and shared words (`open`, `shut`).
- Endings cannot be anchored, so lint advises about four of them; vignettes before an ending had to be rules.
- `noticed by` takes capabilities, not skills (astronomy is no capability).

## Proposed Kyr/Deem improvements
- A `Follows the company` thing, with stage text told once per stage.
- Ferry/boat passage kinds with their own travel voice; a stated "a flotilla" group.
- A Deem table of wish-boat/crowd obstacles so towns downstream vary.
- A way to write conditional ending paragraphs (fates keyed on facts) without a rule per vignette.
