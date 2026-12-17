# An external design review of the contact sheets (the owner, 24 December)

The owner: "Grain of salt since external but here's a design review that may have some valuable things for us to take
into the register (not to disrupt your current flow on compactification or cheapening tests) --" Verbatim:

> ### What’s Working Well
> - **Strong tonal split between modes:** Near-black “book/desk” UI for creation, inventory, and menus (`01–18`, `28–29`) vs. warm oil-painting landscapes (`19–27`, `36–37`) and half-screen painted portraits (`30–32`). That creates a clear mental model: *introspection/book* vs. *world/people*.
> - **Portrait conversation layout (`30–32`):** The left-half painted portrait + right-side clean text block is the strongest composition in the set. High emotional anchor, generous negative space, very readable.
> - **Thematic motifs:** The parchment encyclopedia (`04`), zodiac/sigil grid (`09`), gold medallions (`12`), card spread (`16`), and “lenses unfolding from a diamond” give the UI a distinct diegetic identity.
> - **Consistent split grammar:** Top-left status/anchor, right-side contextual narrative/choices gives the whole game a recognizable rhythm.
>
> ---
>
> ### Key Areas for Improvement
>
> #### 1. Huge Center Void & Eye-Travel Fatigue (`05–18`, `28–29`)
> - On 1920×1440, most creation screens hug the far-left edge and place the contextual panel/card on the upper-right, leaving a massive black gap in the middle.
> - When the user clicks an item/list entry on the left (`06`, `09`, `12`, `13`, `14`), their eye has to ping-pong ~800–1000px across the screen to read the description on the right.
> - **Fix:** Constrain the main workspace to a narrower max-width container, or dock the detail/choice panel closer to the active left column. Use the extra width for a subtle ambient backdrop or persistent progress rail rather than dead black space.
>
> #### 2. Visual Monotony Across the 14-Step Creation Flow (`05–18`)
> - `05–18` are nearly indistinguishable at thumbnail scale: dark bg, tiny top-left heading, muted text/grid left, small dark box right. Only `09 sign`, `12 calling`, and `16 card` have strong visual silhouettes.
> - A 14-step creation sequence risks feeling like filling out a long dark form.
> - **Fix:** 
>   - Add a persistent **step/progress indicator** (e.g., Roman numerals, chapter dots, or a vertical rail) so players know how far along they are and can jump back.
>   - Introduce editorial/typographic variety: larger serif display headings, illuminated initials, subtle ink/parchment textures, or larger symbolic artwork on `11 standing`, `13 specialty`, `15 perk`, `17 name`.
>
> #### 3. Contrast & Glare Jumps
> - **`04 encyclopedia`:** Full-bleed bright cream parchment immediately after near-black `01–03` is a harsh luminance flashbang. Tone it to warmer aged vellum, add a soft vignette/margin, or frame it as a book page resting in a dim environment.
> - **Exploration overlays (`19–27`, `36–37`):** The top-right narrative/choice box sits directly over bright sky/foliage/bridge arches. Even with a dark translucent backing, stacked sub-cards + bright background behind can hurt small-text legibility.
> - **`28–29 pack/character`:** Dense dark-on-dark stat tables look very dim; muted gray labels on near-black need higher value separation and clearer section headers.
>
> #### 4. Narrative/Choice Box Density (`19–27`, `36–37`)
> - The top-right box often stacks 4–6 dark horizontal bars/paragraphs of similar visual weight (`19`, `21`, `36`). It reads as “box-in-box” clutter rather than clear narrative vs. action hierarchy.
> - **`26 look-lens`:** The box suddenly expands into a huge full-height right column. It breaks the compact top-right card rhythm and becomes a dense wall of text with weak margins.
> - **Fix:** Differentiate **body prose** (borderless or unified parchment/ink panel) from **interactive choices** (distinct buttons pinned below with clear hover/focus states). Cap modal/lens text height with a clean scroll/pagination cue instead of stretching to near full-screen height.
>
> #### 5. The Bottom-Right “Diamond” Control (`19–27`, `36–37`)
> - The small pill/diamond at bottom-right (presumably Go / Look / Wait lens switcher) is tiny at 1920×1440 and floats over busy painting details (water, dock posts, foliage).
> - If this is the primary interaction verb, it has low discoverability and contrast.
> - **Fix:** Give active lens/verb stronger typographic/icon presence, a subtle dark scrim behind it, and clearer state change when unfolding (`24 lenses`).
>
> #### 6. Inventory/Pack & Combat Scanability (`28–29`, `33–34`, `38–39`)
> - **`28–29`:** Needs stronger grid alignment, category tabs/headers, and larger item/stat typography so rows don’t blur together.
> - **`33–34`, `38–39`:** Left-side party stack (tiny yellow square icons + bars) against dark stone backgrounds makes active turn / HP / target state hard to parse at a glance. Increase active-state contrast (bright border/glow or larger portrait chip for active actor) and clarify whose turn it is vs. the right-hand log.
> - **`35 after-fight`:** Very empty/sparse compared to combat density; fine as a breather, but ensure clear “continue/rest” focal CTA.
>
> #### 7. Navigation & Edge Cases
> - `37 missed-page-turned` notes *“‘Back’ could not be reached”*—make sure modal/book/creation screens always keep a persistent, predictable Back/Close affordance (Esc/right-click + visible button) so users never get trapped in a sub-page.
> - `04 encyclopedia` opened from title rail needs an obvious return-to-title affordance framed against the bright page.
>
> ---
>
> ### Quick Priority Checklist
> 1. **Narrow the split-screen gap** or add a progress rail in `05–18`.
> 2. **Tame the luminance jump** on `04` and improve backing scrim on right-hand narrative cards over bright landscapes.
> 3. **Restructure the top-right narrative box** so prose and choices don’t read as 5 identical stacked rectangles; fix `26 look-lens` height.
> 4. **Elevate the bottom-right lens/diamond affordance** so verbs feel tactile and legible.
> 5. **Add visual/typographic variety & progress cues** to the 14-step creation flow.

## The lead's triage

Read against the standing rulings (AGENTS.md, "Design and experience") and the register, and checked on the sheets
the reviewer read: the nightly's desk sheet at 1920x1440 (the scheduled contact-sheets run 50021327905 of 17 December,
desk/), its numbers the reviewer's, with the 1280x800 sheets of run 50027036601 beside them. Every image cited was
looked at. The desk sheet measures one line below AA in all its 39 pages (a fight's blow at its end, 4.38:1, OR-8444).

| Point | Class | Row | Reason |
|---|---|---|---|
| Working well (tonal split, the portrait page, motifs, the split grammar) | noted | none | Praise; nothing to file |
| 1. The centre void and eye travel in creation at 1920 (05–18) | already filed | OR-8446 (touched) | The frame does not grow with a large desk; creation's question left and rows right, some 500 px of black between |
| 1. Use the width for a backdrop or a progress rail | already built | OR-8369 | Creation already has its sky and embers behind, and its phases (who, standing, calling, before, name, set out) over the title |
| 2. Creation's steps alike at a glance (05–18) | new | OR-9800 | The owner's own direction (2 December): an instrument on every page of creation; the standings' emblems (OR-8121) a part |
| 2. A step or progress indicator, and jumping back | already built; filed | OR-8369, OR-8427 (touched) | The phases are drawn on every step (test/features/interface/creation-phases.pin); going back to any step is OR-8427's changeable details |
| 2. Illuminated initials, parchment and ink textures in creation | declined | none | "words never in a hue … but in the books"; "Westernesse is dark glass throughout … parchment is a trap against it" |
| 2. Larger symbolic art on standing, specialty, perk and name; larger display headings | new (merged) | OR-9800 | One problem with the step's sameness: each page's character from its instrument; the heading's type is the lead's call within it (no ruling forbids it, so not declined) |
| 3. The encyclopedia's bright page after the dark title (04) | declined | none | "the encyclopedia is its own light application, organic parchment set once for all its pages, never a parchment slab on the glass"; it opens in a tab of its own (the owner, 14 December), so it is not a jump within one page |
| 3. A vignette, or the page framed resting in a dim room (04) | declined | none | The same ruling: never a parchment slab on the glass |
| 3. Plates of words over bright paintings (19–27, 36–37) | already filed | OR-8682 (touched) | Measured: no line below AA on those pages at 1920; the plate is near-opaque. One plate for all is OR-8682's |
| 3. The pack and the character page dim (28–29) | already filed | OR-8681 (touched) | Measured: every line AA at 1920; their size and warmth remain OR-8681's |
| 4. The told plate and the rows read as one stack of boxes (19, 21, 36) | already filed | OR-8682, OR-8683 (touched) | The rows already stand apart below the plate (sans, left mark, their own ground); their states plainer is OR-8683. Borderless prose over a painting is refused: "Transparency is used very sparingly, never where it makes words unreadable" |
| 4. The look lens a full-height wall, cut (26) | already filed | OR-1686 (touched) | A defect: the look's fifteen paragraphs run the plate down the window and cut its last line in half above the row, at 1920 and 1280 |
| 4. Cap a lens's height with a scroll or page cue | already filed | OR-1686, OR-9680 | OR-1686's acceptance (read whole, or the frame says there is more); the rows held in one place is OR-9680 |
| 5. The diamond small, low in presence; give it a scrim and stronger type (19–27, 36–37) | declined | none | "Every lens is out from the start, folded behind a mostly transparent diamond"; the diamond "is still"; the doctrine's "quiet, stable, game-native interface". The rail is not the verb: the four rows are. Its scrim exists (a dark pill under the marks) |
| 5. A clearer state when the lenses unfold (24) | already built | OR-7503, OR-9216 | A lens on is ringed and barred; one lens on at a time |
| 6. The pack's grid, sections and larger type (28–29) | already filed | OR-8373 (touched), OR-8681 | The character page as a hero screen, in clear sections, never scrolled |
| 6. Category tabs on the pack | declined | none | "The page invents no controls"; "At most four menu action items on a page" |
| 6. Its last lines cut at the foot (28–29, seen in checking) | new | OR-9801 | A defect: at 1920 the aim's last line cut in half, at 1280 the carried plates cut, with no sign of more |
| 6. Whose turn, HP and target hard to read in a fight (33–34, 38–39) | already filed | OR-8686 (touched) | The acting one's only sign is a thin tick at its bar's end; a glow is not taken (nothing flashes; a border will do) |
| 6. The page after a fight empty (35) | already filed | OR-8684 (touched) | Its two acts are there (begin again, back to the title); a bright filled call to action was refused on 13 December |
| 7. "'Back' could not be reached" (37) | new | OR-9802 | Not a softlock: the caption of a shot the camera missed. The rail walk presses a More… the causeway's first page no longer has, and loses every later step |
| 7. A persistent Back or Close on every page | declined as asked; already held | OR-8724 | "Back is the fourth, where there is somewhere to go back to", never a mark of its own on the rail (the owner, 18 December); creation keeps its back arrow, the books "← The game", the character page its way back to the place (seen on 06, 04, 28) |
| 7. A way back to the title from the encyclopedia (04) | already built | OR-8680 | "← The game" stands top left of the books (seen on 04); OR-8680 closed 17 December |
| Checklist 1. Narrow the gap or add a progress rail | already filed; built | OR-8446; OR-8369 | As 1 |
| Checklist 2. Tame the encyclopedia; scrim the plates | declined; already filed | none; OR-8682 | As 3 |
| Checklist 3. Prose apart from choices; the look lens's height | already filed | OR-8682, OR-8683, OR-1686 | As 4 |
| Checklist 4. Raise the diamond | declined | none | As 5 |
| Checklist 5. Variety and progress cues in creation | new; built | OR-9800; OR-8369 | As 2 |
