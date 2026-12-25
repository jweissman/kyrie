# A Hill Left Off: friction

## Creative intent
A hill has been scraped off the commote's walking-sheet, and the valley is losing hold of the people on it. The
interest is in the small evidence of an absence (a second cup, a spoon carved to nobody, nine strokes of a bell that
everyone stops for), and in the answer being neighbourly. Against the Ash's counting, being *known* by forty neighbours
is offered as a rival to being drawn. Story draft: story.md. Data: data/adventures/leftoff.

## What works
- The stile: three people, one fence, and a company who relay what each says to the other.
- Mending is by three different acts: a cup and a sister's name (Nest), a spoon and a private joke (Cai), a rope
  pulled at dusk (the chapel bell). Each opens something a later person reads (Nest then explains the rope).
- Five endings from facts the world keeps: hill_kept, by_heart, inked, counted, rubbed_out. Dunmore's choice
  (told the way, turned by the scarf and asked to lie, or turned and left to be honest) changes which.
- 14 journey tests cover every ending, the gates (stile, cord, cup) and the dusk-timed act.

## Passing is not satisfying
verify is green; reach explores 31/36 topics and ends by counted only. No human has played it. The prose lint gives
about 120 advice lines I did not clear (clause chains, "think", "somebody"); I read it aloud once and cut nothing.
The browser preview served (HTTP 200) but I did not look at pages at 1280 or 390.

## Incomplete
- Dunmore's choices after he sees the hill have no dialogue beyond the two acts; Hettie has no line when he does.
- Cai and Hettie reunite in prose but nobody moves: no one crosses the stile.
- The forgetting does not worsen through the days; the clock only gates dusk and the bounds.
- Not registered in data/adventures/countries.json or scenarios (global registries, left alone), so it is reachable
  only by its campaign. The world events (hill kept, counted) are local facts; imbar events.kyr has no hook for them.
- No Deem variation. I tried to find a way to vary the valley's absences by seed and found that tables and templates
  are wired for situations and generated worlds (module.json "generation"), not for an authored scene.

## Authoring difficulties
- A scene Topic cannot take a check; I used SITUATION acts with OTHERWISE. Fine, but the split is not obvious.
- A trailing "---" at the end of a .scene is a parse error, with the line number of the empty line after it.
- Entity names collide silently with shared-rule parameters (lost) and only fail at load.
- "Wait until dusk" does not exist; the dusk-timed act relies on =until in tests and on the player waiting.
- Passage kind "path" ending indoors warns; a door is the answer, but that is guessed.

## Proposed Kyr/Deem improvements
- Topic-level check syntax in scenes.
- A dusk/dawn query and "Wait until dusk" in the shared rules.
- A way to give a module a seeded variation table without a situation wrapper.
- A canon hook for authored consequences, so Aberdoon's fate could be read by other countries.
