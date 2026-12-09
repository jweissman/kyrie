# Leverage over the frame: one rail, one geometry, honest marks (12 December)

The owner's play of 12 December (asks/2026-12-12-rail-and-composition.md): the rail "a _mess_", the inner sense not
treated as a lens, the diamond lost, two highlighting strategies, a narrative block over the title's hero, and "what
would help give us leverage to tighten up lots of things at once … a uniform page template and engine-driven
content". This answers that: three mechanical instruments, then the work they make cheap.

## What is wrong, found in the code (main, 12 December)

- **Two highlights:** a pressed rail mark gets a lit ground (rest.css: `.rail-mark.pressed` background) and an underline
  bar (`::after`). One must go.
- **Marks made three ways:** the lenses as buttons in a fold (SceneRail.View), the way back and the person lens as
  engine acts drawn as glyph buttons beside it (SceneRail.Back, SceneRail.Person; OR-8198, landed 12 December), the
  book and the keep as buttons of their own. The person lens shows the leader's emblem (the yin-yang) and is not in the
  fold, so it does not read as a lens.
- **The diamond:** drawn only where a lens adds a row to the menu (Rail.drawn, OR-2108); under compactification almost
  none does, so the diamond that was to gather the lenses (OR-1084) is never drawn.
- **Composition:** each page places its parts by its own CSS (web/reader/rest.css alone is over 650 lines of
  page-and-size overrides), so a part one page moves (the phone's rail to the top, the free rows) can land on another's.
  The contact sheets are looked at by eye, page by page, and their only mechanical measures are contrast and the safe
  zone: nothing measures that two parts overlap.

## The three instruments (each a census that fails, held to a ratchet)

1. **The frame's geometry census** (OR-8297). On every page of the contact sheets at 1280, 820 and 390: the frame's
   slots (PageFrame.slot: head, narrative, menu, rail, the portraits, the backdrop's text) measured as boxes; any two
   that overlap, any text under another slot, any slot outside the safe zone, is a breach named by page and size. Held
   at zero once reached, as the contrast is. This catches "the narrative over the title's hero" on every page at once,
   and every later move of a part.
2. **The page template's census** (OR-8298). The page-specific placements (a rule that places a frame slot by a page's
   own class, at a size) counted, a ratchet that only falls: every page moved onto PageFrame's one grid, its parts
   placed by the frame from the engine's hints (a placement, a theme), never by the page. The owner's ruling ("every
   screen is an engine page … the page draws them in one fixed, simple frame") made measurable.
3. **The Atlas's honesty census** (OR-8299). Over the golden walk and the cold-play routes: every Atlas mark a row
   carries, with its witness (the trust contract "a pip has a witness"), and whether pressing it keeps the mark's
   promise within its own turn or the act it leads to (knowledge learnt, a way opened, a thing given, danger met). A
   mark unkept is a breach, by colour and by place; held at zero. The owner: "I still feel like atlas indicators aren't
   trustworthy yet": this says where, and keeps it so.

## The rail, rebuilt as one list (OR-8296)

- **One source:** the rail is the engine's list (Glance.rail extended): each mark a row with its kind (lens, tool, way)
  and its state (on, lit with a pip); the way back, the person lens, the compass, the book, the keep all in it. The
  page draws them by one component. No mark made by the page beside the list.
- **Lenses are lenses:** the person lens (the inner sense, the leader's emblem) is one of the lenses, in the fold.
- **The diamond:** drawn whenever two or more lenses are offered, gathering them (OR-1084: filled with their opportunities'
  colours, still); one lens is drawn alone.
- **One highlight:** a mark that is on has the lit ground; the underline bar goes. A pip says an opportunity; nothing
  else is coloured.
- **The square behind elements:** a mark's ground drawn where it is not on (a hover or focus ground left on after a
  press, or the fold's backdrop) is a breach of the geometry census: found and removed there.

## The rest of the owner's list, and where it goes

- **Navigationally confusing places:** the geometry census and the rail first; then the gold's remaining loops (OR-8094,
  OR-8204) on the sprint and defects tracks.
- **Trivial combat:** the sprint track's OR-8129, after OR-8123's awards (OR-8261).
- **Variationless circumstances, story structure and depth:** content, after the loop holds: the reference game's
  situations from a varied repertoire (OR-310, OR-311), the expedition that changes the next (OR-8170), two or three
  adventures reachable from the town by a causal hook (OR-8125).
- **Coherence:** the consequence spine (every change told or declared, 0 unclassified since 12 December) and the Atlas
  census above.

## Order

1. The geometry census, measuring today's breaches (the first number is the list of composition errors).
2. The rail as one list (OR-8296), its breaches to zero.
3. The Atlas census, measuring; its breaches become defects for the defects track.
4. The template census, and pages moved onto the one grid, its count falling.
