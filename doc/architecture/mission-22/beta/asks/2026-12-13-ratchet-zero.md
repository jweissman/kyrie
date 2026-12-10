# The owner, 13 December (evening): the language blockers in the foreground, a ratchet-zero party, a tighter file limit, ratchets on each boundary's size

Verbatim:

> Sounds good, let's try to work these in the foreground if we can so we can unblock the maturity worker from broader
> improvements! It might also be fun to prep for a 'ratchet zero' party over the next few days. Just try to work as
> many open ratchets in the codebase as we can down to zero. Maybe even squeeze in some tightening of eslint rules --
> it would be very interesting to tighten sloc/JS file by 5 and just see where the core logic centers are, spend some
> time thinking about common patterns in the codebase and any frameworks (or indeed languages) we could extract -- or
> again just helpers/support classes/common methods or patterns that would lighten up our code footprint. It would
> even be interesting to have ratchets on sloc for each of the boundaries as defined.

## Rows

- OR-8479 (P2, requirement): the ratchet-zero party: every open ratchet listed with its value, its gap to zero and
  what zero would take, the cheap ones driven to zero first, each a commit; the party held over the next days.
- OR-8480 (P2, requirement): the file limit tightened by five (max-lines 380 to 375): the files that break it listed as
  where the core logic centres; each split along a seam the code already has, never to meet the number alone.
- OR-8481 (P3, research): the repeated patterns those files share (the obligations repeated, not the shapes), and the
  helpers, support classes, frameworks or language forms they suggest, written up before anything is extracted.
- OR-8482 (P2, requirement): a ratchet on the source lines of each architectural boundary (kyr-lang, the runtime, the
  player, the setting modules, web): each may only fall, read by the layers the import lint already knows.

The language blockers (OR-8067, OR-5201, OR-6503, OR-6504) are the lead's in the foreground; the helper takes the
ratchet census and the boundary ratchets.
