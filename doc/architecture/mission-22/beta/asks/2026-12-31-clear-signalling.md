# Clear signalling (the owner, 31 December, afternoon)

What the owner wrote, with the two screens they pasted:

> Another thing for inner-loop agent might be better ways to report out status -- here's what `hs readiness` says for us
>
> ```
>
> hs health
>
>    ▀▀█    AILING  7 of 208 capabilities ready
>     ▀█    kyrie · thu, dec 31
>    ▀▀▀    ▅▁▅▅▅▅██████ last 12
>
>   🐞 defects      388 open
>   ✨ features     1666 open, 917 delivered
>   🧱 debt         none filed
>                   1530 numbers kept in files, so that they do not get worse
>   🧭 capabilities one thing the product can do, a line of its feature map
>                     2 urgent    a P0 or P1 defect is open in it: wayfinding
>                   situation-anatomy
>                   119 unstarted asked for, and none of it is built
>                    76 partial   some of what was asked of it is still open
>                     4 untested  all of it is built, but no test is tied to it, or
>                   how it did is not known
>                     7 ready     all that was asked of it is built, and no test it
>                   relies on is known to fail
>      more         hs readiness NAME opens a capability · or any word above
>   provider native: as accepted at 7b1a318169+dirty
>   (provider: the repository's own program that gives hs its items or checks)
>   726ms
>   (native: as of 7b1a318169+dirty, when hs verify last passed; its files have changed since)
>
> ```
>
> Some of this may be more clearly modelling where we are to `hs` but -- again we don't have to distort our process around it! However, I really could use some clear signalling. Our own `scripts/support health` somehow even worse and less clear:
>
> ```
>
> scripts/support health
> What moved over the last 12 nights, 2026-12-20 to 2026-12-31
>  Better
>   coin from the fifth outing: 87 to 191 (by 120%; last night 225 for 147)
>   sentences of two senses at once: 18 to 4 (by 78%; last night 7 for 4)
>   sentences of no sense: 210 to 58 (by 72%)
>   fights an hour where there are fights: 1.3 to 2.1 (by 62%)
>   a new life to its first frame, drawing the country: 2344 to 1402 (by 40%)
>   a leg of a journey, median: 25.1 to 17.8 (by 29%, 3.6 times its target)
>   a leg through the page, median: 58.3 to 42.5 (by 27%)
>   a decision, median: 27.2 to 20 (by 26%, 1.3 times its target)
>   kinds of creature below: 49 to 59 (by 20%)
>   moves to the first dungeon: 11 to 9 (by 18%; last night 5 for 12)
>   a new life to its first frame: 5307 to 4429 (by 17%, 4.4 times its target)
>   a turn with no journey, median: 99.2 to 88.4 (by 11%, 2.9 times its target)
>  Worse
>   crowded screens: 9 to 12 (by 33%; last night 12 for 8)
>   a turn with no journey, median, the slowest in twenty: 166 to 207 (by 25%)
>   a new life to its first frame, installing its modules: 1333 to 1658 (by 24%)
>   what a fight costs a new company (%): 21 to 16 (by 24%; last night 25 for 14)
>   fights an hour, delving: 3.9 to 3.1 (by 21%)
>   adventures entered in five outings: 9 to 7.5 (by 17%)
>   a life made ahead, to its first frame: 534 to 621 (by 16%, met)
>   after a first day's walk: 323 to 374 (by 16%)
>   moves that are errands and walking (%): 64 to 71.5 (by 12%)
>   (2 more did not move: scripts/support trend)
>
> Readiness for M22-beta's exit: 4 of 7 conditions met (57%). Structurally proved with criteria still unmet — Exit 4: Played quality, Exit 7: Independent acceptance.
> Gates read 31 Dec 08:38.
>
> The three tracks
>   Language: 7 of 7 gates met (gates.json, the registers).
>     Since 30 Dec 08:43: open rows, 175 to 185.
>   Expressivity: 5 of 20 probes ripe: Item state change; Three social approaches by fact and skill; Gather thoughts to a same-command inference; One-way waterfall and released cargo; A state-gated updraft exception (gates.json, the registers).
>     Since 30 Dec 08:43: nothing moved.
>   Maturity: 4 of 6 properties hold; not yet: Property 3: the player has an authoritative participation contract (waits on OR-10785); Property 4: clients determine no meaning (waits on OR-8714, OR-2801) (gates.json, the registers).
>     Since 30 Dec 08:43: open rows, 336 to 354.
>
> M22-beta's exit
>   Exit 1: Defect gate: met, 1 of 1.
>   Exit 2: Trust and integrity: met, 6 of 6.
>   Exit 3: Responsive play: not met, 3 of 13; blocked by OR-7850.
>   Exit 4: Played quality: not met, 5 of 6.
>   Exit 5: Authorial leverage: met, 5 of 5.
>   Exit 6: Portable platform: met, 3 of 3.
>   Exit 7: Independent acceptance: not met, 1 of 2.
>
> The language track
>   Gate 0: one action system and one attention lifecycle, the binding budget held: met, 3 of 3.
>   Gate 1: declaration identity: met, 1 of 1.
>   Gate 2: references bound authoritatively, and one inference from words deleted: met, 3 of 3.
>   Gate 3: phase views: met, 1 of 1.
>   Gate 4: once and done as committed-action receipts: met, 2 of 2.
>   Gate 5: the next form, by product pressure: met, 1 of 1.
>   Gate 6: one direct silver constructor: met, 1 of 1.
>
> The platform
>   Separation: layers, folders and packages: not met, 2 of 3.
>
> Content
>   The SRD, active: no target set.
>
> Also read: the owner's fun 3/10 · exit 6 of 7 proved, 0 accepted · 1.8 fights a game day · 597 new words in the second hour · longest life: mage 61 days (alive at the day cap), monk 61 days (alive at the day cap), ranger 61 days (alive at the day cap), thief 61 days (alive at the day cap), warrior 61 days (alive at the day cap), mystic 61 days (alive at the day cap).
>
> ```

Read the same hour. `scripts/support health` prints some sixty lines and says nowhere whether main or the last night is red.
And haystack calls 119 capabilities unstarted because of what Kyrie tells it: scripts/haystack-provider.ts hands over only the
proved scenarios that have an id of their own, 999 of 3,489. Of the 119, 65 have something proved. The ruling is DR-681.
