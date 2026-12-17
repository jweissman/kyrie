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
