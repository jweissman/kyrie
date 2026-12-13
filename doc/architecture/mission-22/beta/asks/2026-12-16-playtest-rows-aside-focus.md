# The owner's play, 16 December: rows past the four, the game menu as an aside, focus's own page

Verbatim ("Just playtesting notes, you don't need to act on these now but try to capture them"):

> The biggest UX violation so far is still menu action item buttons beyond the four. In some resting scenes in addition
> to the four actions there's also "More..." and then sometimes it will walk through each of the lenses ("Ways...",
> "People..." etc). Galling because the lenses should just _be_ the way to prioritize/focus on those elements. But also
> -- it feels like it should be possible to enforce that nothing else is interactive on the page beyond
>
> What if the 'game' hamburger was actually a genuine hamburger and unfolded an aside? But what's in the aside? Some big
> circular image of your character, maybe a quick run-down of certain things, although it's new real estate and we
> should try to be creative -- something you might actually leave open during games if it's compelling and reactive
> and genuinely informative enough. Although note it still needs to include the existing options and retirement items
> etc. Anything but a modal here I think
>
> Still seeing violations of "one resting-scene" requirement with focus taking me out (looking at cards in this case).
> I'm not necessarily opposed to a different kind of frame for focus, or some experiment there but -- we should compact
> it back for now and try for simplification before we differentiate again. The engine itself should be able to manage
> focus for riddles and things like that. Why do we draw a different page template? Does the engine hint that we're in
> focus and we draw something differently? In general it seems like we should only draw a single template and let the
> engine fill it in, or at least hint between a few stable layouts. It would even be nice to have a ratchet for
> 'one-off pages' that can only go down

## Filed

- OR-8098 (progress): rows past the four again, lens-walking rows ("Ways…", "People…") beside More….
- OR-8667: nothing interactive on the page but the four rows and the frame's own controls, enforced by a census.
- OR-8668: the game menu unfolds an aside (character, a reactive run-down, Options and retirement), never a modal.
- OR-8669: focus (looking at cards) draws a page template of its own; compacted back into the one frame.
- OR-8670: a ratchet on one-off page templates, only falling.
