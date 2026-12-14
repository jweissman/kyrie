# The owner, 17 December (r3's close): massive reduction, and kyr-cli

Verbatim, after reading `bin/kyrie stats`:

> Just looking at `kyrie stats`. There's half a million lines of dialogue and it feels like no one says anything. Some tiny thoughts:
> - It would be interesting to lift `bin/kyrie` into a `kyr-cli` package -- downstream of most things so presumably not breaking any arrows. Ideally it's parallel in capabilities to `kyr-api` and `kyr-stdio` for service and mcp offerings; ie derived from some central map of powers that kyr has. This could be useful for authors potentially, ie if they can get feedback from a warm mcp versus slow literal commands, that already has their scenario going -- we should optimize for the the hot case
> - At this point I think our goal should become massive reduction -- this doesn't need to be cuts. If anything depth and sustained action are part of our problem. One of the most damning stats from the perspective of dramatic form is -- `acts per place                                                  1.0` -- there's no unity of place whatsoever (although 'place' is fluid; arguably under compactification everything _is_ in one place but ofc it hardly feels that way and it seems like most of our 40+ adventures are not really accessible, which raises the question of why they're present at all?) -- simplifying the prose is part of this, reducing pointless asides and meandering, making sure every shred of dialogue methodically advances the plot or character or both. In any case we should leave the adventure suite looking exemplary, transparent, reasonable and usable if we can so that we can invite adventure-writers back in. It feels very "full" now -- we should consider decomposing the worst 20% of adventures into independent missions or reusable scenarios/characters of different kinds (perhaps there's a cast of characters the world assembler can place if it needs an extra figure somewhere, although that seems likely to lead to very random placements of interesting figures). It feels like a big piece of the remaining work is "writing" but we have to be thoughtful since human authoring can't really come until Studio is online and that feels months away

## The corpus as `bin/kyrie stats` read it that day

- 61 adventures, 16 situations, 5 kits.
- 21,159 texts and 1,165,193 words: prose 605,862, dialogue 559,331 (dialogue to prose 0.92). The tool's own target is
  under 10,000 texts and 1,000,000 words.
- 2,867 places and 2,752 acts: **1.0 acts a place**.
- 1,201 acts and topics inert (12.7%: nothing reads them). 2,105 texts said word for word again. 84 hours to read it
  all once.
- Three adventures (book-of-faces 177k, gosses-company 81k, quittance 71k) hold 28% of the words. Under
  compactification no adventure is placed in the reference hex (OR-8125: 0 of 59 on 9 December).

## The lead's reading and calls

**Reduction is the World stream's direction from now** (OR-8698), measured, not felt. The measures exist already:
acts a place, words, inert share, texts repeated. Each becomes a ratchet that only falls (acts a place only rises),
moved by the world, never by the band. Reduction is decomposition, as the owner ruled on 26 November ("prune by
decomposing a story into reusable situations and kits, not by deleting it"):
- **Triage first, read-only:** every adventure classed as kept (reachable from the reference loop, or the flagship's
  material), decomposed, or shelved. The worst fifth is ranked by reachability (no life enters it), inert share and
  words per act. It is decomposed into missions, situations and kits, with its people kept as cast.
- **Shelved is not deleted:** an adventure neither reachable nor decomposed yet is installed nowhere and kept in its
  folder with its notes. It costs nothing at start (lazy activation, step 5 of the hand-over) and nothing in the census.
- **Unity of place:** the "kept" class is tightened toward several acts a place: fewer places, each holding a
  situation that changes as it is returned to. That is compactification's "one place, many entries, depth within it",
  applied inside each adventure.
- **Dialogue that does something:** a topic that changes nothing the world or the character keeps is inert by the
  census already. Each kept line advances plot or character, or goes. "The axe" (≤ 3 sentences a turn, no asides)
  applies to the corpus as it does to the first hour.

**The cast** (OR-8699), the owner's worry included: no figure placed at random. A cast member carries the roles and
hooks it can fill (keeper, witness, rival, the one who knows). The assembler places one only where a situation or
feature asks that role (OR-8127's feature → keeper → hook), and the census counts every placement's reason.

**Writing before Studio:** the reduction is done by the machine instruments that exist (the stats, the inert census,
the prose ratchets, the adventure specs). One adventure is made exemplary first, the oubliette's (OR-8097), as the
model a writer is invited back to. Agents apply that model one adventure at a time, each read aloud before it lands.
Human authoring waits for Studio (OR-8136), as the owner says.

**kyr-cli** (OR-8697): agreed, as a direction behind the player contract. One map of Kyr's powers (inspect, why, lint,
stats, replay, play a command, read a page): each power a name, its arguments and its result. The CLI, the stdio/MCP
server and the API are derived from it, never written three times. The hot case is first: a warm session already
holding the author's scenario answers in milliseconds, and the CLI is a thin client of it where one runs. It is
downstream of the player package, so it lands after OR-8696's coordinator gives the powers one contract to call.
Packages are made from proved protocols, not by moving directories (the fourth review).

**Order:** none of this displaces the Instruments order in the hand-over. The triage and the ratchets are the World
stream's first rows, beside it. kyr-cli follows OR-8696.
