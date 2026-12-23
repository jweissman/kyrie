# What changed in the language's contract

One line for each version of the package's public surface (exports.json, held by test/public-exports), newest first. A
minor version took something away or changed it; a patch only added.

- 0.6.1: a staging's role may be bound to a variable of its `when`, and is whoever or whatever that condition finds as the story comes into the world (`guest bound to ?who`; `StagingSpec.found`), refused where the condition does not find it or finds it as another type.
- 0.6.0: an act may make a place, a way or a thing, in the declarations a module makes them by (`Make { Place shelter "a lean-to" is room within site. … }` in On success, On failure or On discuss; `Making`, `Change.makes`, read by `Makings` and brought in by `WorldMade` as the change is applied); people are not made in play yet.
- 0.5.2: what is said to someone (`with X`, `Speaker X`, a Speaker the act binds) is offered only while they are awake, and an act or a topic said to someone its own condition has asleep is refused ("… is said to X asleep, who cannot hear it"): what is done to a sleeper is `before X`. Every export is as it was.
- 0.5.1: who and what comes into a world in play comes as a value (`World.introduce(entities, changes)`, refused whole where an id is taken, a kind or a place is none, or a fact names what is not there), and a delta says them (`WorldDelta.introduced`, `World.introduced(from)`); a definition may list its kinds (`WorldDefinition.kinds`).
- 0.5.0: a World is of a definition (`WorldDefinition`: who and what there is, the relations and measures, the queries, who is seen only by some), which a `Module` extends and one made of plain values serves as well; `World<D>` is of the definition given it, `World` unsaid of a Module, as before.
- 0.4.1: what is put once and only teaches can be put again whatever its words (`once only` where it never is), named `…, again` where its label is no `Ask … about`; a scene's line is said by whoever is in view where its speaker's word names two of the cast, and no one is tagged by a title alone.
- 0.4.0: a conclusion drawn from what is known is an act of the player's (`Inference drain from clay and tide "…" says "…"`; `InferenceSpec`, the semantic kind `inference`).
- 0.3.5: a person's entity says who they are apart from their name (`Entity.role`, and `role` of each of `Entity.roles`), and a land's chart the ground each of its sites stands on (`LandChart.grounds`).
- 0.3.4: a staging may say when it comes into the world (`Stage … at green when been(party, green)`; `StagingSpec.when`, kept as a Query, `Stagings.begins`).
- 0.3.3: a staging's role may be bound to a condition (`due bound to at(party, hall)`; `StagingSpec.conditions`) or left to its situation's default (`SituationRoles.optional`), a role named as the shared rules' own is found where it is declared (`StagingRoles.misdeclared`), and a string may say what someone is (`{calling guest}`).
- 0.3.2: a world's delta may name the installations that came into the world with it (`WorldDelta.installed`).
- 0.3.1: a Situation may say what is left when it is done with its core unresolved, and what that leads toward (`Left "…" toward …`; `left:` in a scene's Stakes).
- 0.3.0: an effect may dispel, and may name the Hit Dice, the condition or the alignment it falls on (the SRD's spells of 28 December).
- 0.2.0: the entry names each export (a file's `export` is no longer public by itself), and 18 that nothing outside the package used, nor any type in use named, are the package's own: AdventureSpecs, BoundVerbs, FactLineage, ForkedMap, KeptFiles, KyrD20, KyrRest, Line, PartyMemberType, PartyName, PartyNames, PartyUnbound, PartyUse, Resource, SharedFacts, SymbolReferences, WorldPlacing, sections.
- 0.1.0: the package as it stood on 28 December, its entry re-exporting 345 names.
