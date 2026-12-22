# The engine's reads of words: a census (OR-9547)

The owner's architecture review of 24 December (asks/2026-12-24-arch-review.md, §4): "The page reads no semantic
meaning from words now. The engine still has roughly 25 suspected cases, and OR-9547 does not yet have its required
complete census. First build that census and classify each match." This is that census, taken on commanded-1224 (24
December), with one family moved as a sample. Nothing else is migrated yet.

## How it is taken

`bun scripts/engine-word-reads.ts` reads every line of src/presentation, src/narrative, src/frame and src/ui with the
page's census's own patterns (test/small/text-inference-ratchet: a regex or a startsWith, endsWith, includes, match,
search or indexOf over a label, a name, a text, a note and the like; and a startsWith or a pattern over an id, a
command or a choice), and names each match by its file and its own text (never its line number) in
scripts/engine-word-families.ts, with its family and why. test/small/engine-word-reads holds that every match is named,
that every name still matches a read, and that the semantic reads only fall (ratchets.json's
`engine-word-reads.semantic`, written by `bun scripts/ratchets.ts update`). `--list` prints every read with its class;
`--doc` prints the tables below.

The classes, as the review gives them, and two named outside them:

- **semantic**: something of play decided from words, a name or an id's spelling, where the layer that knows it could
  say it in a field. These are the reads to migrate, family by family.
- **formatting**: grammatical formatting only (an article, a case, a stop, agreement; the engine's own words cut or
  joined for saying). Nothing of play is decided by it.
- **diagnostics**: deliberately about words (the voice tables' review, the prose lint, whether words are readable).
- **catalog**: a domain's classification by its own catalog's or data's words, read where that catalog is the
  authority (an emblem by a thing's word, the scene kinds' words, a view's fit by its rule's pattern).
- **protocol** (outside the four): the engine's own grammar of requests and row ids (travel:, follow:, focus:, view:,
  a row under its way's id), read in the layer that writes it. They are representational coupling of the kind
  OR-9505 retires for the world's changes, not meaning read from words; ChoiceIds is their one reader on the page's
  side (OR-5200).
- **query** (outside the four): no read of words at all; the census's patterns catch them by shape (a world query by
  a relation's name, `world.test(ModuleWriter.call(...))`; a list of ids asked whether it holds one).

The lead's reading of 19 December (OR-5201's status) had found "about 25 decide something from words". The whole
census finds 82 semantic reads before the sample (77 after it): the lead's 25 were the reads of words proper; the
census also counts, as semantic, an act's kind read from its command's spelling (29) and a kind read from an id's
naming convention (32), which decide play from spelling exactly as a label read does.

## The sample: a value read back from words the engine made (own-words-back, 4 reads, emptied)

Each now reads the value itself, the deleted reading kept in test/small/engine-word-reads as the oracle the new one
is held equal to:

- a harm that grows with the caster's level, read from its words' "per" and "to" (BattleLines.harmOf): now
  `MechanicsText.scales(amount)`, from the amount's expression, equal over every damage amount of every ability
  (`Content.abilities`);
- a check whose failure is a fight, led only where its row said "· sure" or "· likely" (ChoiceFight.risky): now the
  odds themselves, `ChoiceWording.of(campaign, action)`, given to the grouping (`GroupingContext.odds`), equal over
  every odds, failed or not;
- a purchase's comparison read back from its label's "· better than your …" (TradeQuestion.ware): now `Act.versus` and
  `Choice.versus`, set where the label is worded (`PurchaseCompare.of`);
- a shelf's count read back from its note's "×n", and the twin found by its note's "for sale" (ScreenModel.stack):
  now counted as the rows are stacked (WaresStacked); the "for sale" read went with it (row-by-label, 5 -> 4).

## What the semantic families want

- **act-by-spelling** (29, 20 since delta-1224): the row's own `does` (the act's schema, already on Act) or a typed role, where a reader
  matches `/^sell_/`, `go(`, `talk_to(`, `bind_wounds(`, `field_spell(` and the like on a command. The largest and the
  most mechanical; the next to take.
- **kind-by-name** (32): a kind declared where it is made: the installation that owns an objective or an
  observation (`origin__`, `standing__`, `<module>__`), a news act (`_beyond_told_`, generated: data's), a place's
  role (inn, shrine: a role in Kyr, the language's), a spell of light (the catalog's), a level that rises.
- **speech-by-words** (6), **lines-by-words** (3): typed narration, OR-5203.
- **name-in-words** (3): a line's subjects carried with it.
- **row-by-label** (4): the row's own kind (SceneModel's said words, Buy from, Wait).

## The second: act-by-spelling where the act's kind is on the row (delta-1224, 9 reads, 29 -> 20)

An act's kind read from its command's spelling (`command.startsWith('talk_to(')`) now reads the row's own kind, its
action's schema (`Act.does`, `Choice.does`: ChoiceGrouping.withheld sets it from `row.action.schema`), with its
command still required where the spelling had required one (an act that cannot be done now has no command): a recruit
asked (CharacterSheet.asks), a light lit (ChoiceList: light_item, use_item, light_lamp), a band drawn out or a going
reckoned (Marks.dreaded and meets), a wound bound (Tending.binds), a way in (Affordances.inward) and a talk led within
(Doable). The two readings agree on every command the golden walk offers (413 commands, 120 of these kinds: go 73,
talk_to 42, recruit 2, light_item 3, among them), probed by wrapping ChoiceGrouping.withheld over the walk. Left
in the family: the reads on a Candidate (Promotion's, AimCare's, PileLead's, HeldLead's), which carries no kind yet;
the reads that take an act's argument from its command (put_in's box, bind_wounds' recipient, field_spell's
technique, a go's destination: wanting the typed role, Act.targets by name); the schema families read by a prefix
(sell_, look_closely, change_thing: wanting a kind the rules declare); and VoiceContext's bark cause by an action's
name.

## The third: what an act is done to, by its parameters' names (structure-1226, 13 reads, 20 -> 7)

A row now carries its action's bindings by parameter name (`Act.binds`, set by ChoiceGrouping.withheld from
`row.action.bindings`, carried onto Promotion's candidates and Offers' rows with `does`), so a reader asks for
`binds.fallen_one`, `binds.box` or `binds.technique` where it had cut them out of the command's spelling. Moved: a
wound bound's recipient (Tending), a field spell's caster, technique and recipient (Wards, Illumination), a box's acts
(Doable.boxed), a pile to take (PileLead), a rest with nothing to eat (AimCare), a dawn's wait (AimContinuity), a look
that is no meeting (Affordances.wonder), a talk's step (HeldLead), an authored change (Promotion), and a sale known by
its buyer, a typed role, not by `sell_` (Affordances' talk never led for a sale; AimLeads' coin by an action with a
buyer among its parameters), and a way sensed toward a companion by its exit's destination (Grounds). Semantic
68 -> 55, act-by-spelling 20 -> 7. Left: a sale read from an opener's leaf command (Promotion.inside), the map's go(
and travel: (MapRows: Doable's rows carry their command as does), and the bark's cause by its action's name
(VoiceContext, wanting the cause inferred from what the action does).

## The census

| class | reads |
|---|---|
| semantic | 39 |
| formatting | 52 |
| diagnostics | 17 |
| catalog | 7 |
| protocol | 67 |
| query | 33 |

### semantic: name-in-words (3)

whether words name someone, by a name found in them (Acquainted, GroundRules, Telling): wants the line's subjects carried with it

- src/presentation/acquainted.ts:26: `&& new RegExp('\\b${w}\\b').test(words));`
- src/presentation/ground-rules.ts:157: `const k = first.length > 2 ? this.view(at).knowledge.find(x => named.test(x.text)) : undefined;`
- src/narrative/telling.ts:215: `return !!name && (said.includes(name) || (/^[A-Z]\w{2,}$/.test(first) && new RegExp('\\b${first}\\b').test(sai`

### semantic: kind-by-name (29)

a kind read from a name or an id's naming convention (an installed relation's <module>__, origin__, standing__, __opens, __shut, _traveller, a numbered band member, a tract's id, an epithet after a comma, inn and shrine, a spell of light, a level that rises): wants the kind declared where it is made

- src/presentation/atmosphere.ts:45: `const wind = sky !== 'under' && Atmospheres.windy.test(said);`
- src/presentation/charge.ts:36: `const first = (screen.aims ?? []).filter(a => a.id.includes('__')).map(a => a.id.split('__')[0]!)`
- src/presentation/charge.ts:46: `|| !(screen.observed.some(o => o.id.startsWith('${Charge.origin}__')) || opening);`
- src/presentation/known-country.ts:129: `if (!names) { names = relations.filter(r => r.name.endsWith('__${end}')).map(r => r.name); had.by.set(end, nam`
- src/presentation/map-rows.ts:39: `return !!tracts && screen.place.id.startsWith(tracts) && /^\d+$/.test(screen.place.id.slice(tracts.length));`
- src/presentation/moods.ts:35: `if (/inn\b|tavern|taproom|alehouse/.test(words)) { return people.some(p => p.kind === 'person') ? 'inn' : 'hea`
- src/presentation/moods.ts:36: `if (/shrine|temple|chapel|church|sanctuary/.test(words)) { return 'shrine'; }`
- src/presentation/narrator.ts:200: `&& !(/__shut$/.test(o.id) && seenBefore.has(o.id)) && !altered.includes(o)), opening);`
- src/presentation/narrator.ts:300: `const from = runs && line.id.includes('__') ? line.id.split('__')[0]! : '';`
- src/presentation/player-view.ts:328: `private static own(id: string): number { return /^origin__/.test(id) ? 0 : 1; }`
- src/presentation/prologue.ts:79: `const why = (campaign.module.observations ?? []).find(o => o.id.startsWith('origin__') && o.id !== this.arriva`
- src/presentation/prologue.ts:115: `if (a.command && !a.disabled && a.does?.startsWith(own) && !into.some(c => c.command === a.command)) {`
- src/presentation/site-scale.ts:43: `if (e.space!.kind === 'level') { size.levels++; size.up ||= this.rising.test(e.name); }`
- src/presentation/spell-kinds.ts:25: `if (/^(dancing )?lights?$/i.test(spell.name)) { return 'light'; }`
- src/presentation/stakes.ts:54: `static own(o: Objective): boolean { return /^origin__/.test(o.id) || Stakes.kin(o.when); }`
- src/presentation/undertakings.ts:59: `static background(o: Objective): boolean { return Stakes.own(o) || /^standing__/.test(o.id); }`
- src/presentation/undertakings.ts:68: `const is = [...m.objectives ?? [], ...m.observations ?? [], ...m.entities].some(x => /^origin__/.test(x.id));`
- src/narrative/band-names.ts:32: `const numbered = person ? /^(.+?) \d+$/.exec(c.name ?? '')?.[1]?.toLowerCase() : undefined;`
- src/ui/scene-kinds.ts:58: `const mark = screen.region?.land?.marks.find(m => site.id.startsWith('${m.id}_'));`
- src/ui/screen-model.ts:219: `const by = own && o.id.includes('__') ? o.id.split('__')[0]! : '', from = teller.get(by) ?? by;`
- src/ui/screen-model.ts:321: `&& !p.name.includes(', ') ? '${Content.race(catalog, member.raceId)?.name ?? member.raceId}' : undefined);`
- src/campaign/aftermath.ts:24: `const kept = world.module.relations.filter(r => (r.name === 'felled' || r.name.endsWith('__felled'))`
- src/campaign/arriving-beside.ts:14: `return (module.rules ?? []).filter(r => r.id.endsWith('_arrives_from_nowhere')).flatMap(r => {`
- src/campaign/begun-rules.ts:11: `return !rule.say && !rule.effects.some(c => c.kind === 'assert' && /(^|__)companyCameHere$/.test(c.call.name))`
- src/campaign/provocation.ts:48: `return (world.module.observations ?? []).some(o => o.place === here && o.id.startsWith('${band}_heard_')`
- src/process/process-records.ts:18: `: r.name.startsWith(own) || r.participants.some(p => p.id.startsWith(own)))));`
- src/process/process-standing.ts:20: `&& e.call.name.includes('__')) && this.stands(r, actor));`
- src/process/processes.ts:25: `return (campaign.module.objectives ?? []).filter(o => (!own || o.id.startsWith('${own}__'))`
- src/process/way-bars.ts:53: `for (const r of (module.rules ?? []).filter(x => x.id.endsWith(end))) {`

### semantic: row-by-label (3)

SceneModel decides whether to keep the addressee in a short label by matching the words of the choice.

- src/presentation/scene.ts:117: `const asked = whom.test(c.label) ? c.label`
- src/session/journey.ts:388: `hour = /^Wait an hour/.test(c.label) ? c : undefined;`
- src/session/play-transcript.ts:44: `const said = told.join(' '), echo = c.named || c.said.includes(' › ') ? f.attempt : c.said;`

### semantic: speech-by-words (1)

quotation marks in mixed prose still decide the delivery of a response (OR-5203)

- src/presentation/spoken.ts:62: `if (!actor || !form || (form === 'prose' && !SpeechTurns.spans(Typography.curl(text)).some(s => s.quoted))) {`

### semantic: said-by-words (2)

a line told or left out by the words of another, or by its own: wants what the line is of carried with it (OR-5203)

- src/campaign/engagement.ts:136: `const before = (first.perceptions ?? []).filter(p => p.kind === 'event' && !first.response?.includes(p.text)`
- src/session/play-transcript.ts:35: `.filter(l => !/^[^:]+: set down /.test(l.text)),`

### semantic: act-by-spelling (1)

an act's kind read from its command: wants its schema (does)

- src/session/travel.ts:200: `return PlayerFrame.only(campaign, this.fights).filter(c => /^attack\(/.test(c.choice.id))`

### formatting: shaping (36)

the engine's own words shaped for saying: a stop added, a sentence's first, a label cut at its dash or colon, words joined, a phrase cut short, a price or a name not said twice, a template's blank filled; nothing of play is decided by it

### formatting: articles (6)

an article, a/an, a case or a possessive chosen for a name: grammar

### formatting: agreement (10)

a verb or a pronoun agreeing with its subject, a line chosen for its grammar: grammar

### diagnostics: word-review (13)

a review or a lint whose purpose is words (the voice tables' review, the prose lint, the asks' census, whether words are readable at all)

### diagnostics: script-steps (4)

a script's step matched with the row it names (Journey, which plays scripts and specs by the words on the page): finding words is its purpose, and no game reads it

### catalog: catalog-words (7)

a catalog's own words or a data rule's pattern, read where that catalog is the authority (an emblem by a thing's word, the scene kinds by their words, a view's fit by its rule's pattern, the voice tables' lines by their kind)

### protocol: row-ids (7)

a row's id under its way's or group's (<exit>/<key>), and the story's own mark: the engine's id hierarchy, read where it is made

### protocol: requests (34)

the engine's own request grammar (travel:, follow:, focus:page:, focus:ask:, view:, advance:, prepare:, exit:, ward:, light:, mend:, a fold's id), read in the layer that writes it

### protocol: kyr-syntax (8)

Kyr's own marks in what is being compiled: a variable's ?, a template's brace, a module's head in its source text; an author who changes one has written other Kyr, not other words

### protocol: namespace (13)

whose installation a thing is, by its namespace (<id>__), and a shared thing by having none: read in src/campaign alone, the layer that writes it (ModuleNamespace); anywhere else it is a kind by its name

### protocol: typed-in (5)

something given from outside held to the form it must have, or refused: a save's name, a companion's, a file's extension, a number in a catalog, a condition a script gives

### query: world-query (27)

a world query by a relation's name (world.test(ModuleWriter.call(…))), no read of words

### query: id-lists (6)

a list of ids asked whether it holds one (told.includes(id)) or where it stands in it, no read of words

## r5 speech ownership

Voice tables declare which lines contain speech. A beast cannot speak after a gesture.
A spoken cry can be kept without quotation marks. An unsigned event stays an event
and a deed such as answering the bell survives beside an answer. Combat uses the
declared warning, onslaught and plea relations. See the small specs one-or-many,
barks-hurt, said-by and act-speaker.

The original patterns count 47 semantic reads here, down from 53. The expanded
census counts 50. It includes three decisions in mixed prose that still depend on
quotation marks in Spoken, SaidBy and SceneTold. SpeechProse uses spans for lint.
OR-9547 remains open. The tables above include the later migrations. Run
`bun scripts/engine-word-reads.ts --doc` for the current inventory.

## Escaped command patterns (OR-10293)

Escaped heads such as `/^go\(/` now count in both tests and captures. The expanded
inventory starts at 61 semantic reads. The ledger keeps the original 50 under
`engine-word-reads.semantic` and the 11 newly visible reads under
`engine-word-reads.escaped`. Each falls independently. All eleven belong to
act-by-spelling. This closes the measurement gap. Their migration remains in OR-9547.

## Opponents on the road (OR-9547)

ArrivalAttention and AimDemand now share Knowing.threats. Both use the attack
schema and the opponent it binds. A renamed attack still stops travel and a row
that merely looks like one cannot do so. The toll road and arrival specs exercise
both consumers. The escaped count falls from 11 to 9, bringing the total to 59.

## Directions, trade and the cause of hostility (OR-9547)

The expanded count fell from 59 to 51 when steps, offers and trade began carrying
their own meaning. The runner follows a step by its destination. A sale hides
only the matching purchase at the same merchant. The small specs engine-word-reads,
compass-way-out and offer-four check these distinctions.

The count then fell to 47 (43 original and four escaped). The keeper remembers
the company that ran the toll. The narrator checks that fact, the owner who
objected or the target of combat or a spell. With no such evidence the narrator
leaves the reason unsaid. The toll-stops-once spec checks the unpaid crossing on
the page and the paid crossing in the world. The event-delta spec exercises
misleading command names and a second actor in the same event.

The counts describe the patterns the instrument recognizes. For example, it
did not count the old parsing of the command for a repeated pat or a feat.
Those now use the animal and method bound by the act. Three decisions still
depend on quotation marks in mixed prose.

## Witnesses, arrivals and waits (OR-9547)

The count fell from 47 to 44. Feedback carries the words the company witnessed
alongside the labelled line. A fight can keep the witness even if its label changes.
A plain arrival and an uneventful wait identify themselves at the point where
feedback supplies their text. An authored consequence beginning “You arrive at”
survives both narration and the Story. A speaker can say “Time passes.” without
erasing the question. The counterexamples are in test/small/told-contract.

## Going by a way (OR-9547)

The count fell from 44 to 41. A live leg follows the bound passage to its bound
destination. A quarter reached on the way is selected from the available steps.
An old itinerary can refer to a door that has since moved, so it uses the Mercy
reader for a single recorded invocation. LedAgain keeps the committed step with
the record of what the player followed. See test/small/journey-led-round.

## The glance on arrival (OR-9547)

The count fell from 41 to 40. The terminal, page and Spectrum keep the selected
observation whole even without quotation marks. When the same passage belongs
to the setting, its last sentence can still wait for a closer look. See
test/small/speech-verbatim and test/small/life-told-once.

## A reply that begins with the name of a fact (OR-9547)

A reply can start with the discovery and go on to warn of a ford. Spoken.kept used to discard
everything after the matching prefix. ActionFeedbackView now records the ids behind a result
assembled from discoveries, along with any warning. A conversation filters those facts and their
ids together. An authored reply keeps its own ending. The narrator also uses the ids to recognise
a full summary when the voice table has already told it. See test/small/told-contract.

These comparisons were outside the counted families. The census stays at 40. The two mixed
speech readings and the narrator's generic action prefix still need work.

## Questions grouped into news (OR-9547)

NewsFold keeps the commands behind a single question, including a group of distant news folded
into the local one. ChoiceList carries them to Doable. The runner only drops a question the
scene has grouped, even when commands are renamed. See test/talk-focus and test/small/town-knows-less.
The total falls from 40 to 39. Identifying distant news in NewsFold still relies on naming.

## A buyer's offer inside a conversation (OR-9547)

Affordances carries the command of the selected sale alongside the reasons
for opening the conversation. Promotion uses that identity to keep the
payoff inside the conversation. A chest whose command starts with `sell_`
still opens directly. See test/small/promotion-obligations. The expanded
count falls from 39 to 38.

## A rumour before its subject is known (OR-9547)

The discovery rules now distinguish a source of hearsay. Both the scenario
and kit generators assert it on the source. Knowing projects the actor's
facts and checks only the topics bound to the questions on offer. NewsFold
no longer inspects the command to decide if a lone question is a rumour.
The command spelling family falls to zero, and the expanded count to 37.

test/small/town-knows-less gives a personal topic the old generated spelling
and renames the real rumour. test/small/teaches-marked takes the generic news
question in a shop and checks that the company learned the fact about the key.
Distant news still depends on land names.

## Each voice in an event (OR-9547)

Scene beats keep their speaker and directions through Kyr, binding and the event heard.
The rule instance and part number distinguish two people saying the same words. In
test/small/told-typed Nell and Robin both say “Wait.” A sign quoted between them is
narration. Their lines survive serialization and the narrator's duplicate check.
The knowledge boundary loses one direct read of rules. The semantic count stays at 37.
Mixed combat prose still needs explicit speakers for each part, as do topic replies.

## Who began the fight (OR-9547)

The event that first asserts assails against the player records the attacking group.
The warning follows that group through the fight, including a second band arriving
in the same command. The king's own line now follows Wenna taking his crown.
The old lookup guessed from the group's name and the spelling of a temper rule.
The campaign sits outside this census, so this change earns no drop in the count.
See test/small/onset-once, test/small/fell-on-unheralded and test/iscoed-cold-four.

## Standing after a warning (OR-9547)

The death page names the opponent whose warning ended in an attack or capture.
The event keeps that group's identity when both changes occurred together.
test/small/stand-witness renames the rule instance in the record before the
death page is read. The semantic count falls from 37 to 36.

## Why ask about that country (OR-9547)

A single report of a march-stone or province gate carries the destination of the fact it teaches.
Knowing checks for other facts pointing to that same place. A notice can therefore give grounds
to name a country even when the two facts share no words. A topic that also opens a track or
begins an undertaking keeps its own place. NewsFold carries the grounds through nested questions
without reading their labels. test/small/town-knows-less follows a missing cart to news of a flooded
bridge and keeps a personal question whose command has the old distant spelling. 36 reads fall to 34.

## What Morrow says when he yields (OR-9547)

Warns, Comes and Pleads take the same parts as Event. A rule that voices a bound fact gets that
fact’s declared parts. The narrator never searches the cast for a matching quotation. A legacy
description with no speaker stays whole. Morrow’s plea at the mill has a direction and a line
of speech. test/small/opening-scene holds both, test/small/told-typed hears Nell even where
Robin has identical words and test/small/said-by keeps the voice through a Kyr round trip.
The count falls from 34 to 33. Mixed responses to a topic remain in Spoken.

The combat conversion includes 48 passages in 22 sources. Joining each passage with a space
reproduced its original words byte for byte. A PERSON page keeps the speaker of each scripted
line, who may differ from the person being described. A direction that quotes words without
naming a speaker stays narration. The remaining conversation delivery test in Spoken still
reads punctuation.

## Going off trail (OR-9547)

An uncharted room among mapped wilderness landmarks is where the company can
lose the way. A step into it or out of it, or a signal to the rule that may lead
out, is a way across country. The act carries that reading to both menus.
In test/small/cross-hex-act the fog can be entered by wading, left by following
water or escaped by feeling for the bank. An unrelated wait named z3_strike
stays with the company. The count falls from 33 to 31.

## The well-post and the way home (OR-9547)

The post carries a sign shown until a lead is known. The lead names whom to ask.
The company must have seen the post before the town counts as home by that sign.
In test/small/gold-out-townward the old marker's id fooled the earlier reading.
The slate at the jetty now counts once visited and is remembered on return.
The cold comparison runs at each step. Thirty semantic reads remain.

## A fellow at the inn (OR-9547)

A miller with a comma in his name and an id ending in `_traveller` used to speak
as a fellow. Wat, whose member actually has the world's `fellow` relation, spoke
as a stranger. The voice now follows the member through joining the company.
Kinship, gratitude, hire and escort still take precedence. The fragment in
test/small/engine-word-reads checks both people and asks Wat to join in play.

## Widened to the campaign and the rules (OR-9547; DR-359, 28 December)

The folders are now also src/campaign, src/rules, src/session and src/process. The semantic count
rose once, from 28 to 39, by the scope alone: no line of the four earlier folders changed class. In
the ratchet's terms, `engine-word-reads.semantic` 28 to 38 and `engine-word-reads.escaped` 0 to 1.
The new folders hold 60 reads. Eleven are semantic: five in src/campaign (a deed's relation, a
coming's rule, the company's latch, a heard sound, a line repeated in a response), four in
src/session (a thing set down, a group's act, Journey's hour, Travel's attack) and two in
src/process. Four families are new outside semantic, each with its why in
scripts/engine-word-families.ts:

- **namespace** (protocol): `<id>__` read in src/campaign, whose ModuleNamespace writes it. The
  same read in any other folder stays semantic.
- **kyr-syntax** (protocol): a variable's `?`, a template's brace, a module's head in its source.
- **typed-in** (protocol): a form checked on the way in: a save's name, a number in a catalog.
- **script-steps** (diagnostics): Journey matching a script's step with the row it names.

The census finds what its patterns catch, and no more. A test of a variable with another name, as
`/sing/.test(along)` in Moods, is a read of words it does not count.
