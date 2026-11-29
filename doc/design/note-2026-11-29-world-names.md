# What a world's names come out as (29 November)

The owner, 29 November, night: "I feel like I keep getting worlds that aren't simply Common names". This note is
lizardfolk-1129's census of what the names are, and why.

## The census

Twelve seeds (s0, a1, iscoed, kite, w, b2–h8), every country of each within three cells of the first (336 countries),
drawn by `WorldAssembler.region` after Vyrmál came in (the lizardfolk's marsh countries among them). The script was
the builder's own, in its scratchpad. Before Vyrmál, the same 336 drew byte for byte the same names on the old
`languages` pin (b6e78c3) and the new one (f0456fa): digest 6095a39b… both times.

| What is named | In Common | In a tongue |
|---|---:|---|
| Countries | 186 (the human ones) | 76 dwarf and 18 elf in English (their tongue lacks the words), 24 Quenya, 20 Khuzdul, 12 Vyrmál |
| Settlements | 909 | 366 Khuzdul, 195 Quenya, 137 Westron, 73 Vyrmál |
| Land (river, lake, wood, pass, peak) | 720 | 419 Khuzdul, 163 Quenya, 38 Vyrmál |
| Sites (ruins, barrows, towers, shrines, caves…) | **none** | 2,486 Aenean, 672 Westron |

Of the first countries, where a life begins: four human forests (the reference game's), two human marshes, three human
mountains, two dwarf mountains and a dwarf frost.

## What the owner is seeing

1. **Every site is in an old tongue, even in the heartland.** 3,158 sites, and none is named in Common. A human
   country's towns are plain (Millford, Redburgh), but the places a company goes to are Aenean (Frigiduscollis,
   Achiltur, Albusfons) or Westron (Stānweard, Wanncnyll). These sites are most of the names on a country's map, and the
   most often said. Only the starting country's old places are first called by their meaning in Common (the Cold
   Barrow: OldPlaces).
2. **A third of all countries are not human.** Dwarf countries are 29% of them. Their towns and their land are in
   Khuzdul (Selakom, Khafhayadkom), and one dwarf country in five is named in English, as Khuzdul and Quenya lack the
   country's affixes (fells, carr, wold).
3. **Westron is not Common.** A heartland town founded round the makers' work keeps its Westron name. Old English
   spelling (Ísenfeallan, Hrīmgwynt) reads as a foreign tongue to anyone but a philologist.

So "simply Common names" holds for the towns of human countries alone. Everywhere else a world reads as a mix of
tongues: a site anywhere, every town of another people, and the land of every non-human country.

## The name chain, from each tongue's generated names

The owner asks for "a mix of generative and then Markov from the corpus". `TongueNames.places` teaches a chain
(NameChain) every name a tongue's dictionary says for what a country's places are drawn to mean. A settlement of the
tongue may then take a new name in that manner, apart from every name given in the country, one time in three
(tongue-names.json's `places`). Words the dictionary passes through untranslated are never drawn (no "Moss"). This is
built for Vyrmál alone. Every other tongue is named as it was, so no world the owner knows changes but where a
lizardfolk or kobold settlement stands. Turning it on for Khuzdul or Quenya is one number in the data. It is left for
the owner to hear first (OR-2625).

## Recommendations

- **Sites in the heartland in Common, by meaning:** the Cold Barrow, the Black Tower, everywhere in a human country, as
  the starting country's old places are first called. The old name is kept as what the place was called once, told
  when it is learnt. This is the largest lever on "not simply Common".
- **The languages project's words for the region affixes** (fells, carr, wold, reach, waste), so that no country
  falls back to English. Vyrmál lacked carr; Kyrie stands a fen in for it until the project gives its own
  (tongue-names.json's `stands`).
- **The chain for the other tongues**, once the owner has heard Vyrmál's.
