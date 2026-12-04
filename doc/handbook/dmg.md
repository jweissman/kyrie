# Dungeon Master's Guide

How the world runs. Everything in a Kyr world is a fact (a relation or a measure) that actions and rules change. The rules modules below are loaded by every world; each entry gives the authors' statement of a rule above the condition and the change the engine applies. A place, a person or a band behaves as these rules say, and nothing else decides for them.

Time passes in watches of ten minutes. A rule fires as soon as its condition holds; an action takes its time and then makes its change, unless something interrupts it.

## The world's rules

### What a power is after, and how it goes about it, a stage at a time

Also kept, without comment: stage, stageDue, pace.

| Kinds | Relations | Measures | Queries | Rules | Actions |
|---|---|---|---|---|---|
| 1 | 3 | 3 | 0 | 1 | 0 |

#### pursues, won, foiled

*Kyr · relation(group, ambition); relation(ambition); relation(ambition)* · `rule:world_ambitions.pursues`

A power pursues an ambition in stages, the next due so many watches after the last (its pace), while the power is able and the ambition is neither won nor foiled. What each stage does is the ambition's author's: rules on stage(ambition), and on won and foiled.

#### ambition_advances

*Kyr · rule* · `rule:world_ambitions.ambition_advances`

> When: pursues(?g, ?a); able(?g); not (won(?a)); not (foiled(?a)); watch(clock) >= stageDue(?a)

> Then: Increase stage(?a) by 1. Increase stageDue(?a) by pace(?a).

### The arcana: cards that are charms

Also kept, without comment: arcanum, blackCard, cardTable, dealerLeads, learntFrom, legendHeard, bonfireLit, cardGiven, cardWithheld, tricksMine, tricksHers, heldSince.

| Kinds | Relations | Measures | Queries | Rules | Actions |
|---|---|---|---|---|---|
| 2 | 19 | 9 | 15 | 42 | 3 |

#### booktier

*Kyr · kind* · `rule:world_arcana.booktier`

The arcana (the owner, 29 November; doc/design/arcana-2026-11-29.md). A card is a thing in the world and a charm. What it gives carried and worn, and the technique it lends in a fight, are the catalog's, as every thing's are (data/catalog/items/arcana.json). What is written here is what the world does about it: what a card teaches, kept for good; the price of a black card and its one strange gift; and a card set in a tier of the character's book.

#### leads

*Kyr · query(c: group, k: itemkind)* · `rule:world_arcana.leads`

The rest of the twenty-two Major Arcana (doc/design/direction-2026-12-01-perks.md): cards as the Fool is, each its gift and its binding drawback below where built (the catalog's charm.arcanum names the row a half waits on). A company's leader at any table (doc/design/arcana-2026-11-29.md): the card it wears in the charm slot, in play from the first card dealt, shaping the whole game; what the others carry only shortens the odds.

#### arcanumface, faceNumber, faceMeans, faceTurned

*Kyr · kind; measure(arcanumface); relation(arcanumface, fact); relation(arcanumface, fact)* · `rule:world_arcana.arcanumface`

A table a card game is dealt at (data/generation/town/neighbours.kyrt's table): the tricks each side has taken of the hand dealt, and the dealer's own leader, one of the major arcana (data/arcana/faces.json), for every client to draw (Engagement: the engine's hint of a table). The major arcana I to XXI as the world knows them (data/arcana/faces.json, held equal by test/small/arcana-faces): each its number and its meaning upright and turned, for a reading to say (the Fool, 0, is a thing: the_fool).

#### teachesQuality

*Kyr · relation(itemkind, quality)* · `rule:world_arcana.teachesQuality`

---- Learnt: carried three days, what a card raises is its bearer's for good (the owner: "permanently improve a stat just from carrying it"). The quality each teaches; when the company first carried it; and who has learnt it.

#### card_taken_up

*Kyr · rule* · `rule:world_arcana.card_taken_up`

> When: company(?c); holding(?c, ?k); arcanum(?k); heldSince(?c, ?k) < 1

> Then: Set heldSince(?c, ?k) to (watch(clock) + 1).

#### card_let_go

*Kyr · rule* · `rule:world_arcana.card_let_go`

> When: company(?c); arcanum(?k); heldSince(?c, ?k) >= 1; not (holding(?c, ?k))

> Then: Set heldSince(?c, ?k) to 0.

#### learn card

*Kyr · action (group, member, item, itemkind, quality)* · `rule:world_arcana.learn_card`

- Shown as: Take to heart what {card} has taught {bearer}
- Takes: 10 minutes
- Costs: 1

Carried three days, a card's truth is learnt: what it raises carried is raised for good, by one, whether or not it is carried after. Once for each card.

> Needs: able(actor); memberOf(bearer, actor); awake(bearer); ownedItem(card, bearer); itemKind(card, form); teachesQuality(form, quality); ripe(actor, form); not (learntFrom(bearer, form))

> Then: Assert learntFrom(bearer, form).

#### slotted, setIn

*Kyr · relation(item, member, booktier); relation(group, itemkind, booktier)* · `rule:world_arcana.slotted`

---- The book's five tiers, left to right (the owner, 29 November): skills, abilities, spells and effects, legend, and bonds (doc/design/arcana-2026-11-29.md: the people and oaths the character holds). A card is set in one tier of one bearer's book, one card to a tier; what it does there is shaded by the tier, below.

#### slot card

*Kyr · action (group, item, itemkind, member, booktier)* · `rule:world_arcana.slot_card`

- Shown as: Set {card} in {bearer}'s {tier}
- Takes: 10 minutes
- Costs: 1

A card set in a tier of the book gives what that tier is for: a skill in skills, a knack in abilities, its own price held off in spells and effects, its second price turned to a name in legend, and in bonds a pledge no table can take.

> Needs: able(actor); memberOf(bearer, actor); awake(bearer); ownedItem(card, bearer); itemKind(card, form); arcanum(form); not (cardSet(card)); not (tierTaken(bearer, tier))

> Then: Assert slotted(card, bearer, tier). Assert setIn(actor, form, tier).

#### unslot card

*Kyr · action (group, item, itemkind, member, booktier)* · `rule:world_arcana.unslot_card`

- Shown as: Take {card} out of {bearer}'s {tier}
- Takes: 10 minutes
- Costs: 1

> Needs: able(actor); memberOf(bearer, actor); slotted(card, bearer, tier); itemKind(card, form)

> Then: Retract slotted(card, bearer, tier). Retract setIn(actor, form, tier).

#### card_unset

*Kyr · rule* · `rule:world_arcana.card_unset`

A card that leaves the bearer's hands leaves the book.

> When: slotted(?i, ?m, ?t); not (ownedItem(?i, ?m)); itemKind(?i, ?k); memberOf(?m, ?c)

> Then: Retract slotted(?i, ?m, ?t). Retract setIn(?c, ?k, ?t).

#### tierGives, tierGiven

*Kyr · relation(itemkind, booktier, capability); relation(group, capability)* · `rule:world_arcana.tierGives`

Skills: the card's skill, as one who knows it. Abilities: the card's knack.

#### tier_gives

*Kyr · rule* · `rule:world_arcana.tier_gives`

> When: setIn(?c, ?k, ?t); tierGives(?k, ?t, ?a); not (granted(?c, ?a))

> Then: Assert granted(?c, ?a). Assert tierGiven(?c, ?a).

#### tier_taken_back

*Kyr · rule* · `rule:world_arcana.tier_taken_back`

> When: tierGiven(?c, ?a); not (tierSet(?c, ?a))

> Then: Retract granted(?c, ?a). Retract tierGiven(?c, ?a).

#### firstHeld

*Kyr · query(c: group, k: itemkind)* · `rule:world_arcana.firstHeld`

Spells and effects: the card's working turned on its own first price, which is held off while it is set there. Legend: its second price turned outward, into a name (said where the company is first seen in a town).

#### legend_heart

*Kyr · rule* · `rule:world_arcana.legend_heart`

Says: "{?o} has heard of someone who wears faces, and looks twice at yours."

> When: setIn(?c, masked_heart, tier_legend); peaceable(?o); perceives(?o, ?c); not (legendHeard(?o, ?c))

> Then: Assert legendHeard(?o, ?c).

#### legend_bride

*Kyr · rule* · `rule:world_arcana.legend_bride`

Says: "{?o} has heard of the Bride's own, and stands out of your way."

> When: setIn(?c, horned_bride, tier_legend); peaceable(?o); perceives(?o, ?c); not (legendHeard(?o, ?c))

> Then: Assert legendHeard(?o, ?c).

#### legend_bonfire

*Kyr · rule* · `rule:world_arcana.legend_bonfire`

Says: "{?o} has heard of the one who stood in the fire, and comes a little closer."

> When: setIn(?c, bonfire, tier_legend); peaceable(?o); perceives(?o, ?c); not (legendHeard(?o, ?c))

> Then: Assert legendHeard(?o, ?c).

#### legend_aphrodite

*Kyr · rule* · `rule:world_arcana.legend_aphrodite`

Says: "{?o} has heard of one the goddess favours, and smooths their hair."

> When: setIn(?c, aphrodite, tier_legend); peaceable(?o); perceives(?o, ?c); not (legendHeard(?o, ?c))

> Then: Assert legendHeard(?o, ?c).

#### legend_winter

*Kyr · rule* · `rule:world_arcana.legend_winter`

Says: "{?o} has heard of the one who walked out of the winter, and offers you the fire."

> When: setIn(?c, winter, tier_legend); peaceable(?o); perceives(?o, ?c); not (legendHeard(?o, ?c))

> Then: Assert legendHeard(?o, ?c).

#### legend_fool

*Kyr · rule* · `rule:world_arcana.legend_fool`

Says: "{?o} has heard of someone who walked off a cliff and landed on their feet, and grins at you."

> When: setIn(?c, the_fool, tier_legend); peaceable(?o); perceives(?o, ?c); not (legendHeard(?o, ?c))

> Then: Assert legendHeard(?o, ?c).

#### cardPledged

*Kyr · query(c: group, k: itemkind)* · `rule:world_arcana.cardPledged`

Bonds: a card pledged, which no table can take (data/generation/town/neighbours.kyrt's table).

#### maskedHeartPaid

*Kyr · measure(group)* · `rule:world_arcana.maskedHeartPaid`

---- The Masked Heart: a debt (a coin goes from the purse each day), and no one will follow a face they cannot read (none joins the company while it is carried); its gift, that no grudge outlasts the company's leaving. Paid by the day (day(clock): a rule woken once a day, never each watch).

#### heart_due

*Kyr · rule* · `rule:world_arcana.heart_due`

> When: company(?c); holding(?c, masked_heart); maskedHeartPaid(?c) < 1

> Then: Set maskedHeartPaid(?c) to day(clock).

#### heart_toll

*Kyr · rule* · `rule:world_arcana.heart_toll`

Says: "A coin is gone from the purse. The Masked Heart takes its due each day."

> When: company(?c); holding(?c, masked_heart); maskedHeartPaid(?c) >= 1; day(clock) > maskedHeartPaid(?c); not (firstHeld(?c, masked_heart))

> Then: Decrease quantity(?c, gold) by 1 or to nothing. Set maskedHeartPaid(?c) to day(clock).

#### heart_unfollowed

*Kyr · rule* · `rule:world_arcana.heart_unfollowed`

Says: "{?r} looks at you as if at someone they have not met, and thinks better of going anywhere with you."

> When: company(?c); holding(?c, masked_heart); willing(?r, ?c); not (secondHeld(?c, masked_heart))

> Then: Retract willing(?r, ?c).

#### heart_forgets

*Kyr · rule* · `rule:world_arcana.heart_forgets`

> When: company(?c); holding(?c, masked_heart); hostile(?o, ?c); peaceable(?o); not (perceives(?o, ?c))

> Then: Retract hostile(?o, ?c).

#### brideMeal

*Kyr · measure(group)* · `rule:world_arcana.brideMeal`

---- The Horned Bride: a hunger (the company eats twice as often), and no quarter (no band hostile to her bearer yields); her gift, that she keeps the watch (the company never grows weary). Each meal set, the next is brought half as far off (woken by the meal, never by the clock; brideMeal is one past the meal brought in, so that an unset meal is seen as new).

#### bride_hunger

*Kyr · rule* · `rule:world_arcana.bride_hunger`

> When: company(?c); holding(?c, horned_bride); eats(?c); nextMeal(?c) + 1) != brideMeal(?c; not (firstHeld(?c, horned_bride))

> Then: Set brideMeal(?c) to (nextMeal(?c) - 71). Set nextMeal(?c) to (nextMeal(?c) - 72).

#### bride_no_quarter

*Kyr · rule* · `rule:world_arcana.bride_no_quarter`

Says: "They have seen what you carry. Nobody here will be asking for quarter."

> When: company(?c); holding(?c, horned_bride); hostile(?b, ?c); yields(?b); not (secondHeld(?c, horned_bride))

> Then: Retract yields(?b).

#### bride_keeps_watch

*Kyr · rule* · `rule:world_arcana.bride_keeps_watch`

> When: company(?c); holding(?c, horned_bride); weary(?c)

> Then: Retract weary(?c). Set lastSlept(?c) to watch(clock).

#### feverSlept

*Kyr · measure(group)* · `rule:world_arcana.feverSlept`

---- The Bonfire: a fever (the company grows weary after twelve hours awake, not eighteen), and it will not be hidden (no one the company would go unseen by fails to see it); its gift, that it burns in the dark, a light. Each sleep, the waking is counted half a day earlier: weary at twelve hours, by the needs' own rule (woken by the sleep, never by the clock; feverSlept one past the waking counted).

#### bonfire_fever

*Kyr · rule* · `rule:world_arcana.bonfire_fever`

> When: company(?c); holding(?c, bonfire); sleeps(?c); lastSlept(?c) + 1) != feverSlept(?c; not (firstHeld(?c, bonfire))

> Then: Set feverSlept(?c) to (lastSlept(?c) - 35). Set lastSlept(?c) to (lastSlept(?c) - 36).

#### bonfire_seen

*Kyr · rule* · `rule:world_arcana.bonfire_seen`

> When: company(?c); holding(?c, bonfire); unseen(?c, ?o); not (secondHeld(?c, bonfire))

> Then: Retract unseen(?c, ?o).

#### bonfire_light

*Kyr · rule* · `rule:world_arcana.bonfire_light`

> When: company(?c); holding(?c, bonfire); not (bonfireLit(?c))

> Then: Assert granted(?c, light). Assert bonfireLit(?c).

#### bonfire_dark

*Kyr · rule* · `rule:world_arcana.bonfire_dark`

> When: bonfireLit(?c); not (holding(?c, bonfire))

> Then: Retract granted(?c, light). Retract bonfireLit(?c).

#### aphrodite_jealous

*Kyr · rule* · `rule:world_arcana.aphrodite_jealous`

---- Aphrodite: jealousy (no one joins the company while a companion travels in it), and every eye on her bearer (no one the company would go unseen by fails to see it); her gift, that whoever has met the company forgives it once it is out of their sight.

Says: "{?r} sees who already walks beside you, and stays behind."

> When: company(?c); holding(?c, aphrodite); memberOf(?m, ?c); companion(?m); willing(?r, ?c); not (firstHeld(?c, aphrodite))

> Then: Retract willing(?r, ?c).

#### aphrodite_seen

*Kyr · rule* · `rule:world_arcana.aphrodite_seen`

> When: company(?c); holding(?c, aphrodite); unseen(?c, ?o); not (secondHeld(?c, aphrodite))

> Then: Retract unseen(?c, ?o).

#### aphrodite_forgiven

*Kyr · rule* · `rule:world_arcana.aphrodite_forgiven`

> When: company(?c); holding(?c, aphrodite); hostile(?o, ?c); peaceable(?o); acquainted(?o, ?c); not (perceives(?o, ?c))

> Then: Retract hostile(?o, ?c).

#### winterSpoiled

*Kyr · measure(group)* · `rule:world_arcana.winterSpoiled`

---- Winter: dearth (a ration spoils in the pack each day), and the cold keeps others off (none joins the company while it is carried); its gift, that the cold keeps the bearer awake (the company never grows weary). Paid by the day, as the Masked Heart's coin (day(clock): a rule woken once a day, never each watch).

#### winter_due

*Kyr · rule* · `rule:world_arcana.winter_due`

> When: company(?c); holding(?c, winter); winterSpoiled(?c) < 1

> Then: Set winterSpoiled(?c) to day(clock).

#### winter_dearth

*Kyr · rule* · `rule:world_arcana.winter_dearth`

Says: "A ration has spoiled in the pack. Winter takes its due each day."

> When: company(?c); holding(?c, winter); winterSpoiled(?c) >= 1; day(clock) > winterSpoiled(?c); not (firstHeld(?c, winter))

> Then: Decrease quantity(?c, rations) by 1 or to nothing. Set winterSpoiled(?c) to day(clock).

#### winter_apart

*Kyr · rule* · `rule:world_arcana.winter_apart`

Says: "{?r} feels the cold on you, and keeps their distance."

> When: company(?c); holding(?c, winter); willing(?r, ?c); not (secondHeld(?c, winter))

> Then: Retract willing(?r, ?c).

#### winter_wakeful

*Kyr · rule* · `rule:world_arcana.winter_wakeful`

> When: company(?c); holding(?c, winter); weary(?c)

> Then: Retract weary(?c). Set lastSlept(?c) to watch(clock).

#### cardGrants, cardWithholds

*Kyr · relation(itemkind, capability); relation(itemkind, capability)* · `rule:world_arcana.cardGrants`

---- The Major Arcana (doc/design/direction-2026-12-01-perks.md, the Major Arcana): each card carried gives a gift that is a new verb or a perception, and binds its holder with a drawback that is a rule of the life while it is held, never a number. Only the cards whose two halves are both written here are dealt at the making (CardDraw); the rest wait on the rows the catalog names (charm.arcanum.unbuilt). What a card held gives the company for as long as it is held (a capability granted), and what it renounces (core's renounced: no act that asks it is offered); each kept apart from what anything else grants or withholds.

#### card_grants

*Kyr · rule* · `rule:world_arcana.card_grants`

> When: company(?c); cardGranting(?c, ?a); not (cardGiven(?c, ?a))

> Then: Assert granted(?c, ?a). Assert cardGiven(?c, ?a).

#### card_grant_ends

*Kyr · rule* · `rule:world_arcana.card_grant_ends`

> When: cardGiven(?c, ?a); not (cardGranting(?c, ?a))

> Then: Retract granted(?c, ?a). Retract cardGiven(?c, ?a).

#### card_withholds

*Kyr · rule* · `rule:world_arcana.card_withholds`

> When: company(?c); cardWithholding(?c, ?a); not (cardWithheld(?c, ?a))

> Then: Assert renounced(?c, ?a). Assert cardWithheld(?c, ?a).

#### card_withhold_ends

*Kyr · rule* · `rule:world_arcana.card_withhold_ends`

> When: cardWithheld(?c, ?a); not (cardWithholding(?c, ?a))

> Then: Retract renounced(?c, ?a). Retract cardWithheld(?c, ?a).

#### beast

*Kyr · query(b: group)* · `rule:world_arcana.beast`

One the company is bound not to strike first (core's spares), while it has not fallen on the company: under Strength, a beast (a creature with no speech); under the Hierophant's vow of peace, anyone.

#### card_spares

*Kyr · rule* · `rule:world_arcana.card_spares`

> When: sparing(?c, ?b); not (spares(?c, ?b))

> Then: Assert spares(?c, ?b).

#### card_spares_no_more

*Kyr · rule* · `rule:world_arcana.card_spares_no_more`

> When: spares(?c, ?b); not (sparing(?c, ?b))

> Then: Retract spares(?c, ?b).

#### fool_forgets

*Kyr · rule* · `rule:world_arcana.fool_forgets`

---- 0, the Fool: a place is never learnt (been forgotten once it is left: every return is a first coming); its gift carried is the catalog's (a quality, and a hand laid down for nothing at a card table).

> When: company(?c); holding(?c, the_fool); been(?c, ?p); not (at(?c, ?p))

> Then: Retract been(?c, ?p).

#### empressMeal

*Kyr · measure(group)* · `rule:world_arcana.empressMeal`

---- II, the High Priestess: she cannot lie (deception renounced: no lie is told). Her gift waits (OR-6239). ---- III, the Empress: the company's rations go further, each meal holding it half a day longer (woken by the meal, as the Horned Bride's hunger is; empressMeal one past the meal brought in). Her drawback waits (OR-6240).

#### empress_plenty

*Kyr · rule* · `rule:world_arcana.empress_plenty`

> When: company(?c); holding(?c, arcanum_empress); eats(?c); nextMeal(?c) + 1) != empressMeal(?c

> Then: Set empressMeal(?c) to (nextMeal(?c) + 73). Set nextMeal(?c) to (nextMeal(?c) + 72).

#### strength_calms

*Kyr · rule* · `rule:world_arcana.strength_calms`

---- V, the Hierophant: received at any shrine as one of its own, the observance kept with no offering (the shrines' own act: data/rules/devotion.kyr's keep_as_kin); bound by a vow of peace (sparing, above). ---- VIII, Strength: a beast that meets the holder's eyes lets the company be (it tolerates them), and the holder never strikes first at one (sparing, above).

Says: "{?b} meets your eyes, and lets you be."

> When: company(?c); holding(?c, arcanum_strength); at(?c, ?p); at(?b, ?p); beast(?b); distinct(?b, ?c); not (assails(?b, ?c)); not (tolerates(?b, ?c))

> Then: Assert tolerates(?b, ?c).

#### hermitSees

*Kyr · relation(group)* · `rule:world_arcana.hermitSees`

---- IX, the Hermit: alone (no companion in the company), the holder sees what is hidden (perception: an ambusher is seen before it springs); and no more than two companions walk with the holder: a third who would join is turned away. Studying at double speed waits (OR-6244).

#### hermit_alone

*Kyr · rule* · `rule:world_arcana.hermit_alone`

> When: company(?c); holding(?c, arcanum_hermit); not (accompanied(?c)); not (hermitSees(?c))

> Then: Assert granted(?c, perception). Assert hermitSees(?c).

#### hermit_joined

*Kyr · rule* · `rule:world_arcana.hermit_joined`

> When: hermitSees(?c); accompanied(?c)

> Then: Retract granted(?c, perception). Retract hermitSees(?c).

#### hermit_put_down

*Kyr · rule* · `rule:world_arcana.hermit_put_down`

> When: hermitSees(?c); not (holding(?c, arcanum_hermit))

> Then: Retract granted(?c, perception). Retract hermitSees(?c).

#### hermit_apart

*Kyr · rule* · `rule:world_arcana.hermit_apart`

Says: "{?r} sees the two who already walk beside you, and stays behind."

> When: company(?c); holding(?c, arcanum_hermit); memberOf(?a, ?c); companion(?a); memberOf(?b, ?c); companion(?b); distinct(?a, ?b); willing(?r, ?c)

> Then: Retract willing(?r, ?c).

### What people hold true, and how they come to let it go

Also kept, without comment: refutes, scorns.

| Kinds | Relations | Measures | Queries | Rules | Actions |
|---|---|---|---|---|---|
| 1 | 10 | 1 | 0 | 4 | 0 |

#### believes, conviction, disputant

*Kyr · relation(group, claim); measure(group, claim); relation(group)* · `rule:world_belief.believes`

A claim someone holds, and how firmly they hold it: 2 sure of it, 1 shaken, and at nothing they let it go. Whoever will hear reasons (a disputant) can be argued with; what tells against a claim is a fact about the world (refutes), true whether anyone knows it or not.

#### reasoned, swayedBy, doubts

*Kyr · relation(group, claim); relation(group, claim, group); relation(group, claim)* · `rule:world_belief.reasoned`

How a claim was let go: for a reason the world gave (reasoned), or only to good arguing, and whose (swayedBy). A reason may shake a claim without its being let go: whoever was given one holds it still, less firmly, until the rest of the way is argued. Let go for a reason it stays let go. Argued away without one, it is back by morning, and the one who argued it away is scorned for it: not listened to again.

#### heardOf, passesTo, overhears

*Kyr · relation(group, entity); relation(group, group); relation(group)* · `rule:world_belief.heardOf`

What one person hears is carried to another (the Liberty of the Ice's 5: a lie told to Abel, or a truth told on the Liars' Bench in front of Kemble, had to be carried to Harker by hand-made relations and rules). Whoever is told of something has heard of it (heardOf, asserted by what tells them: a topic, a rule); one who passes on what they hear to someone (passesTo: a tattler to their master) has passed it on once the two are together; one who overhears (overhears) hears what anyone beside them has heard.

#### passed_on

*Kyr · rule* · `rule:world_belief.passed_on`

> When: heardOf(?a, ?f); passesTo(?a, ?b); together(?a, ?b); able(?a); not (heardOf(?b, ?f))

> Then: Assert heardOf(?b, ?f).

#### overheard

*Kyr · rule* · `rule:world_belief.overheard`

> When: heardOf(?a, ?f); overhears(?k); together(?k, ?a); able(?k); not (heardOf(?k, ?f))

> Then: Assert heardOf(?k, ?f).

#### let_go

*Kyr · rule* · `rule:world_belief.let_go`

> When: believes(?g, ?c); conviction(?g, ?c) < 1

> Then: Retract believes(?g, ?c). Assert doubts(?g, ?c).

#### sway_wears_off

*Kyr · rule* · `rule:world_belief.sway_wears_off`

> When: doubts(?g, ?c); swayedBy(?g, ?c, ?a); not (reasoned(?g, ?c)); untilLight(clock) == 1

> Then: Retract doubts(?g, ?c). Retract swayedBy(?g, ?c, ?a). Assert believes(?g, ?c). Set conviction(?g, ?c) to 2. Assert scorns(?g, ?a).

### What the company carries

Also kept, without comment: wearing, forSale, soldBy, wearable, consumable, canTrain, teaches, proficient, wants, valuable, recovered, weighed, objection, pileGathered, pays, price.

| Kinds | Relations | Measures | Queries | Rules | Actions |
|---|---|---|---|---|---|
| 1 | 34 | 12 | 9 | 11 | 26 |

#### relieves

*Kyr · relation(member, itemkind)* · `rule:belongings.relieves`

What could be used on a member to any end: a remedy for a hurt or an ill they have, a light while they carry none burning, or a draught for what it does.

#### lightsUp, burns, fuel

*Kyr · relation(itemkind); relation(itemkind, itemkind); relation(itemkind)* · `rule:belongings.lightsUp`

What is used by lighting it, on whoever carries it (a torch, a candle); what burns in something else, and what it burns in (lamp oil, in a lantern).

#### handed, usesUp

*Kyr · relation(entity, group); relation(group, entity)* · `rule:belongings.handed`

A thing handed to a company ("Give coat to party." in what a topic or an action does: a coat held out, a letter out of a lockbox, a casket put in your arms), which the engine puts in the hands of the first of the company who is up, from wherever it lay or whoever had it; and one of a kind the company gives up ("Spend weight_stone from actor."), from whichever of it carries one, or a particular thing it gives up by its own name ("Spend nan_ribbon from party.": the Lull's friction F5). Each is done once, and forgotten.

#### gifts

*Kyr · measure(entity, group)* · `rule:belongings.gifts`

As many of a kind given at once (Give 2 lamp_oil to actor): counted, and made, and the count cleared.

#### learned

*Kyr · relation(member, ability)* · `rule:belongings.learned`

What a member has learned, of the abilities the world names: a spell, a song, a technique (BOF-13: a mage taught a lesson was told apart by a fee raised in the mentor's purse).

#### worth, dealerPays, buysValuables, realized

*Kyr · measure(itemkind); measure(itemkind); relation(group); relation(item)* · `rule:belongings.worth`

What a kind of thing is worth (its catalog value), and those who deal in valuables: a merchant who buys any treasure brought in, at half its worth (what a dealer pays), if they have the coin. A treasure found is the company's experience, the first time it is taken up (see FieldResolver.take); sold, it is coin and no more (the cold review of 1 November: a sale paid coin and experience at once, and one delve made money meaningless).

#### tradeclass, dealsIn, tradeOf

*Kyr · kind; relation(group, tradeclass); relation(itemkind, tradeclass)* · `rule:belongings.tradeclass`

The trades that buy back what they sell, at half its worth (the item audit's G1: a blade or a wand brought up from below had no one to buy it): a smith arms and armour, a chandler gear and tools, a remedies shop what is drunk or eaten, a dealer in rare things the wonders. What kind of thing a kind is, Overlays.declareWorth says.

#### mass

*Kyr · measure(itemkind)* · `rule:belongings.mass`

What a kind of thing weighs, where it says (a module's own kind, "weighing 2"); selm weighs less than nothing.

#### carried, capacity

*Kyr · measure(member); measure(member)* · `rule:belongings.carried`

What each member carries, and can carry (see Burden): a company with anyone carrying more is laden, and goes slowly, at half its pace.

#### burdened

*Kyr · query()* · `rule:belongings.burdened`

Whether a company is laden, asked of the company (laden asked of anyone goes through every member of every band).

#### laden_felt

*Kyr · rule* · `rule:belongings.laden_felt`

Says: "What you carry drags at you: you will go at half your pace until you set something down."

> When: burdened(); laden(?a); company(?a); not (weighed(?a))

> Then: Assert weighed(?a).

#### laden_eased

*Kyr · rule* · `rule:belongings.laden_eased`

Says: "You go easier for what you have set down."

> When: weighed(?a); not (laden(?a))

> Then: Retract weighed(?a).

#### speed

*Kyr · measure(member)* · `rule:belongings.speed`

How fast a member goes, in hundredths of their own, where a module says (the stilling: half at a point of dose); unset is their own. A company walks at its slowest member's speed, and laden at half that.

#### purse, appraised

*Kyr · measure(group); relation(item, group)* · `rule:belongings.purse`

How much coin a dealer keeps in the house: what they pay out, trade brings back by the next morning.

#### purse_refilled

*Kyr · rule* · `rule:belongings.purse_refilled`

> When: untilLight(clock) == 1; buysValuables(?m); purse(?m) > quantity(?m, gold)

> Then: Set quantity(?m, gold) to purse(?m).

#### owns, lends, objected

*Kyr · relation(group, item); relation(group, item, group); relation(group, item)* · `rule:belongings.owns`

Whose a thing is, and to whom they have lent it. An owner, or one who serves them, who sees the company with it unlent (awake, and there to see it), says so once, in their own words if they have them ("Objects" in a person), and is not the company's friend after. One asleep sees nothing. One who serves them tells them only while they live: the hobs had seen the chalice in the company's hands "and gone to tell the Gaffer", the Gaffer lying dead (NP-19, OR-743's said vs held).

#### resentment

*Kyr · relation(group, entity)* · `rule:belongings.resentment`

One who resents it says so in their own words ("Resents" in a person), and is not made the company's enemy by it: the Factor who saw her own letter had turned hostile, and every word with her was closed (What Tessary Owes' W8).

#### borrowed

*Kyr · query()* · `rule:belongings.borrowed`

Whether the company carries anything of anyone's, asked from what it carries: what every rule of an owner's (or a servant's) objecting asks first, so that a watch in which it carries nothing of anyone's asks no more of them; asked from whatever anyone owns, each had gone through every owner's things every watch (AX-10).

#### owner_objects

*Kyr · rule* · `rule:belongings.owner_objects`

Says: "{?o} sees {?i} in your hands. 'That is mine.'"

> When: borrowed(); owns(?o, ?i); company(?c); unlent(?o, ?i, ?c); perceives(?o, ?c); not (objection(?o, ?w)); not (resentment(?o, ?r))

> Then: Assert objected(?o, ?i). Assert hostile(?o, ?c).

#### owner_objects_aloud

*Kyr · rule* · `rule:belongings.owner_objects_aloud`

Says: "{?w}"

> When: borrowed(); owns(?o, ?i); company(?c); unlent(?o, ?i, ?c); perceives(?o, ?c); objection(?o, ?w); not (resentment(?o, ?r))

> Then: Assert objected(?o, ?i). Assert hostile(?o, ?c).

#### owner_resents

*Kyr · rule* · `rule:belongings.owner_resents`

Says: "{?w}"

> When: borrowed(); owns(?o, ?i); company(?c); unlent(?o, ?i, ?c); perceives(?o, ?c); resentment(?o, ?w)

> Then: Assert objected(?o, ?i).

#### servant_objects

*Kyr · rule* · `rule:belongings.servant_objects`

Says: "{?s} sees {?i} in your hands, and goes to tell {?o}."

> When: borrowed(); owns(?o, ?i); company(?c); unlent(?o, ?i, ?c); serves(?s, ?o); able(?o); perceives(?s, ?c); not (objection(?s, ?w)); not (resentment(?o, ?r))

> Then: Assert objected(?o, ?i). Assert hostile(?o, ?c).

#### servant_objects_aloud

*Kyr · rule* · `rule:belongings.servant_objects_aloud`

Says: "{?w}"

> When: borrowed(); owns(?o, ?i); company(?c); unlent(?o, ?i, ?c); serves(?s, ?o); able(?o); perceives(?s, ?c); objection(?s, ?w); not (resentment(?o, ?r))

> Then: Assert objected(?o, ?i). Assert hostile(?o, ?c).

#### servant_tells

*Kyr · rule* · `rule:belongings.servant_tells`

Says: "{?s} sees {?i} in your hands, and goes to tell {?o}."

> When: borrowed(); owns(?o, ?i); company(?c); unlent(?o, ?i, ?c); serves(?s, ?o); able(?o); perceives(?s, ?c); resentment(?o, ?r)

> Then: Assert objected(?o, ?i).

#### shelf

*Kyr · measure(group, itemkind)* · `rule:belongings.shelf`

How many of a kind a seller has out for sale. What is used up (a torch, a flask of oil) comes back to the shelf: each dawn whatever of theirs has been bought and spent is set out again, up to what they began with.

#### take item

*Kyr · action (group, item, itemkind, member, place)* · `rule:belongings.take_item`

- Shown as: Collect {find} for {recipient}
- Takes: 10 minutes
- Costs: 1

> Needs: able(actor); at(actor, site); at(find, site); not (forSale(find)); not (benighted(actor)); itemKind(find, form); memberOf(recipient, actor); awake(recipient); noticed(find, actor)

> Then: Retract at(find, site). Assert recovered(find).

#### loose

*Kyr · query(find: item, actor: group, site: place)* · `rule:belongings.loose`

A pile in one act (OR-1870, the cold-play review's Wave 2: "collect an unambiguous pile in one act and say who carries it"): what lies about a place plainly the company's to take up (seen, no one's, not for sale, and light to see it by), two things or more, taken up at once by the one who leads the company (or, where they cannot, by whoever can), who carries it all. Each find had been an act of its own, a back-stone's six finds six presses, and pickup two thirds of the delver's administration (cold round A1; scripts/quantity/expeditions.ts). Not what lies where one able and unfriendly makes its home: the king's crown, lifted from his grave, had brought him out of his refuge (scripts/quantity/expeditions.ts), a take that is a choice of its own.

#### take pile

*Kyr · action (group, member, place)* · `rule:belongings.take_pile`

- Shown as: Gather up what lies here, for {recipient}
- Takes: 10 minutes
- Costs: 1

> Needs: able(actor); at(actor, site); not (benighted(actor)); pile(actor, site); memberOf(recipient, actor); awake(recipient); not (companion(recipient))) or (not (leadAwake(actor))

> Then: Assert pileGathered(actor, site).

#### gathered

*Kyr · rule* · `rule:belongings.gathered`

> When: pileGathered(?a, ?s); loose(?f, ?a, ?s)

> Then: Retract at(?f, ?s). Assert recovered(?f).

#### gathered_all

*Kyr · rule* · `rule:belongings.gathered_all`

> When: pileGathered(?a, ?s); not (lying(?a, ?s))

> Then: Retract pileGathered(?a, ?s).

#### take out

*Kyr · action (group, item, itemkind, thing, member, place)* · `rule:belongings.take_out`

- Shown as: Take {find} out of {box} for {recipient}
- Takes: 10 minutes
- Costs: 1

> Needs: able(actor); at(actor, site); at(box, site); inside(find, box); not (shut(box)); noticed(box, actor); noticed(find, actor); not (benighted(actor)); itemKind(find, form); memberOf(recipient, actor); awake(recipient)

> Then: Retract inside(find, box). Assert recovered(find).

#### put in

*Kyr · action (group, item, member, thing, place)* · `rule:belongings.put_in`

- Shown as: Put {cargo} in {box}
- Takes: 10 minutes
- Costs: 1

Set it in, on or into the thing, where it stays until someone takes it out.

> Needs: able(actor); at(actor, site); at(box, site); receptacle(box); not (shut(box)); noticed(box, actor); not (benighted(actor)); memberOf(carrier, actor); awake(carrier); ownedItem(cargo, carrier)

> Then: Assert inside(cargo, box).

#### buy item

*Kyr · action (group, item, itemkind, member, group, place)* · `rule:belongings.buy_item`

- Shown as: Buy {find} for {recipient}
- Takes: 10 minutes
- Costs: 1

> Needs: able(actor); at(actor, site); at(find, site); forSale(find); itemKind(find, form); memberOf(recipient, actor); awake(recipient); soldBy(find, merchant); able(merchant); not (refusesService(merchant, actor)); at(merchant, site); distinct(actor, merchant); quantity(actor, gold) >= price(find)

> Then: Retract at(find, site). Retract forSale(find). Decrease shelf(merchant, form) by 1.

#### equip item

*Kyr · action (group, item, itemkind, member)* · `rule:belongings.equip_item`

- Shown as: Equip {tool} on {wearer}
- Takes: 10 minutes
- Costs: 1

A lamp sold with nothing to burn in it says so (CL-62: a lantern bought before the gate-well was never offered as a light, and neither the sale nor the pack said it wanted oil).

> Needs: able(actor); memberOf(wearer, actor); awake(wearer); ownedItem(tool, wearer); itemKind(tool, form); wearable(form); proficient(wearer, form); not (wearing(tool, wearer))

> Then: nothing changes

#### kindTeaches

*Kyr · relation(itemkind, fact)* · `rule:belongings.kindTeaches`

What reading a kind of thing teaches (Kind … is document teaching bill_read): read where it is carried, once, by a company with light to read by (Quittance's pm 10: a stamp read by an action offered in every room).

#### read item

*Kyr · action (group, item, itemkind, member, fact)* · `rule:belongings.read_item`

- Shown as: Read {page}
- Takes: 10 minutes
- Costs: 1

> Needs: able(actor); memberOf(carrier, actor); awake(carrier); ownedItem(page, carrier); itemKind(page, form); kindTeaches(form, statement); not (knows(actor, statement)); not (benighted(actor))

> Then: Assert knows(actor, statement).

#### use item

*Kyr · action (group, item, itemkind, member, member)* · `rule:belongings.use_item`

- Shown as: Use {dose} on {recipient}
- Takes: 10 minutes
- Costs: 1

> Needs: able(actor); memberOf(carrier, actor); memberOf(recipient, actor); awake(carrier); awake(recipient); ownedItem(dose, carrier); itemKind(dose, form); consumable(form); not (lightsUp(form)); not (fuel(form)); not (food(form)); relieves(recipient, form)

> Then: nothing changes

#### food

*Kyr · relation(itemkind)* · `rule:belongings.food`

Food (a kind its author says is eaten: bread and cheese carried from home) is eaten by whoever carries it, hurt or not, and is the company's meal: one act for it, not a "Use … on" beside an "Eat" (the adit's bait-bag had both).

#### eat item

*Kyr · action (group, item, itemkind, member)* · `rule:belongings.eat_item`

- Shown as: Eat {dose}
- Takes: 10 minutes
- Costs: 1

> Needs: able(actor); memberOf(eater, actor); awake(eater); ownedItem(dose, eater); itemKind(dose, form); food(form)

> Then: Set nextMeal(actor) to (watch(clock) + 144). Retract hungry(actor).

#### light item

*Kyr · action (group, item, itemkind, member)* · `rule:belongings.light_item`

- Shown as: Light {dose}
- Takes: 10 minutes
- Costs: 1

> Needs: able(actor); memberOf(carrier, actor); awake(carrier); ownedItem(dose, carrier); itemKind(dose, form); lightsUp(form); relieves(carrier, form)

> Then: nothing changes

#### douse light

*Kyr · action (group, member)* · `rule:belongings.douse_light`

- Shown as: Put out {carrier}'s light for good
- Takes: 10 minutes
- Costs: 1

A light put out, smothered or pinched out: the dark is the dark again, and what was left of it is spent (the Road's B3: a lantern smothered in a coat stayed lit). It says so before and after: what is left of the light is spent, a torch done with and a lantern's oil with it (the Book of Faces' BOF-28).

What is left of it is spent: a torch put out is done with, and a lantern's oil goes with it.

> Needs: able(actor); memberOf(carrier, actor); awake(carrier); brings(carrier, light)

> Then: nothing changes

#### light lamp

*Kyr · action (group, item, itemkind, item, itemkind, member, member)* · `rule:belongings.light_lamp`

- Shown as: Fill {vessel} from {dose} and light it
- Takes: 10 minutes
- Costs: 1

A lantern is filled and lit: the flask of oil is spent, and burns in it as long as the flask says. The flask may be in another's pack (holder): a lantern bought went to one of the company and its oil to another, and it was never offered to be lit, the dearest thing bought wasted (OR-685, cold plays 1, 3 and 4).

> Needs: able(actor); memberOf(carrier, actor); awake(carrier); ownedItem(vessel, carrier); itemKind(vessel, shape); burns(shape, form); memberOf(holder, actor); awake(holder); ownedItem(dose, holder); itemKind(dose, form); relieves(carrier, form)

> Then: nothing changes

#### transfer item

*Kyr · action (group, item, member, member)* · `rule:belongings.transfer_item`

- Shown as: Give {cargo} to {recipient}
- Takes: 10 minutes
- Costs: 1

> Needs: able(actor); memberOf(carrier, actor); memberOf(recipient, actor); awake(carrier); not (ownedItem(cargo, recipient)); awake(recipient); ownedItem(cargo, carrier)

> Then: nothing changes

#### take from

*Kyr · action (group, item, member, member)* · `rule:belongings.take_from`

- Shown as: Take {cargo} from {carrier} for {recipient}
- Takes: 10 minutes
- Costs: 1

What a companion who has fallen, or cannot stir, was carrying, the others can take.

> Needs: able(actor); memberOf(carrier, actor); memberOf(recipient, actor); not (awake(carrier)); awake(recipient); ownedItem(cargo, carrier)

> Then: nothing changes

#### give

*Kyr · action (group, item, itemkind, member, group, place)* · `rule:belongings.give`

- Shown as: Give {gift} to {recipient}
- Takes: 10 minutes
- Costs: 1

Hand it to someone who has asked for it, or will take it. What they do with it is theirs to decide.

> Needs: able(actor); at(actor, site); able(recipient); at(recipient, site); distinct(actor, recipient); memberOf(carrier, actor); awake(carrier); ownedItem(gift, carrier); itemKind(gift, form); wants(recipient, form); not (valuable(form))

> Then: Assert keeps(recipient, gift).

#### give valuable

*Kyr · action (group, item, itemkind, member, group, place)* · `rule:belongings.give_valuable`

- Shown as: Give {gift} to {recipient}
- Takes: 10 minutes
- Costs: 1

Something of worth given away is not had back: asked before it is done (BTW-07: the deed to the Wainscot was handed over on one touch).

Hand it to someone who has asked for it, or will take it. What they do with it is theirs to decide.

> Needs: able(actor); at(actor, site); able(recipient); at(recipient, site); distinct(actor, recipient); memberOf(carrier, actor); awake(carrier); ownedItem(gift, carrier); itemKind(gift, form); wants(recipient, form); valuable(form)

> Then: Assert keeps(recipient, gift).

#### give back

*Kyr · action (group, item, member, group, place)* · `rule:belongings.give_back`

- Shown as: Give {gift} back to {owner}
- Takes: 10 minutes
- Costs: 1

What was taken in front of its owner can be handed back: they will not forget it, but they need not fight for it.

Hand back what is theirs. They will remember it was taken; they need not fight you for it.

> Needs: able(actor); at(actor, site); able(owner); at(owner, site); memberOf(carrier, actor); awake(carrier); ownedItem(gift, carrier); owns(owner, gift); objected(owner, gift)

> Then: Assert keeps(owner, gift). Retract hostile(owner, actor).

#### sell

*Kyr · action (group, item, itemkind, member, group, place)* · `rule:belongings.sell`

- Shown as: Sell {ware} to {buyer}
- Takes: 10 minutes
- Costs: 1

Someone who buys this kind of thing pays what they said they would, if they have the coin.

> Needs: able(actor); at(actor, site); able(buyer); at(buyer, site); distinct(actor, buyer); memberOf(carrier, actor); awake(carrier); ownedItem(ware, carrier); itemKind(ware, form); pays(buyer, form) >= 1; quantity(buyer, gold) >= pays(buyer, form); not (refusesService(buyer, actor))

> Then: Assert keeps(buyer, ware). Assert realized(ware). Decrease quantity(buyer, gold) by pays(buyer, form). Increase quantity(actor, gold) by pays(buyer, form).

#### sell valuable

*Kyr · action (group, item, itemkind, member, group, place)* · `rule:belongings.sell_valuable`

- Shown as: Sell {ware} to {buyer}
- Takes: 10 minutes
- Costs: 1

Someone who deals in valuables pays half what a thing is worth, if they have the coin.

> Needs: able(actor); at(actor, site); able(buyer); at(buyer, site); distinct(actor, buyer); memberOf(carrier, actor); awake(carrier); ownedItem(ware, carrier); itemKind(ware, form); buysValuables(buyer); valuable(form); dealerPays(form) >= 1; pays(buyer, form) < 1; quantity(buyer, gold) >= dealerPays(form); not (refusesService(buyer, actor))

> Then: Assert keeps(buyer, ware). Assert realized(ware). Decrease quantity(buyer, gold) by dealerPays(form). Increase quantity(actor, gold) by dealerPays(form).

#### sell ware

*Kyr · action (group, item, itemkind, member, group, tradeclass, place)* · `rule:belongings.sell_ware`

- Shown as: Sell {ware} to {buyer}
- Takes: 10 minutes
- Costs: 1

Someone of the trade buys back what they deal in, at half what it is worth, if they have the coin.

> Needs: able(actor); at(actor, site); able(buyer); at(buyer, site); distinct(actor, buyer); memberOf(carrier, actor); awake(carrier); ownedItem(ware, carrier); itemKind(ware, form); dealsIn(buyer, trade); tradeOf(form, trade); not (valuable(form)); dealerPays(form) >= 1; pays(buyer, form) < 1; quantity(buyer, gold) >= dealerPays(form); not (refusesService(buyer, actor))

> Then: Assert keeps(buyer, ware). Assert realized(ware). Decrease quantity(buyer, gold) by dealerPays(form). Increase quantity(actor, gold) by dealerPays(form).

#### appraise

*Kyr · action (group, item, itemkind, member, group, place)* · `rule:belongings.appraise`

- Shown as: Show {ware} to {buyer}
- Takes: 10 minutes
- Costs: 1

A dealer without the coin for a treasure still says what it is worth, and whether to wait or go elsewhere.

Someone who deals in valuables says what a thing is worth, when they have not the coin for it.

> Needs: able(actor); at(actor, site); able(buyer); at(buyer, site); distinct(actor, buyer); memberOf(carrier, actor); awake(carrier); ownedItem(ware, carrier); itemKind(ware, form); buysValuables(buyer); valuable(form); worth(form) >= 1; pays(buyer, form) < 1; quantity(buyer, gold) < worth(form); purse(buyer) >= worth(form); not (appraised(ware, buyer)); not (refusesService(buyer, actor))

> Then: Assert appraised(ware, buyer).

#### appraise beyond

*Kyr · action (group, item, itemkind, member, group, place)* · `rule:belongings.appraise_beyond`

- Shown as: Show {ware} to {buyer}
- Takes: 10 minutes
- Costs: 1

Someone who deals in valuables says what a thing is worth, when it is worth more than they ever have.

> Needs: able(actor); at(actor, site); able(buyer); at(buyer, site); distinct(actor, buyer); memberOf(carrier, actor); awake(carrier); ownedItem(ware, carrier); itemKind(ware, form); buysValuables(buyer); valuable(form); worth(form) >= 1; pays(buyer, form) < 1; purse(buyer) < worth(form); not (appraised(ware, buyer)); not (refusesService(buyer, actor))

> Then: Assert appraised(ware, buyer).

#### put item

*Kyr · action (group, item, member, place)* · `rule:belongings.put_item`

- Shown as: Set down {cargo}
- Takes: 10 minutes
- Costs: 1

> Needs: able(actor); at(actor, site); memberOf(carrier, actor); awake(carrier); ownedItem(cargo, carrier)

> Then: Assert at(cargo, site).

#### lessonFee

*Kyr · measure(group)* · `rule:belongings.lessonFee`

A lesson, for the proof of what the student has done (experience) and, where the mentor asks one, a fee: the capability market's mentors teach for coin (REV-04); an adventure's own may teach for nothing.

#### train member

*Kyr · action (group, group, member, ability, place)* · `rule:belongings.train_member`

- Shown as: Train {student} in {lesson}
- Takes: 60 minutes
- Costs: 1

> Needs: able(actor); able(mentor); distinct(actor, mentor); at(actor, site); at(mentor, site); memberOf(student, actor); awake(student); teaches(mentor, lesson); canTrain(student, lesson); quantity(actor, gold) >= lessonFee(mentor)

> Then: Decrease quantity(actor, gold) by lessonFee(mentor). Increase quantity(mentor, gold) by lessonFee(mentor).

#### mapHad, drawsMaps

*Kyr · relation(group); relation(group)* · `rule:belongings.mapHad`

The map of the land, earned by an ordinary act (the owner, 2 December: "you could earn a map quickly hopefully: l. 3 should probably just come with one, or you could visit a surveyor, or a library"). Each here puts a map of the land in the company's hands, and a map carried is what earns the world map (Earned; CreatureFacts): a way across the hex is the map's alone. mapHad: the company has had one so, and is not given another. The third level's is known by the company's own walking (Earned.drawn), no rule of the world's asked every time someone joins. Neither act is for a company that has the map already, however it came by it (and so neither is asked again as it moves about).

#### buy survey

*Kyr · action (group, group, place)* · `rule:belongings.buy_survey`

- Shown as: Buy a map of the country from {maker}
- Takes: 10 minutes
- Costs: 1

Bought of one who draws them (the first town's surveyor: src/world/surveyors.ts).

A map of the land round about, its roads and landmarks, drawn by one who walks them: five coin.

> Needs: not (earned(actor, the_map)); not (mapHad(actor)); able(actor); company(actor); at(actor, site); able(maker); at(maker, site); drawsMaps(maker); distinct(actor, maker); quantity(actor, gold) >= 5

> Then: Decrease quantity(actor, gold) by 5. Increase quantity(maker, gold) by 5. Assert handed(map, actor). Assert mapHad(actor).

#### copy map

*Kyr · action (group, place)* · `rule:belongings.copy_map`

- Shown as: Copy out the map of the country kept here
- Takes: 60 minutes
- Costs: 1

Copied out where books are kept (a library: what has stood in one has the encyclopedia too).

The country's roads and landmarks, traced from the map kept among the books.

> Needs: not (earned(actor, the_map)); not (mapHad(actor)); able(actor); company(actor); at(actor, site); library(site); not (benighted(actor))

> Then: Assert handed(map, actor). Assert mapHad(actor).

### Standing with people, and what each of them values

Also kept, without comment: esteems, grade, standingWith, rankIn, deedsFor, jobTier.

| Kinds | Relations | Measures | Queries | Rules | Actions |
|---|---|---|---|---|---|
| 5 | 4 | 6 | 4 | 0 | 0 |

#### nature, socialrole, deed, feature

*Kyr · kind; kind; kind; kind* · `rule:world_bonds.nature`

A bond (the owner, 29 November: "I wanted to ally/partner with Orym … or that there was at least a path to companionship"; OR-2520): a person's standing with a company, a measure of the world that rises and falls by what the company does, never a private flag. What raises it is what that person values, and what a person values is their role's (the owner's eco and chancery models, OR-2537; doc/design/direction-2026-11-29-concept-algebra.md): each of the four natures opens into four roles, and each role esteems a deed or two. An act that does a deed for someone raises their standing by what it is worth to anyone, and by one more where they esteem that deed:   Increase standingWith(keeper, actor) by 1. If esteemed(keeper, deed_care), Increase standingWith(keeper, actor) by 1. The town that writes a person writes their nature and role (natureOf, roleOf) and their graded features (grade), all drawn for them; the words for a standing and a grade are the page's (src/ports/person-words.ts).

#### natureOf, roleOf

*Kyr · relation(person: group, n: nature); relation(person: group, r: socialrole)* · `rule:world_bonds.natureOf`

What a company may do for someone. A person's graded features (chancery's), each a grade from one to five; wealth is not among them, since it is the coin a person has (quantity), read where it is said.

#### fabric, tendsFor

*Kyr · measure(place); relation(keeper: group, p: place)* · `rule:world_bonds.fabric`

What has been spent on mending a place, in coin (a shrine's thatch); and who minds a place while its keeper is away.

#### institution

*Kyr · kind* · `rule:world_bonds.institution`

An institution a company can belong to (a town's Company of delvers, its temple, its watch: doc/design/ direction-2026-11-29-anchors.md): its rank in it and the deeds it has recorded of it, measures of the world, never flags of prose (rank 0 is not a member). A job's tier is the rank it asks of whoever takes it.

#### knowsYou

*Kyr · query(person: group, company: group)* · `rule:world_bonds.knowsYou`

The steps of a standing: known to them, warm to the company, trusting it.

### What every world holds before any adventure is in it, and what can be said of it

Also kept, without comment: seatOf.

| Kinds | Relations | Measures | Queries | Rules | Actions |
|---|---|---|---|---|---|
| 1 | 6 | 0 | 0 | 0 | 1 |

#### identity

*Kyr · kind* · `rule:world_canon.identity`

Something every author may name before anyone has built a place for it: a college, a house, a city, a key, an office. Where an adventure builds a place for one, it says so: the House of Doors is seated in its building.

#### partOf, seatedIn

*Kyr · relation(identity, identity); relation(identity, identity)* · `rule:world_canon.partOf`

One identity of another, and where one is seated before it has a place: the House of Doors is the college's, the Rector's office the House's, and the college is seated in Dun Rì.

#### holdsOffice

*Kyr · relation(group, identity)* · `rule:world_canon.holdsOffice`

Who holds an office (the Rector of the House of Doors).

#### befell

*Kyr · relation(fact)* · `rule:world_canon.befell`

A world event (one of the facts of data/imbar) that has befallen: asserted in play, once, and never undone.

#### thresholdOf

*Kyr · relation(place, place)* · `rule:world_canon.thresholdOf`

Where a plane's travellers arrive from elsewhere: its threshold (data/imbar names each plane's).

#### plane shift

*Kyr · action (group, member, place, place, place)* · `rule:world_canon.plane_shift`

- Shown as: Have {caster} cast Plane Shift to {plane}
- Takes: 10 minutes
- Costs: 1

Plane Shift cast outside a fight (GT-02): the caster's spell, for its slot, sets the company down on the plane's threshold (the kernel's travel effect, which the engine carries out: Campaign.carry).

A seventh-level working of the arcane that carries the whole company to another plane of existence, to its threshold.

> Needs: able(actor); at(actor, site); memberOf(caster, actor); awake(caster); canCast(caster, plane_shift); thresholdOf(plane, arrival); not (at(actor, arrival))

> Then: nothing changes

### Rest, mending and lessons

Also kept, without comment: swappable, improvable, learnable, skillOpen, featOpen, fieldUsable, restful, offeredAt, giftEffect, rewardFor, claimed.

| Kinds | Relations | Measures | Queries | Rules | Actions |
|---|---|---|---|---|---|
| 7 | 24 | 2 | 0 | 2 | 12 |

#### restsOn

*Kyr · relation(capability, quality)* · `rule:care.restsOn`

What a capability of a campaign's own rests on, where it says (Initially Assert restsOn(systems, intelligence)): a check of it is made by that quality, as the catalog's skills are by theirs (BX-01's L5).

#### levelOf

*Kyr · measure(member)* · `rule:care.levelOf`

How far a companion has come (their level), for what asks it before it will teach them (a Manual, an order).

#### degree

*Kyr · kind* · `rule:care.degree`

How much a work that reads its reader back (a Manual) raises a quality, outside a level's development (Resolve endow(reader, intelligence, by_two)): never past twenty-five.

#### perk, perkOpen

*Kyr · kind; relation(member, perk)* · `rule:care.perk`

A perk a level gained lets a member take (data/rules/perks.mercy; Advancement.perks, OR-6093).

#### companion

*Kyr · relation(member)* · `rule:care.companion`

One of the player's company who is not the one who plays: a fellow, a recruit, a hireling (kept by the engine). An authored line given to whoever of the company qualifies binds a companion by it, never a slot of a ready-made party: Rule … when memberOf(?m, party) and companion(?m) and awake(?m) and brings(?m, lore) says "{?m} …".

#### fallen, levelDrained, needsCare, canCast, treatable

*Kyr · relation(member); relation(member); relation(member); relation(member, ability); relation(member, ability)* · `rule:care.fallen`

One who falls lies senseless (fallen) until a rest, when they come round or die where they fell (slain).

#### madeWhole

*Kyr · relation(group)* · `rule:care.madeWhole`

Whoever a rule or an act makes whole (Restore x): every hit point, no condition, risen if fallen or dead; the engine does it and forgets that it was asked to (Consequences.restore).

#### struckDead

*Kyr · relation(group)* · `rule:care.struckDead`

Whoever a rule or an act strikes dead (Slay x): no hit point, slain for good (Consequences.slay; BOF-25).

#### field spell

*Kyr · action (group, member, ability, member, place)* · `rule:care.field_spell`

- Shown as: Have {caster} use {technique} on {recipient}
- Takes: 10 minutes
- Costs: 1

A healing, a cleansing or a ward, or a raising of one of the company who has died, used between fights, for its usual cost in mana.

> Needs: able(actor); at(actor, site); memberOf(caster, actor); memberOf(recipient, actor); fieldUsable(technique); awake(caster); awake(recipient)) or (slain(recipient); canCast(caster, technique); treatable(recipient, technique)

> Then: nothing changes

#### woundsBound, bindingTried

*Kyr · relation(member); relation(member)* · `rule:care.woundsBound`

One of the company fallen and not dead has their wounds bound where they lie: the SRD's stabilizing, a Wisdom (Medicine) check against ten, no cure (Standing.senseless). Bound, they come round at the next rest and do not die of it (FieldUse.shock); a try that does not come off is not made again while they lie there, and they need a bed or a healer (OR-6020: Thea down after the boar, and nothing on the page to do for her).

#### bind wounds

*Kyr · action (group, member)* · `rule:care.bind_wounds`

- Shown as: Bind {fallen_one}'s wounds
- Takes: 10 minutes
- Costs: 1

Stop the bleeding and keep them warm. Bound, they come round at the next rest instead of perhaps dying where they fell; no cure reaches them yet.

> Needs: able(actor); memberOf(fallen_one, actor); fallen(fallen_one); not (slain(fallen_one)); not (woundsBound(fallen_one)); not (bindingTried(fallen_one)); not (benighted(actor))

> Then: Assert woundsBound(fallen_one).

#### prepare spell

*Kyr · action (group, member, circle, ability, ability)* · `rule:care.prepare_spell`

- Shown as: Have {caster} prepare {incoming} in place of {outgoing}, in a {tier}
- Takes: 60 minutes
- Costs: 1

An hour of study or prayer. A spell prepared in a slot still ready can be cast at once; in a slot already spent, after the next rest.

> Needs: able(actor); memberOf(caster, actor); awake(caster); swappable(caster, tier, outgoing, incoming)

> Then: nothing changes

#### raise quality

*Kyr · action (group, member, quality)* · `rule:care.raise_quality`

- Shown as: Have {member} raise {quality}
- Takes: 10 minutes
- Costs: 1

Each level gained gives a companion one development: a point of a quality, or a skill their calling teaches. Strength lands blows and Dexterity turns them; Constitution adds hit points at the next level; Intelligence, Wisdom or Charisma feeds a caster's spells and what they can be talked or taught into.

> Needs: able(actor); memberOf(member, actor); awake(member); improvable(member)

> Then: nothing changes

#### learn skill

*Kyr · action (group, member, capability)* · `rule:care.learn_skill`

- Shown as: Have {member} take up {skill}
- Takes: 10 minutes
- Costs: 1

Each level gained gives a companion one development: a point of a quality, or a skill their calling teaches. A skill opens what it is for (a lock picked, a wound bound, a lie told) and counts as trained in every check that rests on it.

> Needs: able(actor); memberOf(member, actor); awake(member); skillOpen(member, skill)

> Then: nothing changes

#### learn spell

*Kyr · action (group, member, ability)* · `rule:care.learn_spell`

- Shown as: Have {member} learn {spell}
- Takes: 10 minutes
- Costs: 1

Each level gained lets a caster add a spell of their tradition, of a level they can cast, to what they know. It can be prepared from then on.

> Needs: able(actor); memberOf(member, actor); awake(member); learnable(member, spell)

> Then: nothing changes

#### take feat

*Kyr · action (group, member, feat)* · `rule:care.take_feat`

- Shown as: Have {member} take up {choice}
- Takes: 10 minutes
- Costs: 1

At the fifth, tenth and fifteenth levels a companion takes up one of their calling's feats. Some rule others out: a knight is no barbarian.

> Needs: able(actor); memberOf(member, actor); awake(member); featOpen(member, choice)

> Then: nothing changes

#### take perk

*Kyr · action (group, member, perk)* · `rule:care.take_perk`

- Shown as: Have {member} take {choice}
- Takes: 10 minutes
- Costs: 1

Each level gained gives a companion a perk: one of a few, by who they are and where they began.

> Needs: able(actor); memberOf(member, actor); awake(member); perkOpen(member, choice)

> Then: nothing changes

#### bury companion

*Kyr · action (group, member, place)* · `rule:care.bury_companion`

- Shown as: Lay {lost} to rest
- Takes: 60 minutes
- Costs: 1

The dead the company cannot have raised it lays to rest, and goes on without them.

A grave dug and words said over it: an hour. They leave the company, and what they carried goes with them.

> Needs: able(actor); at(actor, site); memberOf(lost, actor); slain(lost); not (indoors(site))

> Then: nothing changes

#### rest

*Kyr · action (group, place)* · `rule:care.rest`

- Shown as: Rest and recover at {site}
- Takes: 360 minutes
- Costs: 1

Six hours and a ration, somewhere safe. The living get their strength and mana back, and bleeding is stopped; poison is not mended. Whoever has fallen comes round, or dies where they fell (a d20 and their Constitution against 10). The world does not wait while you sleep.

> Needs: able(actor); at(actor, site); restful(site); quantity(actor, rations) >= 1

> Then: Assert rested(actor). Set restedAt(actor) to watch(clock). Set lastSlept(actor) to watch(clock). Retract weary(actor).

#### rested, restedAt

*Kyr · relation(group); measure(group)* · `rule:care.rested`

Asleep while it lasts: what happens to a company awake in those hours is neither done to it nor told it on waking (LUL-02); whatever comes at it still wakes it, since a threat interrupts the rest. Its ration is the company's meal: one the day's meal has already eaten in the six hours (the next is a day off) is not eaten twice; else it is eaten now, and is the day's meal. A meal eaten while it slept put the next a day after one due in its six hours: at least a day less six hours on.

#### rest_meal

*Kyr · rule* · `rule:care.rest_meal`

> When: rested(?g); nextMeal(?g) < (restedAt(?g) + 108); quantity(?g, rations) >= 1

> Then: Decrease quantity(?g, rations) by 1. Set nextMeal(?g) to (watch(clock) + 144). Retract hungry(?g). Retract rested(?g).

#### rest_fed

*Kyr · rule* · `rule:care.rest_fed`

> When: rested(?g); nextMeal(?g) >= (restedAt(?g) + 108)) or (quantity(?g, rations) < 1

> Then: Retract rested(?g).

#### rest unfed

*Kyr · action (group, place)* · `rule:care.rest_unfed`

- Shown as: Rest and recover at {site}
- Takes: 10 minutes
- Costs: 1

A company with nothing to eat is still offered its rest, and told why it cannot have it.

Six hours and a ration, somewhere safe; and there is no ration left.

> Needs: able(actor); at(actor, site); restful(site); quantity(actor, rations) < 1

> Then: nothing changes

#### learn reward

*Kyr · action (group, reward, member, ability, fact, place)* · `rule:care.learn_reward`

- Shown as: Accept {gift} for {recipient}
- Takes: 10 minutes
- Costs: 1

> Needs: able(actor); at(actor, site); offeredAt(gift, site); memberOf(recipient, actor); awake(recipient); giftEffect(gift, lesson); rewardFor(gift, proof); knows(actor, proof); not (claimed(gift))

> Then: Assert claimed(gift). Retract offeredAt(gift, site). Retract at(gift, site).

### Bodies, places, time and the shared catalog

Also kept, without comment: memberOf, awake, slain, itemKind, ownedItem, knows, hostile, matterOpen, matterDone, at, able, dead, distinct, closed, indoors, settled, peaceable, routed, dark, witnessedAttack, refusesService, capable, brings, serves, unlit, company, pronouns, matterSince, quantity, watch, encounterXp, untilLight, untilMorning, untilDark, untilTurn.

| Kinds | Relations | Measures | Queries | Rules | Actions |
|---|---|---|---|---|---|
| 30 | 66 | 22 | 5 | 6 | 9 |

#### member, item, itemkind, fact

*Kyr · kind; kind; kind; kind* · `rule:world_core.member`

What every world's people, things and knowledge are, declared here so that each package of the shared rules reads only what it declares and the kernel (BX-02): a member of a company, awake or not; a thing, its kind and whose it is; a fact and who knows it; and who is hostile to whom. The rules about them stay where they were (care, belongings, discovery, dominion); a world of talk and votes need not install a fight's to say who is angry.

#### quarter, inQuarter, heartOf

*Kyr · kind; relation(place, quarter); relation(quarter, place)* · `rule:world_core.quarter`

A part of a town (the green, the market, the waterside): the places in it, and the one it is walked to (see data/generation/town/quarters.json). A place keeps its containment; a quarter is only where it lies.

#### ending, reached

*Kyr · kind; relation(ending)* · `rule:world_core.ending`

An ending an author writes (Ending … when … "epilogue"): reached once, and the book closes on it.

#### heading, chapterOpened

*Kyr · kind; relation(heading)* · `rule:world_core.heading`

A chapter of a module's story, opened once (see Chapter).

#### promise, promiseMade, promiseKept, promiseBroken

*Kyr · kind; relation(promise); relation(promise); relation(promise)* · `rule:world_core.promise`

A promise the company makes (see Promise): made, then kept or broken.

#### occasion, matter, situation, incident, occasionBegun, occasionOver

*Kyr · kind; kind; kind; kind; relation(occasion); relation(occasion)* · `rule:world_core.occasion`

An occasion and its matters, taken up in order (see Occasion): begun, a matter open since a watch, done, over.

#### milestone, achieved, merit

*Kyr · kind; relation(milestone); measure(milestone)* · `rule:world_core.milestone`

Something done that a company grows by (Milestone … worth … when …): achieved once, and worth so much experience.

#### difficulty

*Kyr · kind* · `rule:world_core.difficulty`

What a keeper of the deep fears that only its makers' own bane brings: the Stone-Singers' bell, the Wardens' oath. The ring's two: going down and coming up unhurt, on the wire or off a ladder (tumbling); and holding a house with a voice, an instrument or a face (performance). How hard a check is (Resolve check(actor, persuasion, dc_fair)): ten, thirteen, sixteen or nineteen to beat, as the world keeps it (held to Checks.difficulties by test/small/perception-scanned).

#### toBeat

*Kyr · measure(difficulty)* · `rule:world_core.toBeat`

Or a difficulty of a module's own, as hard as its rules set it from what they read (a debt's size, a keeper's temper): Set toBeat(owed_ask) to 10 + owed(party).

#### keenness

*Kyr · measure(group)* · `rule:world_core.keenness`

The company's watch: ten and the perception of its keenest one who can act, the SRD's passive Perception. What is set against a difficulty is noticed only where it meets it (Observe … against dc_fair: OR-4912).

#### terrainkind, terrain

*Kyr · kind; relation(place, terrainkind)* · `rule:world_core.terrainkind`

The lie of the land a region is: what a party's perks of place (an elven tribe in a forest) answer to.

#### landkind, landform

*Kyr · kind; relation(place, landkind)* · `rule:world_core.landkind`

Kinds no generator draws: an authored region says them (a sea of islands, a burning isle, a steaming green coast). The land a stretch of country is (a river's vale, a wood, a mere, a pass): what a chart draws it as. The names are prefixed, as every module shares them and an author's own place may well be called "pass".

#### decks

*Kyr · relation(entity, place)* · `rule:world_core.decks`

A vessel's own decks (decks(hull, hull_site)): a place that is also a thing that is somewhere. Whoever is aboard is, for the map, where she is (see ChartModel.afloat).

#### sizekind, townSize

*Kyr · kind; relation(place, sizekind)* · `rule:world_core.sizekind`

How big a settlement is: what can be seen of it from the road, and what it can spare.

#### within

*Kyr · relation(entity, place)* · `rule:world_core.within`

Someone or something in a place of an area, however deep ("within(party, cherrett_lodging)": the parlour, the stair or her room). Computed, as distinct is, of what is bound: never asserted.

#### yields, breaks

*Kyr · relation(group); relation(group)* · `rule:world_core.yields`

A fight with a band its author says yields (Initially Assert yields(lads).) is a bout, not a killing: it is over at the first fall, and whoever fell gets up. Beaten, the band is routed; the company beaten is yielded to it. A band that breaks runs once half of it is down, and is routed. An author whose fight waits on the band's fall reads routed (the band stays able), and gives it a refuge to go to (Fair Weather's FWR-17, the Quiet in the Sky's QIS-04, the cold review's REV-16). Any other band fights to the death.

#### forewarned

*Kyr · relation(group, group)* · `rule:world_core.forewarned`

A company told of a band before it goes to meet it (the deep's newcomers, as a town has it) meets it ready, as one that drew it out and waited for it does (inhabitants.kyr's awaits; Environment), for as long as the band stands.

#### forewarning_over

*Kyr · rule* · `rule:world_core.forewarning_over`

> When: forewarned(?c, ?g); not (able(?g))

> Then: Retract forewarned(?c, ?g).

#### granted, grantedUntil

*Kyr · relation(group, capability); measure(group, capability)* · `rule:world_core.granted`

What the company can do for a while by what it has done, not by what it carries (a brand lit at the ox fire and held up high: flame, for two hours): Assert granted(party, flame). Set grantedUntil(party, flame) to watch(clock) + 12. It ends when that watch comes; one given no end lasts until it is retracted (the Liberty of the Ice's 23: a brand made in the story could not be what the wolves feared).

#### renounced

*Kyr · relation(group, capability)* · `rule:world_core.renounced`

What the company has renounced for a while, whatever it carries or knows (a card that binds its holder: the Sun's stealth, the High Priestess's deceit; data/rules/arcana.kyr): while it is renounced the company is not capable of it, and no act that asks it is offered.

#### spares

*Kyr · relation(group, group)* · `rule:world_core.spares`

One the company is bound not to strike first (a card's vow: data/rules/arcana.kyr): it is not attacked while it has not fallen on the company.

#### grant_ends

*Kyr · rule* · `rule:world_core.grant_ends`

> When: granted(?c, ?k); grantedUntil(?c, ?k) >= 1; watch(clock) >= grantedUntil(?c, ?k)

> Then: Retract granted(?c, ?k).

#### been

*Kyr · relation(group, place)* · `rule:world_core.been`

Where a company has been: once it has stood somewhere, it knows the place and can find it again.

#### been_there

*Kyr · rule* · `rule:world_core.been_there`

> When: company(?c); at(?c, ?p); not (been(?c, ?p))

> Then: Assert been(?c, ?p).

#### stoodAt, arrivedAt, lingered

*Kyr · relation(group, place); measure(group); measure(group)* · `rule:world_core.stoodAt`

How long the company has stood where it is, in watches since it came (lingered(party) >= 2: twenty minutes and more): a creature that strikes if it lingers, a crowd that notices it under the rail, a door that opens to whoever waits. The Third Night could say none of them without keeping when it came by hand (its friction 15, TTN-15).

#### stood_first

*Kyr · rule* · `rule:world_core.stood_first`

Where it stood as the world began, it has stood since the first watch; anywhere else, since it came.

> When: company(?c); at(?c, ?p); not (stoodAt(?c, ?q))

> Then: Assert stoodAt(?c, ?p).

#### came_here

*Kyr · rule* · `rule:world_core.came_here`

> When: company(?c); at(?c, ?p); stoodAt(?c, ?q); distinct(?p, ?q)

> Then: Assert stoodAt(?c, ?p). Set arrivedAt(?c) to watch(clock).

#### lingers

*Kyr · rule* · `rule:world_core.lingers`

> When: company(?c); stoodAt(?c, ?p); lingered(?c) != (watch(clock) - arrivedAt(?c))

> Then: Set lingered(?c) to (watch(clock) - arrivedAt(?c)).

#### law, law

*Kyr · kind; relation(place, law)* · `rule:world_core.law`

A place's law: everyone in it, or anywhere within it, fights under that condition (a plane where fire burns small, a temple where no blade is drawn). The law names a catalog condition.

#### lightless

*Kyr · relation(place)* · `rule:world_core.lightless`

A place where light dies: only sunlight shows anything there.

#### tolerates

*Kyr · relation(group, group)* · `rule:world_core.tolerates`

One who lets another be: does not bar its way or fall on it (a toll paid, a bribe taken, recruits believed).

#### lair

*Kyr · relation(group, place)* · `rule:world_core.lair`

Where one makes its home (inhabitants: a defensive band fights only for it), read by the kernel's other packages too: what lies there is not gathered up with the rest (belongings' pile, OR-1870).

#### assails

*Kyr · relation(group, group)* · `rule:world_core.assails`

Someone falling on another: on the company, it starts a fight there and then.

#### halts

*Kyr · relation(group, group)* · `rule:world_core.halts`

Someone stopping another where they stand (a challenge, a hold-up): on the company, whatever it was doing is broken off, and it must deal with them.

#### enRoute

*Kyr · relation(group, passage)* · `rule:world_core.enRoute`

A company on the way, between where it set out and where it is going: enRoute(company, by this passage).

#### craft, craft

*Kyr · kind; relation(group, craft)* · `rule:world_core.craft`

The kind of work the company has done (its backgrounds' families): what those who do the same work know it by.

#### surface, earned

*Kyr · kind; relation(group, surface)* · `rule:world_core.surface`

What of the game's own surfaces the company has earned (compactification, the owner, 26 November: "surfaces are earned"): each lens, the map, the encyclopedia and the journal, shown to every client once earned and kept after. The engine writes it (CreatureFacts), never a module, and only by a find (the owner's playtest of 27 November: level alone earns nothing): the map once one of the company carries a map of the land, or has come to the third level (the owner, 2 December: "l. 3 should probably just come with one"); the encyclopedia once it has stood in a library; the journal once one of it has done the work of learning (a scholar, a scribe); the figures (the numbers behind the character page's words) once act I is over. No find grants a lens yet, so none is earned.

#### library

*Kyr · relation(place)* · `rule:world_core.library`

A place where books are kept to be read: having stood in one, the company has the encyclopedia.

#### callingkind, hasCalling

*Kyr · kind; relation(member, callingkind)* · `rule:world_core.callingkind`

The calling each of the company follows (its class): who someone is, not only what they can do. A warrior's arc had asked capable(party, brawn), which a commoner who had learned brawn passed (the Book of Faces' BOF-13).

#### ancestrykind, hasAncestry

*Kyr · kind; relation(member, ancestrykind)* · `rule:world_core.ancestrykind`

The people each of the company is of (their ancestry), for whoever would notice: an elf met by the elf factor had been met as anyone (Mission 20's second round).

#### personaword, persona

*Kyr · kind; measure(member, personaword)* · `rule:world_core.personaword`

Who each of the company is (eco's persona, the owner, 3 December): twenty-six graded words in four quarters, each 1 to 6 and said by its own scale of four (data/generation/tables/persona.json), drawn for them by the person template, keyed by who they are (src/ports/persona.ts). Their wealth is the company's coin and their sway its station, where the world holds one; the rest are as drawn. A script asks `persona(m, persona_valor) >= 4`.

#### manner, manner

*Kyr · kind; relation(group, manner)* · `rule:world_core.manner`

How someone carries themselves, which shows in what they say (Orsino's personalities); and the words they are spoken of in. Someone with no manner given has one all the same (see VoiceContext).

#### asleep

*Kyr · relation(group)* · `rule:world_core.asleep`

Who is awake to the world. A group that the day's round or a spell has put to sleep sees nothing that happens.

#### unseen

*Kyr · relation(group, group)* · `rule:world_core.unseen`

Whether one would see what another does where both are: awake, there, and not hidden from them.

#### threatened

*Kyr · query(a: group)* · `rule:world_core.threatened`

Someone who means the company no good where it is: a long wait or a rest is broken off when one arrives.

#### wait

*Kyr · action (group)* · `rule:world_core.wait`

- Shown as: Wait a while
- Takes: 10 minutes
- Costs: 1

Waiting mends no one, and says so: only rest does (FH-14: a wait had healed nothing and said nothing of it).

A few minutes. Waiting mends no wound; rest does.

> Needs: able(actor)

> Then: nothing changes

#### lie still

*Kyr · action (group)* · `rule:world_core.lie_still`

- Shown as: Lie as you are
- Takes: 10 minutes
- Costs: 1

A company that cannot move (all of it asleep, or held fast) can only lie as it is until it can.

You cannot move. Time passes over you until you can.

> Needs: company(actor); not (able(actor)); not (dead(actor))

> Then: nothing changes

#### wait hour

*Kyr · action (group)* · `rule:world_core.wait_hour`

- Shown as: Wait an hour
- Takes: 60 minutes
- Costs: 1

An hour, ready for whatever comes. Waiting mends no wound; rest does.

> Needs: able(actor)

> Then: nothing changes

#### hour, day, nightCount

*Kyr · measure(clock); measure(clock); measure(clock)* · `rule:world_core.hour`

The hour of the day (0 to 23) and the day since the company came (1, 2…): what people's days are kept by. The night's count (nightCount) is that of the night that falls on that day, from noon until noon the next.

#### dice

*Kyr · measure(entity)* · `rule:world_core.dice`

A die thrown each watch, 1 to 100, for what is left to chance: dice(clock) for the world, and dice(x) for each thing's own, so that what is left to chance in two places, or for two people, does not fall out alike.

#### dayDice, fortune

*Kyr · measure(clock); measure(entity, place)* · `rule:world_core.dayDice`

A thing's fortune at a place for the day, 1 to 100: the same all that day, however long the acts before it took (a road's band, met on a leg: fortune(band, road)), drawn from the day's die (dayDice).

#### season

*Kyr · measure(clock)* · `rule:world_core.season`

The season by the campaign's calendar, when it keeps one: 1 spring, 2 summer, 3 autumn, 4 winter (0: none).

#### sittingOut

*Kyr · relation(group)* · `rule:world_core.sittingOut`

A company sitting out the hours (until first light, until dark) puts its lights out while it waits, as it does to sleep, and lights them again after, with what was left of them (see FieldUse.advance): a candle and a lantern had both burned dry over a night waited out in a cellar under the tower (the fresh playtest of 7 November).

#### wait for light

*Kyr · action (group)* · `rule:world_core.wait_for_light`

- Shown as: Wait until first light
- Takes: the untilLight of the way
- Costs: 1

> Needs: able(actor); dark()

> Then: nothing changes

#### wait for dark

*Kyr · action (group)* · `rule:world_core.wait_for_dark`

- Shown as: Wait until dark
- Takes: the untilDark of the way
- Costs: 1

> Needs: able(actor); not (dark()); untilDark(clock) > 0

> Then: nothing changes

#### watch sky

*Kyr · action (group, place)* · `rule:world_core.watch_sky`

- Shown as: Lie back and watch the sky
- Takes: 10 minutes
- Costs: 1

Fun Friday (20 November; doc/design/fun-fridays.md): the night sky watched for its own sake (stargazing, #266; watching the sky, #114; sitting and thinking, #97). Anywhere out of doors after dark; told by the sky as it is that night (the sign riding this month, the clouds, whose sign it is among the company: src/narrative/night-skies.ts, data/voice/day.json). Nothing is gained but the half hour.

Lie back on the ground, and let half an hour go by under the stars.

> Needs: able(actor); company(actor); at(actor, site); dark(); not (indoors(site))

> Then: nothing changes

#### wait watch

*Kyr · action (group)* · `rule:world_core.wait_watch`

- Shown as: Wait and watch
- Takes: the untilTurn of the way
- Costs: 1

Until someone comes or goes, or something changes here; or until the day turns. It mends no wound.

> Needs: able(actor)

> Then: nothing changes

#### assail

*Kyr · action (group, group, place)* · `rule:world_core.assail`

- Shown as: Fall on {prey}
- Takes: 10 minutes
- Costs: 1

Someone who means harm closes and attacks.

> Needs: able(actor); at(actor, site); at(prey, site); able(prey); distinct(actor, prey); not (peaceable(actor)); not (allied(actor, prey)); not (tolerates(actor, prey)); not (company(actor))

> Then: Assert assails(actor, prey).

#### attack

*Kyr · action (group, group, place)* · `rule:world_core.attack`

- Shown as: Attack {opponent}
- Takes: 10 minutes
- Costs: 1

Once it starts it goes on until one side is down or runs, and whoever falls may not get up.

> Needs: able(actor); able(opponent); distinct(actor, opponent); at(actor, site); reaches(actor, opponent); not (peaceable(opponent)); not (spares(actor, opponent))

> Then: nothing changes

### Shrines, offerings and the favour of the gods

Also kept, without comment: shrineOf, honored, offering.

| Kinds | Relations | Measures | Queries | Rules | Actions |
|---|---|---|---|---|---|
| 2 | 2 | 1 | 0 | 1 | 2 |

#### shrine, faith

*Kyr · kind; kind* · `rule:world_devotion.shrine`

A shrine is a thing kept for a god (an altar, a statue, a spring led into a basin), and a god is of a faith: a domain of Orsino's pantheon, whose blessing the god gives to those who keep the shrine's observance. The faith names are prefixed, as every module shares them and an author may well call a place "light".

#### make offering

*Kyr · action (group, shrine, faith, member, place)* · `rule:world_devotion.make_offering`

- Shown as: Leave an offering, and ask the god's favour for {recipient}
- Takes: 30 minutes
- Costs: 1

Coin left at a shrine and its observance kept, as Orsino's shrines ask. A good god's favour heals a little and another's hurts a little; either goes with the one it was asked for into their next ten turns of fighting, with the blessing of the god's faith. Once a day at each shrine.

> Needs: able(actor); at(actor, site); at(altar, site); shrineOf(altar, devotion); memberOf(recipient, actor); awake(recipient); quantity(actor, gold) >= offering(altar); not (honored(actor, altar))

> Then: Decrease quantity(actor, gold) by offering(altar). Assert honored(actor, altar).

#### keep as kin

*Kyr · action (group, shrine, faith, member, place)* · `rule:world_devotion.keep_as_kin`

- Shown as: Keep the observance at {altar} as one of its own, for {recipient}
- Takes: 30 minutes
- Costs: 1

The Hierophant's card held (data/rules/arcana.kyr, a Major Arcanum): every shrine's observance known, and kept as kin keep it, with no offering.

The Hierophant's card: every shrine's observance known, and kept as kin keep it, with no offering. The god's favour goes with the one it was asked for, as an offering's does. Once a day at each shrine.

> Needs: able(actor); at(actor, site); at(altar, site); shrineOf(altar, devotion); holding(actor, arcanum_hierophant); memberOf(recipient, actor); awake(recipient); not (honored(actor, altar))

> Then: Assert honored(actor, altar).

#### devotion_renewed

*Kyr · rule* · `rule:world_devotion.devotion_renewed`

An observance can be kept again the next day.

> When: untilLight(clock) == 1; honored(?g, ?a)

> Then: Retract honored(?g, ?a).

### Reliable discovery and trusted reports

Also kept, without comment: established, reveals, intact, noticeable, destructible, mayExamine, assumesFalse, trusts, learnedFrom, toldBy, publicPlace, testimony, witnessed, searched.

| Kinds | Relations | Measures | Queries | Rules | Actions |
|---|---|---|---|---|---|
| 1 | 23 | 0 | 0 | 0 | 5 |

#### readIn

*Kyr · relation(group, fact)* · `rule:discovery_rules.readIn`

Known by reading it (a tally, a tablet): the writing's own account, as good as whoever wrote it.

#### toldMatter

*Kyr · relation(group, group)* · `rule:discovery_rules.toldMatter`

Someone has told the company what the matter is where they are (asked "what is the matter?"): only then does it know enough to ask them about the town's particular troubles, its old places and its people (the owner, OR-423: a new life had been offered some seventeen questions about things it had never heard of).

#### staged

*Kyr · relation(place, fact)* · `rule:discovery_rules.staged`

A place where a story is being told (a cart gone off the road, a man under it), and the story: nothing else that could be taken for part of it happens there by chance (a carrier's wheel in the ditch).

#### leadsTo

*Kyr · relation(fact, place)* · `rule:discovery_rules.leadsTo`

What a fact tells of where something is (a site named, a country rumoured beyond a march): known, the place is on the company's map, as told, before it has been there or knows the way.

#### askedOf

*Kyr · relation(fact, group)* · `rule:discovery_rules.askedOf`

A lead and who to ask of it (a notice on a post, a cold chimney): known, it is a lead in the Notes and not an aim; asked, the one asked gives the aim, and the lead's knowing is let go (HP-01, US-07: see Undertakings.leads).

#### clueOn

*Kyr · relation(fact, fact)* · `rule:discovery_rules.clueOn`

A clue and the thread it is one of (a scene script's `(+1 Clue [The Wayworn Cult])`, OR-5630): the thread is a fact too, and its clues are what is known on it.

#### leadsVia

*Kyr · relation(fact, passage)* · `rule:discovery_rules.leadsVia`

The ways a fact tells (the way to a ruin deep in a wood, landmark by landmark): known, the company knows them as if it had walked them, and can set out along them. The way into a place it has been told of it knows already: from where the place's own track starts.

#### stale

*Kyr · relation(fact)* · `rule:discovery_rules.stale`

What was so and is no longer (a child's fever, once it has broken or the child has died): still known to whoever knew it, but no longer passed on as news.

#### examine

*Kyr · action (group, source, fact, place)* · `rule:discovery_rules.examine`

- Shown as: Read {witness}
- Takes: 10 minutes
- Costs: 1

What a source tells is read in it (a notice, a ledger, notches cut in stone), and is said so.

> Needs: able(actor); at(actor, site); at(witness, site); not (benighted(actor)); noticeable(witness); intact(witness); mayExamine(actor, witness); reveals(witness, statement); established(statement); not (learnedFrom(actor, witness, statement))

> Then: Assert knows(actor, statement). Retract assumesFalse(actor, statement). Assert learnedFrom(actor, witness, statement).

#### tell

*Kyr · action (group, group, fact, place)* · `rule:discovery_rules.tell`

- Shown as: Tell {recipient}: {statement}
- Takes: 10 minutes
- Costs: 1

> Needs: able(actor); able(recipient); distinct(actor, recipient); at(actor, site); at(recipient, site); trusts(recipient, actor); knows(actor, statement); established(statement); not (stale(statement)); not (toldBy(recipient, actor, statement))

> Then: Assert knows(recipient, statement). Retract assumesFalse(recipient, statement). Assert toldBy(recipient, actor, statement).

#### ask

*Kyr · action (group, group, source, fact, place)* · `rule:discovery_rules.ask`

- Shown as: Ask {informant} about {topic}
- Takes: 10 minutes
- Costs: 1

They tell you what they know of it.

> Needs: able(actor); able(informant); distinct(actor, informant); at(actor, site); at(informant, site); not (unseen(informant, actor)); testimony(informant, topic); reveals(topic, statement); noticeable(topic); knows(informant, statement); established(statement); not (stale(statement)); not (knows(actor, statement))

> Then: Assert knows(actor, statement). Retract assumesFalse(actor, statement). Assert toldBy(actor, informant, statement).

#### searchedAnywhere

*Kyr · relation()* · `rule:discovery_rules.searchedAnywhere`

Searched indoors, or wherever something reads a search of the place (LookAnswers.searches, the engine's): out of doors a search had found nothing nearly everywhere, and was offered everywhere (the owner, 6 November).

#### search

*Kyr · action (group, place)* · `rule:discovery_rules.search`

- Shown as: Search {site}
- Takes: 20 minutes
- Costs: 1

Go over the whole of the place, a little at a time: the ground, the walls, the backs of things. Twenty minutes, once; what it does not find is not there to be found, and a search the light gives out on is not made.

> Needs: able(actor); at(actor, site); not (benighted(actor)); not (searched(actor, site)); indoors(site)) or ((answers(site, rummaging)) or (searchedAnywhere())

> Then: Assert searched(actor, site).

#### destroy source

*Kyr · action (group, source, place)* · `rule:discovery_rules.destroy_source`

- Shown as: Destroy {witness}
- Takes: 10 minutes
- Costs: 1

Where nothing reads a search of the place, it finds nothing, and says so: twelve of fourteen searches in the boredom census's walks (a cloth-hall, a bakehouse, a byre) ended on the plain words, twenty minutes gone and nothing said of what came of them (BO-03). The place last, where what its name says of where it lies can trail it ("the Black Rhyne, behind the pens"): put before "with care", it read as a name pasted into the sentence (cold play 4, CL-47's 7).

> Needs: able(actor); at(actor, site); at(witness, site); noticeable(witness); intact(witness); destructible(witness)

> Then: Retract intact(witness).

### Who holds what, how a power stands toward a company, and how its agents go about the land

Also kept, without comment: holds, keeps, covets, bywayFrom, bywayTo, knowsWay, travelling, bywayTime.

| Kinds | Relations | Measures | Queries | Rules | Actions |
|---|---|---|---|---|---|
| 1 | 15 | 3 | 1 | 4 | 2 |

#### takesPrisoners, captured

*Kyr · relation(group); relation(group, group)* · `rule:dominion.takesPrisoners`

Those who take prisoners rather than kill (the lord's riders, a reeve's men), and whom they have taken: what happens to a company beaten by them is theirs to say (see Mercy).

#### alarmed, admits

*Kyr · relation(group); relation(group, group)* · `rule:dominion.alarmed`

How a power stands toward a company, kept by the power and obeyed by everyone who serves it: alarmed when something has gone wrong in what it holds; admitting a company to come and go; or hostile to it on sight.

#### admitted

*Kyr · rule* · `rule:dominion.admitted`

> When: admits(?power, ?company); serves(?member, ?power); not (tolerates(?member, ?company)); not (hostile(?power, ?company))

> Then: Assert tolerates(?member, ?company).

#### turned

*Kyr · rule* · `rule:dominion.turned`

> When: hostile(?power, ?company); serves(?member, ?power); tolerates(?member, ?company)

> Then: Retract tolerates(?member, ?company).

#### unadmitted

*Kyr · rule* · `rule:dominion.unadmitted`

> When: hostile(?power, ?company); admits(?power, ?company)

> Then: Retract admits(?power, ?company).

#### tolls

*Kyr · relation(group, place)* · `rule:dominion.tolls`

Who takes a toll where: a collector standing on a road. A road nobody tolls is open; trade on it moves.

#### credit, owes

*Kyr · relation(group, group); measure(group, group)* · `rule:dominion.credit`

Where a power buys on credit, and what it owes there.

#### losses

*Kyr · measure(place)* · `rule:dominion.losses`

What raiders, tithe-takers and foragers have taken from a place.

#### vacant, posts

*Kyr · relation(place); relation(group, group)* · `rule:dominion.vacant`

A stronghold its holder has left. A power that covets it sends the band it posts, by night, and holds it.

#### seized

*Kyr · rule* · `rule:dominion.seized`

> When: vacant(?site); covets(?power, ?site); posts(?band, ?power); able(?power); able(?band); untilLight(clock) == 1

> Then: Retract vacant(?site). Assert holds(?power, ?site). Assert at(?band, ?site).

#### depart

*Kyr · action (group, byway, place, place)* · `rule:dominion.depart`

- Shown as: Set out by {way} toward {destination}
- Takes: 10 minutes
- Costs: 1

Someone who knows the land's old ways leaves for a distant place, and is out of sight until they arrive.

> Needs: able(actor); knowsWay(actor, way); at(actor, origin); bywayFrom(way, origin); bywayTo(way, destination)

> Then: Retract at(actor, origin). Assert travelling(actor, way).

#### arrive

*Kyr · action (group, byway, place)* · `rule:dominion.arrive`

- Shown as: Come by {way} to {destination}
- Takes: the bywayTime of the way
- Costs: 1

> Needs: travelling(actor, way); bywayTo(way, destination)

> Then: Retract travelling(actor, way). Assert at(actor, destination).

### Fire, frost and other elements let loose in a place

Also kept, without comment: exposedTo.

| Kinds | Relations | Measures | Queries | Rules | Actions |
|---|---|---|---|---|---|
| 1 | 3 | 0 | 0 | 1 | 1 |

#### elementVerb

*Kyr · relation(element, verb)* · `rule:world_elements.elementVerb`

What an element does to a thing it reaches, as a try (data/rules/probing.kyr): fire puts it to the flame. Whatever lets fire loose, a torch held to it, a firebomb, a spell, is the same try, and its author answers the try, never what made it (OR-1100: `Event … when tried(webs, burning)`).

#### put_to

*Kyr · rule* · `rule:world_elements.put_to`

A thing put to an element's try where it stands lets the element loose in that place. Written by its try, not any try (tried(?t, ?v)): a rule that reads any try of any thing reads its being looked at too, and every thing in the world then answers a close look (LookAnswers), which put "Look closely at the corn-store padlock" among its tries and a close look among every scene's leads (OR-1462). One rule a try, as elementVerb gains them.

> When: tried(?t, burning); elementVerb(?e, burning); at(?t, ?p); not (exposedTo(?p, ?e))

> Then: Assert exposedTo(?p, ?e).

#### looses

*Kyr · relation(ability, verb)* · `rule:world_elements.looses`

An ability whose harm lets loose an element a try answers (Fire Bolt's fire, burning), written by the engine from the rules domain's shadow of its effects; cast between fights at a thing that suits the try, for its cost (a spell at a thing is offered by the thing, only where it suits the try and the company can cast it: the owner, 26 November).

#### loose at

*Kyr · action (group, member, ability, entity, verb, place)* · `rule:world_elements.loose_at`

- Shown as: Have {caster} cast {technique} at {target}
- Takes: 10 minutes
- Costs: 1

> Needs: able(actor); at(actor, site); memberOf(caster, actor); awake(caster); probeable(target); reaches(actor, target); canCast(caster, technique); looses(technique, way); suits(target, way); not (tried(target, way))

> Then: nothing changes

### The fight's verbs: what an ability does to those in a fight

| Kinds | Relations | Measures | Queries | Rules | Actions |
|---|---|---|---|---|---|
| 2 | 0 | 3 | 0 | 0 | 0 |

#### hp

*Kyr · measure(member)* · `rule:fantasy_fight.hp`

What a fight keeps of each who is in it: its hit points, the creature store's and never a fact of the world. A verb that lowers to it is the fight's to execute (src/effects.ts), as the effect its declaration binds; the world neither writes it nor foresees it (OR-1332). Read with the shared rules by the fantasy rules' verbs alone (src/canon/fantasy-verbs.ts), not installed in a world.

#### resource, resourceHeld

*Kyr · kind; measure(member, resource)* · `rule:fantasy_fight.resource`

What else a fighter keeps and spends: coin, experience, mana, spell slots and a day's uses.

#### damagekind, damageTaken

*Kyr · kind; measure(member, damagekind)* · `rule:fantasy_fight.damagekind`

The harm a fighter takes of a kind (fire, piercing, radiant…), which its defenses answer before its hit points (KindDefenses: a resistance, an immunity, a weakness); the fight's, as its hit points are.

### Fantasy ability verbs

| Kinds | Relations | Measures | Queries | Rules | Actions |
|---|---|---|---|---|---|
| 0 | 0 | 0 | 0 | 0 | 0 |

### What grows where, and what can be gathered from it

| Kinds | Relations | Measures | Queries | Rules | Actions |
|---|---|---|---|---|---|
| 0 | 2 | 0 | 0 | 0 | 1 |

#### grows, crop

*Kyr · relation(scenery); relation(item, scenery)* · `rule:world_growing.grows`

A stand of something that grows (willows over the water, yarrow at the wayside), and what can be gathered from it there a little at a time: each crop an item of the kind it yields, until the stand is stripped.

#### gather

*Kyr · action (group, item, itemkind, scenery, member, place)* · `rule:world_growing.gather`

- Shown as: Gather {find} for {recipient}
- Takes: 10 minutes
- Costs: 1

Cut it, strip it or pick it, and carry it away: what grows wild is anyone's who takes the trouble.

> Needs: able(actor); company(actor); at(actor, site); at(stand, site); grows(stand); crop(find, stand); itemKind(find, form); memberOf(recipient, actor); awake(recipient); not (benighted(actor))

> Then: Retract crop(find, stand). Retract inside(find, stand).

### How creatures that live somewhere answer those who come into it

Also kept, without comment: arrival, plea, greeting, greeted, petted, warned, yielded, warnsFirst, tried_steal_by.

| Kinds | Relations | Measures | Queries | Rules | Actions |
|---|---|---|---|---|---|
| 1 | 33 | 3 | 6 | 23 | 7 |

#### temperament

*Kyr · kind* · `rule:inhabitants.temperament`

A creature's temperament says how it meets a company that comes where it lives. A territorial one warns, then falls on whoever stays; a defensive one warns, and fights only for its lair; a proud one names a price; a savage one falls on you at once; one that lies in ambush strikes unless keen eyes spot it first; an obedient one keeps its post, warning first, and does nothing else; a wary one slinks away, and fights only when cornered in its refuge; a seizing one (bailiffs, the Weights) warns, and then takes whoever stays, with no fight: what follows is the module's (captured). A group of one species takes its species' temperament; a place may give any group one (temper_savage, temper_proud…).

#### temperament

*Kyr · relation(group, temperament)* · `rule:inhabitants.temperament`

A tame creature (a dog, a horse, a cat about a house) knows people: it comes to see who you are, and lets you make much of it.

#### refuge

*Kyr · relation(group, place)* · `rule:inhabitants.refuge`

Where it lives and what it defends; where it goes when beaten or frightened off.

#### beside

*Kyr · relation(group, group)* · `rule:inhabitants.beside`

One of a party that fights beside another (a chief's guards, his shaman, his wolf): a fight with any of them where they stand together is with all of them (src/campaign/beside.ts).

#### matchedBand

*Kyr · relation(group)* · `rule:inhabitants.matchedBand`

A band the deep composed for a company of one (data/generation/deep/rooms.kyrt), read against the company that comes (src/rules/band-match.ts, OR-7545): an author's own fight is met as it was written.

#### warning, onslaught, flinch

*Kyr · relation(group, entity); relation(group, entity); relation(group, entity)* · `rule:inhabitants.warning`

What it does, in the place's own words: its warning, its onslaught, what makes it flinch, how it yields; and how it comes where the company is, said as it comes, before it warns (Arrives).

#### sign, betrayed

*Kyr · relation(group, entity); relation(group, group)* · `rule:inhabitants.sign`

What gives away one that lies in wait, to a company on the way in (see temper_betrayed), and whom it has.

#### withdraw, warnedOff

*Kyr · relation(group, entity); relation(group, group)* · `rule:inhabitants.withdraw`

How it gives ground when it is warned off and has somewhere to go.

#### regreeting

*Kyr · relation(group, entity)* · `rule:inhabitants.regreeting`

What someone says to a company that comes back, in their own words (Greets again).

#### fears, tribute

*Kyr · relation(group, capability); measure(group)* · `rule:inhabitants.fears`

What drives it off (sunlight, flame), and the price a proud one names.

#### engaged_in

*Kyr · relation(group, entity)* · `rule:inhabitants.engaged_in`

What a company has entered into that is not a threat (a hand of cards, a riddle, a performance): asserted as it begins and retracted as it ends; while it stands the frame offers only its own moves and the ways out (Engaged).

#### patience

*Kyr · measure(group)* · `rule:inhabitants.patience`

Plain words for a creature whose place gives it none, by temperament: temper_words_<temperament>_<what>. The same words for a band of more than one, where they differ. And for one who is someone, not something (a robbers' captain): not "it", and no he or she. The watch it waits until, once it has warned, before it comes at whoever stays: the rest of this one, however many small things are done in it.

#### confronts

*Kyr · query(g: group, c: group)* · `rule:inhabitants.confronts`

A company that yielded to it in a bout (see yields) is not set upon again by it.

#### faced

*Kyr · query()* · `rule:inhabitants.faced`

Whether anyone of a temperament stands where a company does: what every rule a temperament meets the company by asks, said first and asked from the company's place (the few there), so that a watch with no one there asks no more of the rest; asked from the temperaments, every rule had gone through all of them every watch (AX-10).

#### temper_shies

*Kyr · rule* · `rule:inhabitants.temper_shies`

Fear comes first: whatever it fears, brought into its presence, drives it back to its refuge.

Says: "{?f}"

> When: fears(?g, ?k); company(?c); together(?g, ?c); capable(?c, ?k); able(?g); refuge(?g, ?r); not (at(?g, ?r)); flinch(?g, ?f)

> Then: Assert at(?g, ?r). Retract assails(?g, ?c). Retract warned(?g, ?c).

#### temper_yields

*Kyr · rule* · `rule:inhabitants.temper_yields`

Beaten, it may beg; then it goes back to its refuge, and comes out again the next day.

Says: "{?p}"

> When: routed(?g); company(?c); together(?g, ?c); able(?g); plea(?g, ?p); not (yielded(?g, ?c))

> Then: Assert yielded(?g, ?c). Assert tolerates(?g, ?c). Retract assails(?g, ?c).

#### temper_falls_back

*Kyr · rule* · `rule:inhabitants.temper_falls_back`

> When: routed(?g); refuge(?g, ?r); not (at(?g, ?r))

> Then: Assert at(?g, ?r).

#### temper_gives_ground

*Kyr · rule* · `rule:inhabitants.temper_gives_ground`

Warned off, one that has somewhere to go gives ground and goes there (PT-32: a warn-off that came off changed nothing, the robbers staying where they stood with the same choices as before).

Says: "{?w}"

> When: warnedOff(?g, ?c); together(?g, ?c); able(?g); refuge(?g, ?r); not (at(?g, ?r)); withdraw(?g, ?w)

> Then: Assert at(?g, ?r). Retract warnedOff(?g, ?c).

#### temper_rallies

*Kyr · rule* · `rule:inhabitants.temper_rallies`

> When: routed(?g); refuge(?g, ?r); at(?g, ?r); untilLight(clock) == 1

> Then: Retract routed(?g).

#### temper_waits_helpless

*Kyr · rule* · `rule:inhabitants.temper_waits_helpless`

Lying where a trap left it, asleep or held, a company is not staying against a warning: whoever warned it waits until it can answer, and then gives it the time it gave (E102: a sleep in the barrow-dead's room had been certain death, with nothing to choose).

> When: warned(?g, ?c); company(?c); not (able(?c)); not (dead(?c)); patience(?g) <= (watch(clock) + 1)

> Then: Set patience(?g) to (watch(clock) + 2).

#### temper_closes

*Kyr · rule* · `rule:inhabitants.temper_closes`

A warning spent: whoever stayed is fallen on (for a defensive one, only in its lair).

Says: "{?o}"

> When: warned(?g, ?c); together(?g, ?c); able(?g); able(?c); not (routed(?g)); not (tolerates(?g, ?c)); not (peaceable(?g)); patience(?g) <= watch(clock); not (temperament(?g, temper_defensive)); not (temperament(?g, temper_seizing)); not (temperament(?g, temper_obedient)); onslaught(?g, ?o)

> Then: Assert assails(?g, ?c). Retract warned(?g, ?c).

#### temper_seizes

*Kyr · rule* · `rule:inhabitants.temper_seizes`

A seizing one takes whoever stayed, and there is no fight (What Tessary Owes' W9: two bailiffs of bronze who cannot be fought were dismantled by a level-three cleric).

Says: "{?o}"

> When: warned(?g, ?c); together(?g, ?c); able(?g); able(?c); not (routed(?g)); not (tolerates(?g, ?c)); not (peaceable(?g)); patience(?g) <= watch(clock); temperament(?g, temper_seizing); onslaught(?g, ?o)

> Then: Assert captured(?g, ?c). Retract warned(?g, ?c).

#### temper_defends

*Kyr · rule* · `rule:inhabitants.temper_defends`

Says: "{?o}"

> When: warned(?g, ?c); temperament(?g, temper_defensive); lair(?g, ?l); at(?c, ?l); at(?g, ?l); able(?g); able(?c); not (routed(?g)); not (tolerates(?g, ?c)); patience(?g) <= watch(clock); onslaught(?g, ?o)

> Then: Assert assails(?g, ?c). Retract warned(?g, ?c).

#### temper_let_go

*Kyr · rule* · `rule:inhabitants.temper_let_go`

> When: warned(?g, ?c); not (together(?g, ?c))

> Then: Retract warned(?g, ?c).

#### temper_warns

*Kyr · rule* · `rule:inhabitants.temper_warns`

The first meeting: a warning stops the company where it stands, whatever it was doing, and it must answer.

Says: "{?w}"

> When: faced(); temperament(?g, ?t); warnsFirst(?t); company(?c); confronts(?g, ?c); not (warned(?g, ?c)); warning(?g, ?w)

> Then: Assert warned(?g, ?c). Assert halts(?g, ?c). Set patience(?g) to (watch(clock) + 1).

#### temper_bars

*Kyr · rule* · `rule:inhabitants.temper_bars`

A keeper of its post bars the way and says so before it strikes: a company that has only just come is not fallen on before it can do anything (Gosse's Company's 14, Low Water's 2). Away from its post it does nothing.

Says: "{?w}"

> When: faced(); temperament(?g, temper_obedient); company(?c); confronts(?g, ?c); lair(?g, ?p); at(?g, ?p); not (warned(?g, ?c)); warning(?g, ?w)

> Then: Assert warned(?g, ?c). Assert halts(?g, ?c). Set patience(?g) to (watch(clock) + 1).

#### temper_keeps_post

*Kyr · rule* · `rule:inhabitants.temper_keeps_post`

Says: "{?o}"

> When: warned(?g, ?c); temperament(?g, temper_obedient); lair(?g, ?p); at(?g, ?p); together(?g, ?c); able(?g); able(?c); not (routed(?g)); not (tolerates(?g, ?c)); patience(?g) <= watch(clock); onslaught(?g, ?o)

> Then: Assert assails(?g, ?c). Retract warned(?g, ?c).

#### temper_falls_on

*Kyr · rule* · `rule:inhabitants.temper_falls_on`

Says: "{?o}"

> When: faced(); temperament(?g, temper_savage); company(?c); confronts(?g, ?c); onslaught(?g, ?o)

> Then: Assert assails(?g, ?c).

#### steal by

*Kyr · action (group, place, place, place)* · `rule:inhabitants.steal_by`

- Shown as: Steal through {thruroom} to {farside}
- Takes: 10 minutes
- Costs: 1

Going in unseen (OR-2095): one who moves quietly takes the company through a room where a band stands that falls on whoever comes (a savage one), and out of it by another way, with no fight: a Stealth check against the room's watch, ten and the Perception of the keenest one standing there (the SRD's passive Perception: Checks.watch). Seen, the company is in the room, and the band falls on it there as on anyone. The band stays where it is, and is there on the way back. Said by the places alone, as what is drawn out is, never by what has not been seen; and one act for a room and the place beyond it, whoever stands there and by whichever ways (two had been two acts of the same words, and the engine refused to draw the page: the reference loop).

One who moves quietly takes the company through, keeping to the dark, and on by the far way. Seen, there is a fight.

> Needs: able(actor); company(actor); at(actor, origin); capable(actor, stealth); mobile(actor); connects(?in, origin, thruroom); passable(?in, actor); equippedInto(actor, ?in, thruroom); at(?b, thruroom); able(?b); temperament(?b, temper_savage); not (tolerates(?b, actor)); not (routed(?b)); connects(?out, thruroom, farside); distinct(farside, origin); passable(?out, actor); equippedInto(actor, ?out, farside); not (tried_steal_by(actor, origin, thruroom, farside))

> Then: Assert at(actor, farside). Assert tried_steal_by(actor, origin, thruroom, farside).

#### waylaid

*Kyr · query()* · `rule:inhabitants.waylaid`

One that lies in wait gives itself away to a company next door, on a way it can see, before it springs: told once, in its kind's words or its own (the novice covenant: GTR-25's "an ambusher's first page is its blow"). Going on in is the company's choice, and it springs as before on one without keen eyes. Whether one that lies in wait stands next door to a company, asked from the company's place (see faced).

#### temper_betrayed

*Kyr · rule* · `rule:inhabitants.temper_betrayed`

Says: "{?s}"

> When: waylaid(); temperament(?g, temper_ambush); company(?c); able(?g); not (routed(?g)); at(?g, ?p); at(?c, ?q); connects(?w, ?q, ?p); visibleTo(?w, ?c); not (tolerates(?g, ?c)); not (betrayed(?g, ?c)); sign(?g, ?s)

> Then: Assert betrayed(?g, ?c).

#### temper_springs

*Kyr · rule* · `rule:inhabitants.temper_springs`

Says: "{?o}"

> When: faced(); temperament(?g, temper_ambush); company(?c); confronts(?g, ?c); not (capable(?c, perception)); not (warned(?g, ?c)); onslaught(?g, ?o)

> Then: Assert assails(?g, ?c).

#### temper_spotted

*Kyr · rule* · `rule:inhabitants.temper_spotted`

Says: "{?w}"

> When: faced(); temperament(?g, temper_ambush); company(?c); confronts(?g, ?c); capable(?c, perception); not (warned(?g, ?c)); warning(?g, ?w)

> Then: Assert warned(?g, ?c). Assert halts(?g, ?c). Set patience(?g) to (watch(clock) + 1).

#### temper_cornered

*Kyr · rule* · `rule:inhabitants.temper_cornered`

Says: "{?o}"

> When: faced(); temperament(?g, temper_wary); company(?c); confronts(?g, ?c); refuge(?g, ?r); at(?g, ?r); onslaught(?g, ?o)

> Then: Assert assails(?g, ?c).

#### temper_slinks

*Kyr · rule* · `rule:inhabitants.temper_slinks`

Says: "{?f}"

> When: faced(); temperament(?g, temper_wary); company(?c); confronts(?g, ?c); refuge(?g, ?r); not (at(?g, ?r)); flinch(?g, ?f)

> Then: Assert at(?g, ?r).

#### temper_greets

*Kyr · rule* · `rule:inhabitants.temper_greets`

A tame one greets whoever comes, once, if it is awake: in its own words (Greets), or as its kind does (data/voice/greet.json).

> When: faced(); temperament(?g, temper_tame); company(?c); together(?g, ?c); alert(?g); not (greeted(?g, ?c)); not (hostile(?g, ?c))

> Then: Assert greeted(?g, ?c). Assert tolerates(?g, ?c).

#### pet

*Kyr · action (group, group, place)* · `rule:inhabitants.pet`

- Shown as: Make much of {animal}
- Takes: 0 minutes
- Costs: 1

A tame creature lets itself be made much of, by anyone it has not taken against.

Crouch down, hold out a hand, scratch behind its ears.

> Needs: able(actor); company(actor); at(actor, site); at(animal, site); temperament(animal, temper_tame); able(animal); not (hostile(animal, actor))

> Then: Assert petted(animal, actor). Assert tolerates(animal, actor). Assert greeted(animal, actor).

#### hears, spokenTo

*Kyr · relation(temperament); relation(group, group)* · `rule:inhabitants.hears`

Words instead of blows, for a band that can be spoken to and will hear words (one that warns, or watches from the edge of the light): talked round, it lets the company be; faced down, it gives way. The one of the company best at it speaks, once; it is rolled only when it could go either way. Talked to badly, a band gives you the rest of the watch to be gone, and then comes at you, never longer than it had given already (a man who had given eight minutes gave fifteen once he had "no more patience": round 9, Q 71); warned off badly, it comes at you at once.

#### talk round

*Kyr · action (group, group, place)* · `rule:inhabitants.talk_round`

- Shown as: Ask {hearers} to let you by
- Takes: 10 minutes
- Costs: 1

> Needs: able(actor); company(actor); at(actor, site); at(hearers, site); able(hearers); talks(hearers); temperament(hearers, ?t); hears(?t); not (tolerates(hearers, actor)); not (assails(hearers, actor)); not (routed(hearers)); not (spokenTo(hearers, actor))

> Then: Assert spokenTo(hearers, actor). Assert tolerates(hearers, actor). Retract warned(hearers, actor).

#### face down

*Kyr · action (group, group, place)* · `rule:inhabitants.face_down`

- Shown as: Warn {hearers} off
- Takes: 10 minutes
- Costs: 1

A deadline already given stands as it was (patience past this watch); one never given is the rest of the next.

> Needs: able(actor); company(actor); at(actor, site); at(hearers, site); able(hearers); talks(hearers); temperament(hearers, ?t); hears(?t); not (tolerates(hearers, actor)); not (assails(hearers, actor)); not (routed(hearers)); not (spokenTo(hearers, actor))

> Then: Assert spokenTo(hearers, actor). Assert tolerates(hearers, actor). Retract warned(hearers, actor). Assert warnedOff(hearers, actor).

#### deceived, seenThrough

*Kyr · relation(group, group); relation(group, group)* · `rule:inhabitants.deceived`

A lie instead of either (OR-1392, the thinking inhabitants' grammar): told you are after what they are after, a band that talks takes the company for its own kind and lets it be, and says what it would say to its own (a deep site's band says what, DeepParley); seen through, it falls on the company at once. Believed, it holds while the company is there; gone, and a night to think it over, the band knows it was lied to, and falls on the company the next time it is met.

#### pass off

*Kyr · action (group, group, place)* · `rule:inhabitants.pass_off`

- Shown as: Tell {hearers} you are after the same thing
- Takes: 10 minutes
- Costs: 1

> Needs: able(actor); company(actor); at(actor, site); at(hearers, site); able(hearers); talks(hearers); temperament(hearers, ?t); hears(?t); not (tolerates(hearers, actor)); not (assails(hearers, actor)); not (routed(hearers)); not (spokenTo(hearers, actor)); not (renounced(actor, deception))

> Then: Assert spokenTo(hearers, actor). Assert tolerates(hearers, actor). Retract warned(hearers, actor). Assert deceived(hearers, actor).

#### lie_found_out

*Kyr · rule* · `rule:inhabitants.lie_found_out`

> When: deceived(?g, ?c); not (together(?g, ?c)); untilLight(clock) == 1

> Then: Retract deceived(?g, ?c). Retract tolerates(?g, ?c). Assert seenThrough(?g, ?c).

#### lie_remembered

*Kyr · rule* · `rule:inhabitants.lie_remembered`

Met again, the break is told and its cause with it: a peace made in talk that falls on the company unsaid had read as a broken promise (RL1, T192: the robbers' captain taken in at T51 attacked a day later; OR-7531).

Says: "A night has gone by since you told {?g} you were after the same thing, and the lie is known. There is no more talking now."

> When: seenThrough(?g, ?c); together(?g, ?c); able(?g); not (assails(?g, ?c))

> Then: Assert assails(?g, ?c).

#### quit

*Kyr · relation(group)* · `rule:inhabitants.quit`

Warned off where it has nowhere of its own to fall back to (a deep site's band, DeepParley), it does not stay to be warned again: once the company has gone, it quits the place, and whoever comes by finds where it was empty.

#### stirs

*Kyr · query(p: place, c: group)* · `rule:inhabitants.stirs`

What changes a deep level's known ground (DeepKnown): a band there that does not let the company be, and a trap set on a way.

#### deepMoved, dugIn

*Kyr · measure(group); relation(group)* · `rule:inhabitants.deepMoved`

Since when a deep band has been where it is (its day), and one that has made a place its own (DeepTime, DeepLoosed).

#### deepHeld

*Kyr · relation(group, place)* · `rule:inhabitants.deepHeld`

The room a band of the deep's newcomers moved into, held by it until it dies or is put to flight (DeepTime).

#### pay tribute

*Kyr · action (group, group, place)* · `rule:inhabitants.pay_tribute`

- Shown as: Pay {lord} the price named
- Takes: 10 minutes
- Costs: 1

A proud creature's price, paid: it lets the company be. Said without a pronoun, which a band and one alike agree with ("Give the footpads what it asks": Hessel friction 8).

A proud creature names a price for letting you pass; paid, it keeps its word.

> Needs: able(actor); company(actor); at(actor, site); at(lord, site); warned(lord, actor); able(lord); temperament(lord, temper_proud); quantity(actor, gold) >= tribute(lord)

> Then: Decrease quantity(actor, gold) by tribute(lord). Increase quantity(lord, gold) by tribute(lord). Assert tolerates(lord, actor). Retract warned(lord, actor).

#### drawable, awaits

*Kyr · relation(group); relation(group, group)* · `rule:inhabitants.drawable`

What can be heard from the next room can be drawn out of it, and met where the company waits for it, ready: the first blow is the company's (see Environment). The follow-up review met a banshee as a fight the moment its room was entered, with no say in how. A place says which of its dwellers will come (drawable). The company awaits what it drew out until it is met: once they part, or it can fight no more, the waiting is over.

#### lurks

*Kyr · relation(group, place)* · `rule:inhabitants.lurks`

What lies in wait in a place, whose sign shows at the mouth of each way to it (the deep sites' ambushes): the page marks the way red to a company that can see it (OR-12).

#### awaiting_over

*Kyr · rule* · `rule:inhabitants.awaiting_over`

> When: awaits(?c, ?g); not (together(?c, ?g))) or (not (able(?g))

> Then: Retract awaits(?c, ?g).

#### drawnFirst

*Kyr · query(lurker: group, whence: place)* · `rule:inhabitants.drawnFirst`

What is in a room is one act to draw out, whoever is there: where the deep's newcomers have moved in (deepHeld) beside a band that was there before them, the one there before comes first. Two bands to draw out of one room had been two acts of the same words, and the engine refused to draw the page at all ("Ambiguous public command"): s4's haulage, its pump's dwellers and the newcomers come in where the cave hounds fell (OR-1950).

#### draw out

*Kyr · action (group, group, place, passage, place)* · `rule:inhabitants.draw_out`

- Shown as: Draw out what is in {whence}, and wait for it here
- Takes: 10 minutes
- Costs: 1

Make a noise at the way in, and step back to meet whatever comes, weapons out.

> Needs: able(actor); company(actor); at(actor, site); drawable(lurker); able(lurker); not (routed(lurker)); at(lurker, whence); drawnFirst(lurker, whence); connects(way, whence, site); visibleTo(way, actor); passable(way, lurker)

> Then: Assert at(lurker, site). Assert awaits(actor, lurker).

### What a company can make of what it carries

Also kept, without comment: remedy.

| Kinds | Relations | Measures | Queries | Rules | Actions |
|---|---|---|---|---|---|
| 1 | 6 | 0 | 0 | 0 | 3 |

#### recipe, takes, takesWith, makes

*Kyr · kind; relation(recipe, itemkind); relation(recipe, itemkind); relation(recipe, itemkind)* · `rule:world_making.recipe`

A way of making one thing of two others one of the company carries (a recipe): willow bark and meadowsweet steeped into a minor potion of healing, dandelion and heather into an antidote, a rag in a flask of lamp oil to throw. What it takes, what it makes, and whether it is a remedy (a mender's work, which can go wrong: the first of what it takes is spoiled) or plain work anyone can do. A recipe is two facts and its entity: add one here, of kinds the catalog has, and it can be made wherever the company has light to work by.

#### undiscovered, knowsRecipe

*Kyr · relation(recipe); relation(group, recipe)* · `rule:world_making.undiscovered`

A recipe nobody has worked out yet is `undiscovered`: it cannot be made until the company has found it (`knowsRecipe`), by trying its two things together (see experiment). Every recipe above is common knowledge, and nothing existing changes.

#### make remedy

*Kyr · action (group, member, recipe, item, itemkind, item, itemkind, itemkind)* · `rule:world_making.make_remedy`

- Shown as: {mk_maker}: make {mk_made} of {mk_first} and {mk_second}
- Takes: 60 minutes
- Costs: 1

Steeped, boiled down and strained, the two are one dose that does what both would, and more: a mender's work, and it can spoil.

> Needs: able(actor); memberOf(mk_maker, actor); awake(mk_maker); not (benighted(actor)); not (undiscovered(mk_recipe))) or (knowsRecipe(actor, mk_recipe); remedy(mk_recipe); takes(mk_recipe, mk_first_kind); takesWith(mk_recipe, mk_second_kind); makes(mk_recipe, mk_made); ownedItem(mk_first, mk_maker); itemKind(mk_first, mk_first_kind); ownedItem(mk_second, mk_maker); itemKind(mk_second, mk_second_kind); distinct(mk_first, mk_second)

> Then: Assert usesUp(actor, mk_first_kind). Assert usesUp(actor, mk_second_kind). Assert handed(mk_made, actor).

#### make plain

*Kyr · action (group, member, recipe, item, itemkind, item, itemkind, itemkind)* · `rule:world_making.make_plain`

- Shown as: {mk_maker}: make {mk_made} of {mk_first} and {mk_second}
- Takes: 10 minutes
- Costs: 1

Plain work, quickly done.

> Needs: able(actor); memberOf(mk_maker, actor); awake(mk_maker); not (benighted(actor)); not (undiscovered(mk_recipe))) or (knowsRecipe(actor, mk_recipe); not (remedy(mk_recipe)); takes(mk_recipe, mk_first_kind); takesWith(mk_recipe, mk_second_kind); makes(mk_recipe, mk_made); ownedItem(mk_first, mk_maker); itemKind(mk_first, mk_first_kind); ownedItem(mk_second, mk_maker); itemKind(mk_second, mk_second_kind); distinct(mk_first, mk_second)

> Then: Assert usesUp(actor, mk_first_kind). Assert usesUp(actor, mk_second_kind). Assert handed(mk_made, actor).

#### experiment

*Kyr · action (group, member, recipe, item, itemkind, item, itemkind)* · `rule:world_making.experiment`

- Shown as: {mk_maker}: try {mk_first} with {mk_second}
- Takes: 60 minutes
- Costs: 1

Two things steeped, ground or bound together to see what they do: the way, if there is one, is learned.

> Needs: able(actor); memberOf(mk_maker, actor); awake(mk_maker); not (benighted(actor)); undiscovered(mk_recipe); not (knowsRecipe(actor, mk_recipe)); takes(mk_recipe, mk_first_kind); takesWith(mk_recipe, mk_second_kind); ownedItem(mk_first, mk_maker); itemKind(mk_first, mk_first_kind); ownedItem(mk_second, mk_maker); itemKind(mk_second, mk_second_kind); distinct(mk_first, mk_second)

> Then: Assert knowsRecipe(actor, mk_recipe).

### The mind's arts: a power that works on the world, not on a fight

| Kinds | Relations | Measures | Queries | Rules | Actions |
|---|---|---|---|---|---|
| 0 | 1 | 0 | 0 | 0 | 1 |

#### feels

*Kyr · relation(group, fact)* · `rule:world_minds.feels`

What someone keeps back under what they say, as it shows to one who reads feeling (a telepath's Empathy): a fact, known to whoever reads it, which what they would tell of it reads (a Topic … when knows(actor, the feeling)).

#### read feeling

*Kyr · action (group, member, group, fact, place)* · `rule:world_minds.read_feeling`

- Shown as: Have {reader} reach for what {person} feels
- Takes: 10 minutes
- Costs: 1

Empathy, while someone talks: their feeling read, for a power point and a minute's quiet, and known.

Empathy: a power point, and a minute's quiet, for the feeling under what they say.

> Needs: able(actor); at(actor, site); at(person, site); addressed(person, actor); memberOf(reader, actor); awake(reader); canCast(reader, empathy); feels(person, feeling); not (knows(actor, feeling))

> Then: Assert knows(actor, feeling).

### Food and sleep

Also kept, without comment: eats, hungry, nextMeal, lastSlept.

| Kinds | Relations | Measures | Queries | Rules | Actions |
|---|---|---|---|---|---|
| 0 | 4 | 2 | 0 | 3 | 0 |

#### sleeps, weary

*Kyr · relation(group); relation(group)* · `rule:world_needs.sleeps`

A company that sleeps grows weary eighteen hours after it last woke from sleep (a bed, a camp, a rest), and stays so until it sleeps again; a weary company fights the worse for it (see Campaign.encounterBattle). A sleep that can be broken (a camp, a rest) has its effects when it ends; a bed at an inn cannot, and has them when it begins, so it sets lastSlept to when the night will end.

#### meal

*Kyr · rule* · `rule:world_needs.meal`

> When: eats(?g); watch(clock) >= nextMeal(?g); quantity(?g, rations) >= 1

> Then: Decrease quantity(?g, rations) by 1. Increase nextMeal(?g) by 144. Retract hungry(?g).

#### hunger

*Kyr · rule* · `rule:world_needs.hunger`

A hungry company fights weary, as a sleepless one does (see Environment.weary).

> When: eats(?g); watch(clock) >= nextMeal(?g); quantity(?g, rations) < 1; not (hungry(?g))

> Then: Assert hungry(?g).

#### weariness

*Kyr · rule* · `rule:world_needs.weariness`

Told by the narrator when it comes (see Narrator.exchange), not said: it does not stop a wait for light.

> When: sleeps(?g); watch(clock) >= (lastSlept(?g) + 108); not (weary(?g))

> Then: Assert weary(?g).

### Passages, obstacles and the condition of things

Also kept, without comment: passageKind, connects, on, guards, state, blocksWhen, harmsWhen, hurtsWith, hurtsInto, revealedBy, wonder, wonderFrom, wonderRarity, wonderFor, needs, changeOf, changeFrom, changeTo, changeKnows, consumes, spends, hobbled, following, travelTime.

| Kinds | Relations | Measures | Queries | Rules | Actions |
|---|---|---|---|---|---|
| 11 | 44 | 2 | 28 | 0 | 6 |

#### scenery

*Kyr · kind* · `rule:world_passages.scenery`

What is seen and changes but is not handled: the weather, a river, a beacon on a far hill.

#### roadway, tookWay

*Kyr · relation(passage); relation(group, passage)* · `rule:world_passages.roadway`

The ways that are road (a road, a bridge, a ford on one), and the way a company last went by.

#### travelMinutes

*Kyr · measure(passage)* · `rule:world_passages.travelMinutes`

A way walked in less than a watch: how many minutes (see ActionTime.minutes).

#### unopened

*Kyr · relation(passage)* · `rule:world_passages.unopened`

A way that opens only while something holds (Passage … opening when …), while it does not.

#### unmarked

*Kyr · relation(passage)* · `rule:world_passages.unmarked`

A way that does not say where it goes, until the company has been there: the decoy of two, said by its own name, "By the left-hand way", not by the room it leads to (Let One Remember's F6, LOR-11).

#### inside, receptacle, closesWhen

*Kyr · relation(entity, entity); relation(entity); relation(entity, condition)* · `rule:world_passages.inside`

Containment: a thing or item inside another, reachable while that one is not shut; a receptacle can take more.

#### strikes

*Kyr · relation(hazard, entity)* · `rule:world_passages.strikes`

A hazard that strikes a company: the world turns it on one of its members (a trap sprung, a stone that falls); one that strikes a member strikes that one (a lesson for the mage, not whoever the dice choose: BOF-37).

#### marvel

*Kyr · relation(entity)* · `rule:world_passages.marvel`

A marvel, the uncanny, as its author declares it (`Marvel.`): a thing a company may meet and wonder at.

#### wonderorigin, wonderrarity, wonderworth

*Kyr · kind; kind; kind* · `rule:world_passages.wonderorigin`

A wonder (`Wonder …` on a thing, OR-440): the thing, and the fact of its discovery; whence it comes, how rare it is, and what it matters for, each a fact of its own, never one score.

#### verb, probeable, suits, tried

*Kyr · kind; relation(entity); relation(entity, verb); relation(entity, verb)* · `rule:world_passages.verb`

What can be tried on a thing (looked over closely, prodded, pried at...), and what has been.

#### answers

*Kyr · relation(entity, verb)* · `rule:world_passages.answers`

What a try or a search can find (LookAnswers, the engine's): a thing with states or contents, or one something reads the looking of, answers a look; a place something reads the searching of answers a search. Two places, so that a module may say it of what it only imports.

#### changeAt

*Kyr · relation(change, place)* · `rule:world_passages.changeAt`

A change only one side reaches (the bar on the cellar side of a door) is made from that place.

#### withheld

*Kyr · relation(change)* · `rule:world_passages.withheld`

A change made only while something holds (Change … when …), while it does not (GTR-07).

#### carries

*Kyr · query(a: group, i: entity)* · `rule:world_passages.carries`

Carrying a particular thing: this key, not any key.

#### meets

*Kyr · query(a: group, n: entity)* · `rule:world_passages.meets`

What a way or a change needs: a skill, a kind of thing, or one particular thing.

#### needsInto

*Kyr · relation(passage, place, entity)* · `rule:world_passages.needsInto`

What a way needs going to one of its ends only (Passage … needing breath going to whelm): GTR-X08.

#### keyholder, barsFrom

*Kyr · relation(group, entity); relation(entity, place)* · `rule:world_passages.keyholder`

Who holds the key to what bars a way, and those who serve them, go through it as if it were open; and so does a company at the other end of a way barred from one end only (`Thing toll … on ladder from foot`: down is free, and only the way up pays; Behind the Wainscot's F5).

#### securedBy, secureWhen

*Kyr · relation(entity, place); relation(entity, condition)* · `rule:world_passages.securedBy`

A place below made sure by the company, a staging point to go down to from above in one act (Descents): a rope left hanging in a shaft, a winding-gear set working (the cold-play review's Wave 2, doc/history/design/cold-play-8-to-8-5-2026-11-27.md). It is sure while the thing that made it so stands as it was left.

#### harmless

*Kyr · query(t: entity)* · `rule:world_passages.harmless`

Something that can do harm, in a state where it does none: a trap gone off, or one made safe.

#### undone

*Kyr · query(t: entity)* · `rule:world_passages.undone`

Something that can bar a way or shut something in, in a state where it does neither: a seal broken, a lid off.

#### onHiddenWay

*Kyr · query(x: entity, a: group)* · `rule:world_passages.onHiddenWay`

A thing hidden until something is known is not there, for a company that does not know it; nor is a thing on a way the company does not know of; nor is someone unseen by it (OR-524: someone hidden where the company stood had been listed among those there, and could be talked to).

#### go

*Kyr · action (group, passage, place, place)* · `rule:world_passages.go`

- Shown as: Take {way} to {destination}
- Takes: the travelTime of the way
- Costs: 1

> Needs: able(actor); at(actor, origin); connects(way, origin, destination); passable(way, actor); equippedInto(actor, way, destination); mobile(actor)

> Then: Assert at(actor, destination). Assert tookWay(actor, way).

#### slip past

*Kyr · action (group, passage, place, place, group)* · `rule:world_passages.slip_past`

- Shown as: Slip past {gatekeeper} by {way}
- Takes: the travelTime of the way
- Costs: 1

Someone who moves quietly takes the company past a watcher without a fight or a bargain. The watcher stays where it is, and will be there on the way back.

> Needs: able(actor); at(actor, origin); connects(way, origin, destination); guards(gatekeeper, way); able(gatekeeper); state(gatekeeper, ?t); blocksWhen(gatekeeper, ?t); not (tolerates(gatekeeper, actor)); at(gatekeeper, origin)) or (at(gatekeeper, destination); capable(actor, stealth); visibleTo(way, actor); not (barred(way)); not (hazardous(way)); equippedFor(actor, way); mobile(actor); equippedInto(actor, way, destination)

> Then: Assert at(actor, destination). Assert tookWay(actor, way).

#### risk

*Kyr · action (group, passage, place, place, entity, hazard, condition, member)* · `rule:world_passages.risk`

- Shown as: Risk {trap}; {victim} goes first
- Takes: the travelTime of the way
- Costs: 1

> Needs: able(actor); at(actor, origin); connects(way, origin, destination); on(trap, way); state(trap, ?s); harmsWhen(trap, ?s); hurtsWith(trap, blow); hurtsInto(trap, after); memberOf(victim, actor); awake(victim); visibleTo(way, actor); not (obstructed(way)); equippedFor(actor, way); equippedInto(actor, way, destination); mobile(actor)

> Then: Assert state(trap, after). Assert at(actor, destination). Assert tookWay(actor, way).

#### changedBy

*Kyr · relation(entity, group)* · `rule:world_passages.changedBy`

Who last changed a thing by one of its own changes, so that a rule can ask who did it: Bettany opening her own lockbox had been taken for someone at it in front of her (What Tessary Owes' W15).

#### byHand

*Kyr · query(a: group, c: change)* · `rule:world_passages.byHand`

Forcing what bars a way, where the company holds its key: a padlock's hasp had been offered to wrench out, and the padlock to pick, to a company with the key in hand (cold play 5, CL-36's 14). A change that needs nothing (a latch lifted) is still anyone's. Held by a key the company carries as much as by the keyholder's word: the Exchange's cellar door was offered to the shoulder beside "Unlock the cellar door with the black key", the key in hand (NP-19). What the company has in hand that is the thing's own way (byHand) is its unlocking, never forcing.

#### keyed

*Kyr · query(a: group, t: entity, o: condition)* · `rule:world_passages.keyed`

Only a means that opens it (its change leaves the thing barring nothing) is a key: a pole held to bring the cutting down on the howe's face had hidden the picks to break it (bound-howe-week).

#### change thing

*Kyr · action (group, change, entity, condition, condition)* · `rule:world_passages.change_thing`

- Shown as: {how}
- Takes: 10 minutes
- Costs: 1

> Needs: able(actor); changeOf(how, thing); changeFrom(how, origin); changeTo(how, result); state(thing, origin); reaches(actor, thing); equippedFor(actor, how); informedFor(actor, how); placedFor(actor, how); not (withheld(how)); not (forcing(actor, how, thing, origin)); not (dead(thing)); not (benighted(actor)); not (consumes(how, ?g)); not (spends(how, ?k))

> Then: Assert state(thing, result). Assert changedBy(thing, actor).

#### change thing spending

*Kyr · action (group, change, entity, condition, condition, item, itemkind, member)* · `rule:world_passages.change_thing_spending`

- Shown as: {how}, using {spent}
- Takes: 10 minutes
- Costs: 1

What it takes is used up doing it.

> Needs: able(actor); changeOf(how, thing); changeFrom(how, origin); changeTo(how, result); state(thing, origin); reaches(actor, thing); equippedFor(actor, how); informedFor(actor, how); placedFor(actor, how); not (withheld(how)); not (forcing(actor, how, thing, origin)); not (dead(thing)); not (benighted(actor)); spends(how, form); memberOf(carrier, actor); awake(carrier); ownedItem(spent, carrier); itemKind(spent, form)

> Then: Assert state(thing, result). Assert changedBy(thing, actor).

#### change thing paying

*Kyr · action (group, change, entity, condition, condition, good)* · `rule:world_passages.change_thing_paying`

- Shown as: {how}
- Takes: 10 minutes
- Costs: 1

Said by the thing's own name ("the Abbess's Eye is used up", not "Elen's the Abbess's Eye").

> Needs: able(actor); changeOf(how, thing); changeFrom(how, origin); changeTo(how, result); state(thing, origin); reaches(actor, thing); equippedFor(actor, how); informedFor(actor, how); placedFor(actor, how); not (withheld(how)); not (forcing(actor, how, thing, origin)); not (dead(thing)); not (benighted(actor)); consumes(how, spent); quantity(actor, spent) >= 1

> Then: Assert state(thing, result). Assert changedBy(thing, actor). Decrease quantity(actor, spent) by 1.

### Company and intention

Also kept, without comment: acceptsEscort, dismissed, thanks.

| Kinds | Relations | Measures | Queries | Rules | Actions |
|---|---|---|---|---|---|
| 0 | 26 | 3 | 1 | 5 | 8 |

#### freedBy, home, cameHome, grateful

*Kyr · relation(group, group); relation(group, place); relation(group); relation(group, group)* · `rule:world_people.freedBy`

Someone taken from home: who set them free, where home is, and what their people will give whoever brings them back. Brought home by a company they are home, and grateful to it, and the thanks are paid.

#### brought_home

*Kyr · rule* · `rule:world_people.brought_home`

> When: following(?person, ?company); home(?person, ?place); at(?person, ?place); not (cameHome(?person))

> Then: Retract following(?person, ?company). Assert cameHome(?person). Assert grateful(?person, ?company). Increase quantity(?company, gold) by thanks(?person).

#### kin, expects

*Kyr · relation(group, group); relation(group, group)* · `rule:world_people.kin`

Who someone is to the one who plays: family (kin), or someone expecting them with a letter or an errand (expects); what they owe someone is dominion's owes. An origin says so at the outset; what people say and do follows it.

#### homeOf, inDebtTo

*Kyr · relation(group, place); relation(group, group)* · `rule:world_people.homeOf`

The settlement the one who plays grew up in, where its people know them (neighbours, not strangers); and someone they owe money, until it is paid.

#### kinship

*Kyr · relation(group, entity)* · `rule:world_people.kinship`

What someone is to the one who plays, in the words the page names them by ("your brother"), where the origin says.

#### willing, hire, travelsWith

*Kyr · relation(group, group); measure(group); relation(group, group)* · `rule:world_people.willing`

Someone who would join the company, once they are willing, for their hire (which may be nothing); and whoever has joined it, who goes where it goes and can be talked to on the way.

#### waitsHere

*Kyr · relation(group, group)* · `rule:world_people.waitsHere`

Someone who joined and was told to wait where they are (see hold_here): theirs to be called on again, for nothing.

#### companyFull

*Kyr · relation(group)* · `rule:world_people.companyFull`

A company of the one who plays and three companions has no room for another (the owner's ruling, 5 December): kept by the engine as its members come and go (see Membership.sized).

#### joinedAs

*Kyr · relation(member, group)* · `rule:world_people.joinedAs`

Who someone who has joined now is among the company's members: they answer on the way only while that member is awake (not fallen, not asleep, not laid to rest).

#### fellow, confided, hushed

*Kyr · relation(member); measure(group); relation(group)* · `rule:world_people.fellow`

A traveller of the country who has joined (a fellow, as against the one who plays): how much of their own story they have told, and whether they have told some tonight. A story is told a part a night.

#### joining, parting, farewelling

*Kyr · relation(group, entity); relation(group, entity); relation(group, entity)* · `rule:world_people.joining`

What someone says on joining the company, or leaving it, in their own words (Joins, Leaves): said instead of the voice tables' (data/voice/join.json, part.json), which speak by what they are to the one who plays.

#### likeness

*Kyr · relation(group, entity)* · `rule:world_people.likeness`

The painting shown beside someone in conversation (Likeness "fisherman"): one of the corpus, for what they do.

#### hush_lifts

*Kyr · rule* · `rule:world_people.hush_lifts`

> When: hushed(?c); not (dark())

> Then: Retract hushed(?c).

#### recruit

*Kyr · action (group, group, place)* · `rule:world_people.recruit`

- Shown as: Ask {recruit} to join the company
- Takes: 10 minutes
- Costs: 1

They come with you from now on: they fight beside you, and what they can do, you can.

> Needs: able(actor); company(actor); able(recruit); distinct(actor, recruit); at(actor, site); at(recruit, site); willing(recruit, actor); quantity(actor, gold) >= hire(recruit); not (companyFull(actor))

> Then: Decrease quantity(actor, gold) by hire(recruit). Retract willing(recruit, actor). Retract at(recruit, site). Assert travelsWith(recruit, actor).

#### lostRetainer

*Kyr · query(r: group)* · `rule:world_people.lostRetainer`

The one order there is, given to whoever has joined the company: stay here (they wait where they are, and are theirs again, no longer the company's members: Membership.depart), and come on (they are the company's again, with no hire to pay twice). What they do meanwhile is their own. One who joined and is dead is given no order (OR-684: "Ask Ellyjobell to stay here" after she died and was buried).

#### hold here

*Kyr · action (group, group, place)* · `rule:world_people.hold_here`

- Shown as: Ask {retainer} to stay here
- Takes: 10 minutes
- Costs: 1

They stay where they are, and wait for you.

> Needs: able(actor); company(actor); at(actor, site); travelsWith(retainer, actor); distinct(actor, retainer); not (lostRetainer(retainer))

> Then: Retract travelsWith(retainer, actor). Assert waitsHere(retainer, actor).

#### call on

*Kyr · action (group, group, place)* · `rule:world_people.call_on`

- Shown as: Ask {retainer} to come on again
- Takes: 10 minutes
- Costs: 1

They take their place with you again.

> Needs: able(actor); company(actor); able(retainer); at(actor, site); at(retainer, site); waitsHere(retainer, actor); not (companyFull(actor))

> Then: Retract waitsHere(retainer, actor). Assert travelsWith(retainer, actor). Retract at(retainer, site).

#### lead

*Kyr · action (group, group, place)* · `rule:world_people.lead`

- Shown as: Ask {companion} to come with you
- Takes: 10 minutes
- Costs: 1

> Needs: able(actor); able(companion); distinct(actor, companion); at(actor, site); at(companion, site); acceptsEscort(companion, actor); not (following(companion, actor))

> Then: Assert following(companion, actor). Retract dismissed(companion, actor).

#### part ways

*Kyr · action (group, group, place)* · `rule:world_people.part_ways`

- Shown as: Let {companion} make their own way
- Takes: 10 minutes
- Costs: 1

> Needs: able(actor); able(companion); at(actor, site); at(companion, site); acceptsEscort(companion, actor); following(companion, actor); not (hobbled(companion))

> Then: Retract following(companion, actor). Assert dismissed(companion, actor).

#### send off

*Kyr · action (group, group, place)* · `rule:world_people.send_off`

- Shown as: Tell {companion} not to wait for you
- Takes: 10 minutes
- Costs: 1

Someone who would come with you, if you led them, can be told not to wait: they go their own way. (A goat that would follow is not told anything.)

> Needs: able(actor); able(companion); at(actor, site); at(companion, site); talks(companion); acceptsEscort(companion, actor); not (following(companion, actor)); not (dismissed(companion, actor)); not (hobbled(companion))

> Then: Assert dismissed(companion, actor).

#### talks, addressed

*Kyr · relation(group); relation(person: group, company: group)* · `rule:world_people.talks`

Talking to someone: the company's attention on one person, until it takes its leave or goes. Anyone who is a person (not an animal or a beast) talks, and anyone with something to be asked (Topic) does. Speaking to them takes no time; they answer it (a greeting, from the voice tables), and what can be put to them is put in it.

#### acquainted

*Kyr · relation(group, group)* · `rule:world_people.acquainted`

Whoever the company has spoken with, for good: someone called a stranger's name until then (Known as "an old man with a pole" when not acquainted(hob, party)) is themselves from the first word and their greeting, whichever way the company came to them (Quittance's ll 17, QTC-A24: one topic taught his name, and a Greets could not).

#### talk to

*Kyr · action (group, group, place)* · `rule:world_people.talk_to`

- Shown as: Talk to {person}
- Takes: 0 minutes
- Costs: 1

Go over and speak to them.

> Needs: able(actor); company(actor); at(actor, site); at(person, site); talks(person); able(person); not (asleep(person)); not (hostile(person, actor)); not (addressed(person, actor)); distinct(actor, person); not (unseen(person, actor))

> Then: Assert addressed(person, actor). Assert acquainted(person, actor).

#### take leave

*Kyr · action (group, group, place)* · `rule:world_people.take_leave`

- Shown as: Take your leave of {person}
- Takes: 0 minutes
- Costs: 1

> Needs: able(actor); at(actor, site); addressed(person, actor)

> Then: Retract addressed(person, actor).

#### asks

*Kyr · relation(person: group, company: group)* · `rule:world_people.asks`

Someone who has put a question to the company that it has not yet answered (packages/kyr-lang/src/put-questions.ts): a question put once, that is answered (Topic … answering), asks it until an answer is given. A word said to them that reads it (an Action with their Speaker that Requires asks(them, actor)) answers it too, however it goes.

#### conversation_ends

*Kyr · rule* · `rule:world_people.conversation_ends`

> When: addressed(?p, ?c); not (together(?p, ?c))

> Then: Retract addressed(?p, ?c).

#### conversation_falls

*Kyr · rule* · `rule:world_people.conversation_falls`

Nor does a conversation outlast whoever it was with falling, nor their turning on the company: nobody dead says goodbye.

> When: addressed(?p, ?c); not (able(?p))

> Then: Retract addressed(?p, ?c).

#### conversation_breaks

*Kyr · rule* · `rule:world_people.conversation_breaks`

> When: addressed(?p, ?c); hostile(?p, ?c)

> Then: Retract addressed(?p, ?c).

### Trying things: looking closely, prodding, prying, burning, pushing, listening

| Kinds | Relations | Measures | Queries | Rules | Actions |
|---|---|---|---|---|---|
| 0 | 0 | 0 | 0 | 3 | 7 |

#### lockwork_suits

*Kyr · rule* · `rule:probing.lockwork_suits`

Opened by art (Knock: `Try opening on it.`; OR-1103): what a lock or bar holds (a change of it needs lockwork) suits the try, and tried, it is changed as that change changes it, as if its lock were picked. Each lockwork change already written is reached so, with no author's edit.

> When: changeOf(?c, ?t); needs(?c, lockwork); probeable(?t); not (suits(?t, opening))

> Then: Assert suits(?t, opening).

#### opened_by_art

*Kyr · rule* · `rule:probing.opened_by_art`

> When: tried(?t, opening); changeOf(?c, ?t); needs(?c, lockwork); changeFrom(?c, ?s); state(?t, ?s); changeTo(?c, ?r)

> Then: Retract state(?t, ?s). Assert state(?t, ?r).

#### look closely

*Kyr · action (group, entity, place)* · `rule:probing.look_closely`

- Shown as: Look closely at {target}
- Takes: 10 minutes
- Costs: 1

Anything that can be handled can be tried, in the ways its look suits (and any its author adds); what it does when tried is the author's (an observation, an event, a rule on tried). A try that finds nothing says so; offering it never reveals anything. Something already undone (a trap gone off, a seal broken, a lid off) is not prodded, pried at, pushed or listened at.

> Needs: able(actor); at(actor, site); probeable(target); reaches(actor, target); not (benighted(actor)); suits(target, looking); answers(target, looking); not (tried(target, looking))

> Then: Assert tried(target, looking).

#### look down

*Kyr · action (group, passage, place, place)* · `rule:probing.look_down`

- Shown as: Look down {way} first
- Takes: 10 minutes
- Costs: 1

A way down that does not come back up is looked down first, from its top, by any who can see (SI-09: a one-way chute was gone down blind): what lies below, and whether anything moves there.

> Needs: able(actor); company(actor); at(actor, site); connects(way, site, downTo); not (connects(way, downTo, site)); visibleTo(way, actor); not (benighted(actor)); not (tried(way, looking))

> Then: Assert tried(way, looking).

#### prod

*Kyr · action (group, entity, place)* · `rule:probing.prod`

- Shown as: Prod {target} with the pole
- Takes: 10 minutes
- Costs: 1

> Needs: able(actor); at(actor, site); probeable(target); reaches(actor, target); not (benighted(actor)); equippedFor(actor, prodding); suits(target, prodding); not (tried(target, prodding)); not (harmless(target)); not (undone(target))

> Then: Assert tried(target, prodding).

#### pry

*Kyr · action (group, entity, place)* · `rule:probing.pry`

- Shown as: Pry at {target} with the bar
- Takes: 10 minutes
- Costs: 1

> Needs: able(actor); at(actor, site); probeable(target); reaches(actor, target); not (benighted(actor)); equippedFor(actor, prying); suits(target, prying); not (tried(target, prying)); not (undone(target))

> Then: Assert tried(target, prying).

#### burn

*Kyr · action (group, entity, place)* · `rule:probing.burn`

- Shown as: Hold a flame to {target}
- Takes: 10 minutes
- Costs: 1

> Needs: able(actor); at(actor, site); probeable(target); reaches(actor, target); equippedFor(actor, burning); suits(target, burning); not (tried(target, burning))

> Then: Assert tried(target, burning).

#### push

*Kyr · action (group, entity, place)* · `rule:probing.push`

- Shown as: Push and pull at {target}
- Takes: 10 minutes
- Costs: 1

> Needs: able(actor); at(actor, site); probeable(target); reaches(actor, target); not (benighted(actor)); suits(target, pushing); not (tried(target, pushing)); not (undone(target))

> Then: Assert tried(target, pushing).

#### listened_again

*Kyr · rule* · `rule:probing.listened_again`

What was heard at a door holds while the company stays by it; gone from it, the ear is free again, and a return may hear the room changed (the listening pin: once a door, ever, had been the old games' opposite).

> When: tried(?door, listening); company(?c); not (reaches(?c, ?door))

> Then: Retract tried(?door, listening).

#### listen

*Kyr · action (group, entity, place)* · `rule:probing.listen`

- Shown as: Listen at {target}
- Takes: 10 minutes
- Costs: 1

Listening wants no light: an ear to a door in the dark is the oldest way to know what is behind it (the owner, 15 November: hearing passes a shut door; the listening pin).

> Needs: able(actor); at(actor, site); probeable(target); reaches(actor, target); suits(target, listening); not (tried(target, listening)); not (undone(target))

> Then: Assert tried(target, listening).

### Lodging, goods and camping

Also kept, without comment: offers, serviceOf, sells, haggledItem, haggled, thanksPricedItem, fee, goodsPrice.

| Kinds | Relations | Measures | Queries | Rules | Actions |
|---|---|---|---|---|---|
| 2 | 13 | 3 | 1 | 6 | 11 |

#### onTheHouse

*Kyr · relation(group, group)* · `rule:world_services.onTheHouse`

A host who owes the company a night for what it did (it brought up what a deep site's makers died for) keeps it as a guest once: the next bed and supper are on the house. (Not "guest": an adventure of its own may say that.)

#### take lodging

*Kyr · action (group, group, service, place)* · `rule:world_services.take_lodging`

- Shown as: Take {service} from {host}
- Takes: the untilMorning of the way
- Costs: 1

A night under a roof: sleep ends weariness, and the company wakes mended and fed.

> Needs: able(actor); able(host); distinct(actor, host); at(actor, site); at(host, site); not (refusesService(host, actor)); not (onTheHouse(host, actor)); offers(host, service); serviceOf(service, lodging); quantity(actor, gold) >= fee(service)

> Then: Decrease quantity(actor, gold) by fee(service). Increase quantity(host, gold) by fee(service). Retract hungry(actor). Increase nextMeal(actor) by 144. Set lastSlept(actor) to (watch(clock) + untilMorning(clock)). Retract weary(actor).

#### take lodging guest

*Kyr · action (group, group, service, place)* · `rule:world_services.take_lodging_guest`

- Shown as: Take {service} from {host}, on the house
- Takes: the untilMorning of the way
- Costs: 1

A night under a roof: sleep ends weariness, and the company wakes mended and fed.

> Needs: able(actor); able(host); distinct(actor, host); at(actor, site); at(host, site); onTheHouse(host, actor); offers(host, service); serviceOf(service, lodging)

> Then: Retract onTheHouse(host, actor). Retract hungry(actor). Increase nextMeal(actor) by 144. Set lastSlept(actor) to (watch(clock) + untilMorning(clock)). Retract weary(actor).

#### keepsRoom

*Kyr · relation(group, place)* · `rule:world_services.keepsRoom`

A room of one's own at an inn, kept by the week (the first-hour beat sheet's checkpoint 7, a home: the first town's room, data/generation/town/room.kyrt): slept in on the week's rent, bed and board, and a better night than a common bed: the company wakes rested, and is weary six hours later than after a night in the common room.

#### sleep own room

*Kyr · action (group, place, place)* · `rule:world_services.sleep_own_room`

- Shown as: Sleep in your own room
- Takes: the untilMorning of the way
- Costs: 1

> Needs: able(actor); at(actor, site); at(actor, keptroom); keepsRoom(actor, keptroom)

> Then: Retract hungry(actor). Increase nextMeal(actor) by 144. Set lastSlept(actor) to ((watch(clock) + untilMorning(clock)) + 36). Retract weary(actor).

#### singsAgain

*Kyr · measure(group)* · `rule:world_services.singsAgain`

Work at an inn: an evening's fetching and carrying for whoever keeps it, for the night's bed and supper on the house; and for one who can hold a room (a bard, or anyone with a tongue for it), a song for the supper, and what the room throws: there had been no work at the inn, and no performance for a bard (the play-structure investigation's PT-14). Both are the host's, for the bed they let: a bed given for nothing beside it (the order's errand's bed in the back, at a shrine that lets a pallet) is no second bargain, and had made each one twice, under the same words (cold play 1 and 4, 25 November: test/small/two-beds). Neither is for a house (station.kyr's genteel: an aristocrat's or a prince's company), which it is beneath. The watch from which one who has sung can sing again: the next evening.

#### work keep

*Kyr · action (group, group, service, place)* · `rule:world_services.work_keep`

- Shown as: Work for {host} for your keep
- Takes: 180 minutes
- Costs: 1

> Needs: able(actor); able(host); distinct(actor, host); at(actor, site); at(host, site); not (refusesService(host, actor)); not (onTheHouse(host, actor)); offers(host, service); serviceOf(service, lodging); fee(service) > 0; not (genteel(actor))

> Then: Assert onTheHouse(host, actor).

#### sing supper

*Kyr · action (group, group, service, place)* · `rule:world_services.sing_supper`

- Shown as: Sing for your supper at {host}'s
- Takes: 60 minutes
- Costs: 1

> Needs: able(actor); able(host); distinct(actor, host); at(actor, site); at(host, site); not (refusesService(host, actor)); offers(host, service); serviceOf(service, lodging); fee(service) > 0; capable(actor, performance); watch(clock) >= singsAgain(actor); not (genteel(actor))

> Then: Set singsAgain(actor) to (watch(clock) + 72). Increase quantity(actor, gold) by 5.

#### take healing

*Kyr · action (group, group, service, place)* · `rule:world_services.take_healing`

- Shown as: Ask {healer} for {service}, {fee(service)} coin
- Takes: 60 minutes
- Costs: 1

> Needs: able(actor); able(healer); distinct(actor, healer); at(actor, site); at(healer, site); not (refusesService(healer, actor)); offers(healer, service); serviceOf(service, healing); quantity(actor, gold) >= fee(service)

> Then: Decrease quantity(actor, gold) by fee(service). Increase quantity(healer, gold) by fee(service).

#### take raising

*Kyr · action (group, group, service, member, place)* · `rule:world_services.take_raising`

- Shown as: Ask {healer} to raise {lost} from the dead
- Takes: the untilMorning of the way
- Costs: 1

A priest who can call the dead back (Orsino's Raise Dead) does it at the shrine, for a great price, through a night's vigil: the companion comes back weak, with half their health, and what killed them gone.

A long vigil at the shrine, a night's worth of hours, and the price of it. They come back with half their health.

> Needs: able(actor); able(healer); distinct(actor, healer); at(actor, site); at(healer, site); not (refusesService(healer, actor)); offers(healer, service); serviceOf(service, raising); memberOf(lost, actor); fallen(lost); quantity(actor, gold) >= fee(service)

> Then: Decrease quantity(actor, gold) by fee(service). Increase quantity(healer, gold) by fee(service).

#### take restoration

*Kyr · action (group, group, service, member, place)* · `rule:world_services.take_restoration`

- Shown as: Ask {healer} to restore {lost}
- Takes: 60 minutes
- Costs: 1

One the dead have drained of levels (a wraith's touch, a vampire's) has them back by a priest's restoration at the shrine: an hour's prayer, for a price; nothing else gives them back.

An hour's prayer at the shrine, and the price of it. Every level the dead took comes back.

> Needs: able(actor); able(healer); distinct(actor, healer); at(actor, site); at(healer, site); not (refusesService(healer, actor)); offers(healer, service); serviceOf(service, restoring); memberOf(lost, actor); levelDrained(lost); quantity(actor, gold) >= fee(service)

> Then: Decrease quantity(actor, gold) by fee(service). Increase quantity(healer, gold) by fee(service).

#### buy goods

*Kyr · action (group, group, good, place)* · `rule:world_services.buy_goods`

- Shown as: Buy one {goods} from {seller}
- Takes: 10 minutes
- Costs: 1

> Needs: able(actor); able(seller); distinct(actor, seller); at(actor, site); at(seller, site); not (refusesService(seller, actor)); sells(seller, goods); quantity(seller, goods) >= 1; quantity(actor, gold) >= goodsPrice(seller, goods)

> Then: Decrease quantity(actor, gold) by goodsPrice(seller, goods). Increase quantity(seller, gold) by goodsPrice(seller, goods). Decrease quantity(seller, goods) by 1. Increase quantity(actor, goods) by 1.

#### haggledWith, haggledDown, haggledUp

*Kyr · relation(group, group); relation(group); relation(group)* · `rule:world_services.haggledWith`

Haggling (the owner, 15 November: a skill check for a better price): one argument with a trader over everything they sell, once, things on a shelf (an item for sale, which is how most of what is sold is sold) and goods by the one alike. A good one, and they ask a coin less for each of their wares, never below one; a poor one, and a coin more, and they will hear no more of it. A haggle for each ware had made a store's trade twenty-one rows longer than its wares, each "Haggle with Soveliss for a lantern" (OR-1852, cold round A1).

#### haggle wares

*Kyr · action (group, group, place)* · `rule:world_services.haggle_wares`

- Shown as: Haggle with {merchant}
- Takes: 10 minutes
- Costs: 1

Argue for a better price on everything they sell, and be heard or not.

> Needs: able(actor); at(actor, site); able(merchant); at(merchant, site); distinct(actor, merchant); not (refusesService(merchant, actor)); haggleable(merchant, site); not (haggledWith(merchant, actor))

> Then: Assert haggledWith(merchant, actor). Assert haggledDown(merchant).

#### haggled_down

*Kyr · rule* · `rule:world_services.haggled_down`

> When: haggledDown(?m); soldBy(?w, ?m); forSale(?w); price(?w) > 1; not (haggledItem(?w))

> Then: Decrease price(?w) by 1. Assert haggledItem(?w).

#### haggled_up

*Kyr · rule* · `rule:world_services.haggled_up`

> When: haggledUp(?m); soldBy(?w, ?m); forSale(?w); not (haggledItem(?w))

> Then: Increase price(?w) by 1. Assert haggledItem(?w).

#### haggled_goods_down

*Kyr · rule* · `rule:world_services.haggled_goods_down`

> When: haggledDown(?m); sells(?m, ?g); goodsPrice(?m, ?g) > 1; not (haggled(?m, ?g))

> Then: Decrease goodsPrice(?m, ?g) by 1. Assert haggled(?m, ?g).

#### haggled_goods_up

*Kyr · rule* · `rule:world_services.haggled_goods_up`

> When: haggledUp(?m); sells(?m, ?g); not (haggled(?m, ?g))

> Then: Increase goodsPrice(?m, ?g) by 1. Assert haggled(?m, ?g).

#### thanksPriced

*Kyr · relation(group, good)* · `rule:world_services.thanksPriced`

A favour remembered in trade: one grateful to a company asks a coin less of it for each of their wares (the remembered-favour pin, CO-16: gratitude had changed words and never a price). Once a ware, and never below one.

#### thanks_priced

*Kyr · rule* · `rule:world_services.thanks_priced`

> When: grateful(?seller, ?company); sells(?seller, ?goods); goodsPrice(?seller, ?goods) > 1; not (thanksPriced(?seller, ?goods))

> Then: Decrease goodsPrice(?seller, ?goods) by 1. Assert thanksPriced(?seller, ?goods).

#### thanks_priced_item

*Kyr · rule* · `rule:world_services.thanks_priced_item`

> When: grateful(?seller, ?company); soldBy(?ware, ?seller); forSale(?ware); price(?ware) > 1; not (thanksPricedItem(?ware))

> Then: Decrease price(?ware) by 1. Assert thanksPricedItem(?ware).

#### unsheltered

*Kyr · relation(place, entity)* · `rule:world_services.unsheltered`

Where a night in the open costs something (the cold on a pass, after dark), and what: the camp says so before it is made (see Exposure).

#### camp

*Kyr · action (group, place)* · `rule:world_services.camp`

- Shown as: Make camp at {site}
- Takes: the untilMorning of the way
- Costs: 1

> Needs: able(actor); at(actor, site); not (indoors(site)); not (settled(site)); not (hungry(actor))

> Then: Set lastSlept(actor) to watch(clock). Retract weary(actor).

### Standing: the lot a life begins in

Also kept, without comment: stationOf.

| Kinds | Relations | Measures | Queries | Rules | Actions |
|---|---|---|---|---|---|
| 1 | 1 | 1 | 2 | 0 | 0 |

#### station

*Kyr · kind* · `rule:world_station.station`

A company's standing (the owner, 29 November, evening: "commoner, hero, aristocrat, prince … increasing difficulty levels"; doc/design/direction-2026-11-29-standing.md): a fact of the world about it, gained or lost by what happens (19 November: "standing is gained or lost through actual world events"), never a mode of the engine. Its word here is station, since standing is a person's regard for the company (bonds.kyr's standingWith). What gates by it asks one condition: a heroic undertaking `not lowly(party)`, an act beneath a house `not genteel(party)`. A world that asserts no station (a hero's, today's start; an authored campaign, a spec's) is lowly and genteel nowhere, so every way stays open as it was.

#### wages

*Kyr · measure(group)* · `rule:world_station.wages`

What the company has earned by its own work, in coin, all told (a commoner is vouched for on it).

### The Venturing Guild's surveys

Also kept, without comment: guild_member, guildHall, guildKeeper, guildRange, guildIssued, guildSurvey, guildWarned.

| Kinds | Relations | Measures | Queries | Rules | Actions |
|---|---|---|---|---|---|
| 0 | 7 | 0 | 3 | 2 | 3 |

#### guild enrol

*Kyr · action (group, group, place)* · `rule:venturing.guild_enrol`

- Shown as: Pay three coin to join the Venturing Guild
- Takes: 0 minutes
- Costs: 1

> Needs: able(actor); guildKeeper(hallkeeper); able(hallkeeper); together(actor, hallkeeper); at(actor, site); guildHall(site); not (unseen(hallkeeper, actor)); quantity(actor, gold) >= 3; not (guild_member(actor))

> Then: Decrease quantity(actor, gold) by 3. Assert guild_member(actor).

#### guild survey

*Kyr · action (group, group, place, item, fact, place)* · `rule:venturing.guild_survey`

- Shown as: Ask {hallkeeper} for a lead to {find}
- Takes: 10 minutes
- Costs: 1

> Needs: able(actor); guild_member(actor); guildKeeper(hallkeeper); able(hallkeeper); together(actor, hallkeeper); at(actor, site); not (unseen(hallkeeper, actor)); guildLead(actor, site, find, report, destination)

> Then: Assert knows(actor, report). Retract assumesFalse(actor, report). Assert toldBy(actor, hallkeeper, report). Assert guildIssued(actor, find).

#### guild no lead

*Kyr · action (group, group, place)* · `rule:venturing.guild_no_lead`

- Shown as: Ask {hallkeeper} for another survey
- Takes: 0 minutes
- Costs: 1

> Needs: able(actor); guild_member(actor); guildKeeper(hallkeeper); able(hallkeeper); together(actor, hallkeeper); at(actor, site); guildHall(site); not (unseen(hallkeeper, actor)); not (guildLead(actor, site, ?find, ?report, ?destination))

> Then: nothing changes

#### guild_survey_outdated

*Kyr · rule* · `rule:venturing.guild_survey_outdated`

> When: guildSurvey(?report, ?find, ?place); not (guildLocated(?find, ?place)); not (recovered(?find)); not (stale(?report))

> Then: Assert stale(?report).

#### guild_survey_warns

*Kyr · rule* · `rule:venturing.guild_survey_warns`

Says: "The Guild's survey is out of date: {?report} The find is no longer there."

> When: guildIssued(?company, ?find); guildSurvey(?report, ?find, ?place); stale(?report); not (guildWarned(?company, ?report))

> Then: Assert guildWarned(?company, ?report).

## Making worlds

A generated world is assembled from a region's geography and kits. A kit is a situation that can be placed: slots it fills from the region (a road with a chokepoint, an inn within four hours), proposals it draws from its tables (who keeps the toll), and the facts it provides once placed. The assembler places a kit only where its slots can be filled, and records every choice it made in the world's report.

### Kits

#### A price on a power

*Kyr* · `kit:bounty`

- Fills: victim (raids(?raider, ?victim)); power (raids(?power, ?victim) and power(?power)); chief (chief(?power, ?chief)); band (band(?power, ?band)); lair (holds(?power, ?lair))
- Draws: patron from bounty_patron by terrain
- Provides: 1 facts
- Modules: 2

> A settlement that a power preys on puts a price on the power's chief. It needs a power some earlier placement established, the settlement that power raids, the people the power acts through, and where it holds out (which the offer puts on the company's map); who offers the money, and what they want for it, is Deem's to propose.

#### A raiders' hold

*Kyr* · `kit:raider_hold`

- Fills: approach (waypoint(?approach)); road (waypoint(?road) and onRoad(?road)); prey (square(?town, ?prey)); area (areaOf(?approach, ?area))
- Draws: hold from raider_hold_shape by terrain; folk from raider_hold_folk by terrain
- Provides: 7 facts
- Modules: 4

> A band that lives by raiding: a hold in wild country off the road, a road they lie in wait on, and a settlement they rob. Where it stands, which road and which settlement are bound to the region; who they are and the shape of their hold are Deem's to propose, and each changes what the company can do about them.

#### A toll on a road

*Kyr* · `kit:toll_road`

- Fills: post (waypoint(?post) and onRoad(?post)); market (square(?town, ?market)); provider (keeper(?provider, ?market))
- Draws: keepers from toll_keepers by terrain
- Provides: 6 facts
- Modules: 2

> A band that has made a stretch of road between two settlements its own: it stops whoever comes and takes a toll, and buys its bread on credit at the nearest inn. While the road is tolled the settlements it joins pay more for their meal and are not restocked; an inn bought empty means the band comes for bread in the night. Where the road runs and which inn feeds it are bound to the region; who keeps the toll is Deem's to propose, and each kind is dealt with differently.

#### A tinker at work

*Kyr* · `kit:tinker`

- Fills: town (settlement(?town)); market (square(?town, ?market))
- Draws: kind from tinker_practitioner by terrain
- Provides: 1 facts
- Modules: 4

> A practitioner of a craft at their characteristic work, and an opportunity for the company to take part (Fun Fridays, 20 November; doc/history/design/fun-fridays-tinker-kit.md): here tinkering, written so that the same pattern serves a carpenter, a cook, a shepherd or a physician. The settlement and its square are bound to the region; who is at the work, and so what the work is, how they take a stranger's help and what comes of it, is Deem's to propose (a travelling tinker, generated, with a child's toy; an apprentice alone with an instrument they have made worse; a master of the craft short of a part; or, wherever someone who lives there already practises the craft, that resident, bound from the ledger and made up by nobody: the old pump on the square). One occasion of the craft to a settlement; each passes: the tinker moves on, the master shuts the shop.

### Frameworks

#### Frontier

*Kyr* · `framework:frontier`

- Places: raiders, toll, price

> A frontier region: besides the troubles its scenarios bring, a band that lives by raiding its roads and farms, another that has made a road its own and tolls it, and a settlement that has put a price on one of them. Kits listed here are placed into every generated region that uses this framework, in order, composed with the campaign's seed when it loads.

## Campaigns

The worlds that ship with the game.

### A Winter in Carth

*Kyr* · `campaign:a-winter-in-carth`

- Regions and sites: gaunt
- Kits placed: —

> The march road brings you up out of the snow-fields to a stone cross where the fell road begins: north over Carth Fell, and down across the white Levels to Gaunt, the walled city of the Minster, three days before the Fast. On the step of the Cross a barefoot old man is mending a sandal he does not need, and beside him a beadle sits with his frozen foot in his hat.

### The Candlewing Road

*Kyr* · `campaign:candlewing`

- Regions and sites: candlewing
- Kits placed: —

> One night a year the candlewings rise out of the Candlewood and go over Wennock green to the Lorn Mere, steering by cold white light. This year the Reeve has hung a hundred white lanterns for a fete. The blind Warden who walks before the host has given away everything she owns.

### The Cradle Across the Cleave

*Kyr* · `campaign:cleave`

- Regions and sites: cleave
- Kits placed: —

> What is asked, and why it matters.

### The Sea Is Late

*Kyr* · `campaign:dryfleet`

- Regions and sites: dryfleet
- Kits placed: —

> The sea left Landfall nineteen years ago, in one tide. Now the mud at the foot of the slipway tastes of salt, and a pilot on the Tern Rise says it comes back at the third dusk, at a gallop. Twelve miles out, five stranded ships have become a town, and one of them is lace.

### The Eel Bell

*Kyr* · `campaign:eelbell`

- Regions and sites: eelbell
- Kits placed: —

> Quillet's tide-bell cracked two winters ago, and seven boats did not come home. In three days the silver eels run on the spring tide, and every boat in the fen will be out in the dark. A deaf founder has a pit, a furnace and no one to hear her bell. Cast it, tune it, hang it, and find someone to ring it.

### The Night of the Glassfall

*Kyr* · `campaign:glassfall`

- Regions and sites: glassfall
- Kits placed: —

> Once in thirty-one years the sky over Cullet lets down every word spoken on its Catchfield last time, as glass. It is tonight. Someone in the town was born in the last one, and wants to know what was said.

### The Going Bank

*Kyr* · `campaign:goingbank`

- Regions and sites: goingbank
- Kits placed: —

> The east bank of the Gape is walking to the sea, with Ketter on it. Three days are left before the grass-rope bridge parts, and a wedding is to be held on it at the third dusk.

### Gosse's Company

*Kyr* · `campaign:gosses-company`

- Regions and sites: wending, players, pentrice, westmarch
- Kits placed: —

> A company of travelling players is stuck on the green at Wending Cross with its wagon chained to a post, on its way west over the march to the Trial of the Wheel at Pentrice, where three companies play three nights and the best is given a house for ever. You have a little coin and no particular plans.

### Half the Hive

*Kyr* · `campaign:half-the-hive`

- Regions and sites: hume
- Kits placed: —

> The drove road climbs out of the lowland hedges onto the Wold, where four hundred people live inside a honeycomb under a cliff and belong to bees as big as hounds by the smell of their queen. The limes are in flower. The old queen is about to swarm, and when she goes, half the town will walk out behind her and never come back. The Searchers who must find them a new home are short of hands, and have sent a notice down to Smoke End: any who can walk and look.

### A Whale on Skelder Moor

*Kyr* · `campaign:haywad`

- Regions and sites: haywad
- Kits placed: —

> A sky-whale has lain dead on Skelder Moor for eleven years, with a village built against her. She has a heart, and it is quickening.

### The Banns at Hessel

*Kyr* · `campaign:hessel`

- Regions and sites: hessel
- Kits placed: —

> The south road comes down to the river Lim, and on the far side Hessel goes up its hill in tiers of steam and honey-coloured stone: the spa where the old come to be mended and the young to be married, in the last four days of its Season. You have a little money, no letters of introduction, and nothing to do there but see it.

### A Voice for Hexworth

*Kyr* · `campaign:hexworth`

- Regions and sites: hexworth
- Kits placed: —

> Long Margery, the bell that has called Hexworth's peat-cutters home across the Sour Edge for thirty-eight winters, cracked on Tuesday night with nobody near her. Her founder is seventy-one and hears nothing above a hum, and her hands have begun to shake. The cutters come off the moor on the fourth evening, and the fog comes with them. A bell is made of what a town gives it: ask carefully, and mind what goes in.

### Hold One Season

*Kyr* · `campaign:hold-one-season`

- Regions and sites: season
- Kits placed: —

> You owe the Cutters' Mutual fourteen felt-lengths. Your uncle Garret walked into an open granary vault under the glass last autumn and has stood in its light ever since, alive. The Mutual's Master will halve your debt the day he walks into her hall on his own feet.

### Behind the Wainscot

*Kyr* · `campaign:hollins`

- Regions and sites: hollins
- Kits placed: —

> In the western hills there is a house twelve times the size of a house, shut three hundred years; people of your own size have lived in its walls all that time, having come in by the letterbox. Four days ago the giantess who owns it came home to die. Her companion has put up a notice in the village on the doorstep: WANTED, A RATCATCHER.

### The Late Thunder

*Kyr* · `campaign:latethunder`

- Regions and sites: latethunder
- Kits placed: —

> Eleven years ago lightning struck an oak above Brattle and its thunder never came. It has been walking down the Long Field since, a yard a day, and it reaches the green on the third evening. Find out what it is, and decide what the village does when it arrives.

### The Mild Intention

*Kyr* · `campaign:leaven`

- Regions and sites: leaven
- Kits placed: —

> Corsey has baked flat cakes for nineteen days. Its Master Baker waits on the Maing quay with a crock of living sour starter, and a sloop must carry it forty miles over the salt of a drained lake. The pilot is going deaf on one side, and the Weatherwife hunts the Pan.

### The Leaving Supper

*Kyr* · `campaign:leaving`

- Regions and sites: leaving
- Kits placed: —

> What is asked, and why it matters.

### The Road the Star Came Down

*Kyr* · `campaign:let-one-remember`

- Regions and sites: corrow
- Kits placed: —

> Ninety years after the star at the bottom of the Well got up and went after the jewel, the floating mountain the Corrow calls Hightown is drifting on its chain toward the lake it was lifted out of, the memory-stones are going blank, and lost things are coming home. Something in the grey country beyond the Seam is gathering itself a syllable at a time, and a new star is brightening over the Teskarn. It begins in the Stake ruins in the last week of autumn; it ends at the end of the road the star came down. Choose three companions.

### Low Water

*Kyr* · `campaign:low-water`

- Regions and sites: lowwater
- Kits placed: —

> Ammerlin goes down the inside of an old crater in four terraces, and its life is the water of the Stair. For three years the Mere at the bottom has been falling, and everybody in the city has a reason, and every reason is also a claim on somebody else's water. The Office of Measures has engaged you as Independent Assessor, because nobody who lives there can be neutral. Choose three companions.

### Act Three at Lowlight

*Kyr* · `campaign:lowlight`

- Regions and sites: lowlight
- Kits placed: —

> Once in thirty-one years the sea goes out from the Pellmouth Flats and a drowned theatre stands open under the stars. The play inside it has never had its third act. The Bore comes back at an hour the almanac gets wrong.

### The Long Muster's Road

*Kyr* · `campaign:muster`

- Regions and sites: muster
- Kits placed: —

> Thirty miles of road the Aeneans built in a season and the mountains have taken back in eleven hundred years: bridges down, galleries fallen, mansios roofless. At its far end, they say, someone still lights the lamps. You come with one companion; who else comes is met on the road. Decide what to carry.

### When the Moths Are Late

*Kyr* · `campaign:ombry`

- Regions and sites: ombry
- Kits placed: —

> The lampmoths sit on the Lantern Scarp and will not come down. The old Caller who answered them is dead, and the moths go over the ridge at two in the morning.

### Over Exall

*Kyr* · `campaign:overexall`

- Regions and sites: overexall
- Kits placed: —

> A drift-whale has hung itself by the lip on the steeple of Exall, and sinks a house-height every dusk. In three days it will be on the roofs. A woman of ninety-one calls it Candlemas, and says it has been here before.

### A Parliament of Books

*Kyr* · `campaign:parliament-of-books`

- Regions and sites: calamy
- Kits placed: —

> Calamy is a city of paper at the mouth of the Calam, where the tide turns the mills twice a day and every household keeps a book that knows it. Its books are entangled with its money, its law, its prayers and its quarrels, and lately some of them have begun to talk. In nine days it is the Kindling, when the city burns last year's almanacks to light the new year in.

### The Pitch of the Glass

*Kyr* · `campaign:pitchpass`

- Regions and sites: pitchpass
- Kits placed: —

> What is asked, and why it matters.

### Quittance

*Kyr* · `campaign:quittance`

- Regions and sites: quittance
- Kits placed: —

> Quittance burned to the ground ninety-four years ago and was rebuilt on credit, and now every house in it wears a plate over the door to say which Office of Assurance will put it out. The Offices need adjusters, because the Tables say the fires are falling, and the Receipt that renews the city's Founding Policy, hung on the Cinderwall every Reckoning, was the colour of milk last year. Reckoning is in nine days. You have a little money, and nothing that has been insured.

### The Rain-Gourd

*Kyr* · `campaign:raingourd`

- Regions and sites: raingourd
- Kits placed: —

> On Lantana Cay it is the end of the dry, and the ship that brought you waits on a wind that comes with the rains. Up the hill above Palla an old woman has carried the rain-gourd to the falls every year for fifty years. This year her hip will not.

### Rejoinder

*Kyr* · `campaign:rejoinder`

- Regions and sites: rejoinder
- Kits placed: —

> Rejoinder stands on the lip of the Reply, a canyon that gives back whatever is shouted into it after a year. Tonight is Return Night: the year's voices come back in the order they were shouted, each to the cairn it left from. A widow wants wool for hers. A Caller has sent a proposal to the wrong cairn. A farmer's son has come home to hear whether he was ever called. Nobody in Rejoinder may tell anybody anything, and you are strangers.

### The Ridge Race

*Kyr* · `campaign:ridgerace`

- Regions and sites: ridgerace
- Kits placed: —

> Thackrow's roofs touch from the tithe barn to the Minster, and on the second day of the fair the town races along the tops of them to a bronze cock. Whoever touches it may ask the town for one thing. A house on the course has been shut to the Race for nine years.

### The Rose of Orlane

*Kyr* · `campaign:romance`

- Regions and sites: romance
- Kits placed: —

> Climb to a ruined abbey, rescue three treasure-seekers, face the dragon on its hoard and recover a book whose pages teach fire and rain.

### Three Nights at Sallowfield

*Kyr* · `campaign:sallowfield`

- Regions and sites: sallowfield
- Kits placed: —

> The coach has cracked its axle at a ford, and the smith says three days. A company of unpaid soldiers has been seen on the east road. You come with one companion; who else comes is met on the road. Decide what a stranded passenger owes a village.

### The Looking-Water

*Kyr* · `campaign:sennow`

- Regions and sites: sennow
- Kits placed: —

> Once a year the tarn at Sennow stills and shows next year's sky. Tonight is the night. The Rì's lamp at the Gate, which will save the drovers' road, is riveted tomorrow at one.

### The Seventh Dark

*Kyr* · `campaign:seventhdark`

- Regions and sites: seventhdark
- Kits placed: —

> Once in seven years Selve puts out every light so that the moths can rise from its meadow, and the blind lead the sighted through the dark. Tonight is the night, and four lights still burn.

### Fair Weather

*Kyr* · `campaign:skeel`

- Regions and sites: skeel
- Kits placed: —

> You have walked the coast road for a week with a little money and no reason to stop. This morning it comes over the shoulder of a down, and below you is the Gannet Reach: nine miles of shining sand, or of shining sea, depending on the hour, with islands in it, and a town of grey roofs on the near headland, and out on the sands a ship lying on her side.

### The Light on Scarth Holm

*Kyr* · `campaign:skerrow`

- Regions and sites: skerrow
- Kits placed: —

> A causeway dries for three hours at noon and a lighthouse stands at the end of it. You are going to cross, because the road you are on goes that way, and because you were told you could be back by two. Choose three companions, and decide what you carry.

### The Skirl

*Kyr* · `campaign:skirl`

- Regions and sites: skirl
- Kits placed: —

> The Skirl is a gorge with a wind in it that never stops, and a bridge that stands only while it is sung. A wedding waits at the lip. The cantor who raises the Span is sure her voice is not the trouble, and she is right.

### The Still Hours

*Kyr* · `campaign:stillhours`

- Regions and sites: stillhours
- Kits placed: —

> Every thirty-one years the Sellow Wood gets up at nine at night and walks east through Haywad. It goes round what stands still and through what moves. The Marshal of the Way is hiring strangers to hold the village's doorways, and the girl the wood left on a step thirty-one years ago means to go with it.

### The Calf in the Tail-Race

*Kyr* · `campaign:tailrace`

- Regions and sites: tailrace
- Kits placed: —

> A whale calf is wedged in the tail-race of Tolt's tide-mill, and the Rì's gauger is coming with a copper to boil it. The year's spring tide tops on the third night, and its mother is waiting past the bar.

### Tallow Deep

*Kyr* · `campaign:tallow`

- Regions and sites: tallow
- Kits placed: —

> A pale ridge with a village at its foot swallows a river, and the river comes out nine miles round. In between there is a mine the Company left in a season, a waterworks the legions built, and something older than either. Choose three companions, and decide how to go in.

### The Book of Faces

*Kyr* · `campaign:the-book-of-faces`

- Regions and sites: ombra
- Kits placed: —

> Ombra is a city of masks. Between the Third Bell and the Ninth nobody in it is anybody: bakers are Cockles, ferrywomen Gulls, and to say aloud who is under a mask is the one crime the city will not forgive. The Registrar, who kept the Book of Faces, lies dead in her chapel in her white mask, and the Book is gone, and in nine days, if the Drawing is not held, every Office in Ombra dissolves at midnight. The law has one lawful move left: to hire a Bare, a stranger who is no one, to look at what no one may. You have fourteen coin, and the delta road under your feet.

### The Dorothea

*Kyr* · `campaign:the-dorothea`

- Regions and sites: dorothea
- Kits placed: —

> At the end of the coast road lies Tolleth, a harbour full of masts, and out beyond the harbour mouth an island nobody goes to unless they must. The ketch Dorothea sails for it on the noon ebb. Choose three companions.

### The Grand Tour

*Kyr* · `campaign:the-grand-tour`

- Regions and sites: sennet
- Kits placed: —

> Sennet is a port city in three storeys. On the bay, the quays and glass-houses, and on the headland the House of Doors, whose doors open on the elemental planes. Over the cloud-line above it, Cloudgate, a hill of the old city lifted into the sky two hundred years ago, where it is always a fine afternoon. Under the bay, the Whelm, the lower town the sea came into when the hill went up, where the merfolk live now among the drowned shop-signs. Twelve days ago the Rector of the House of Doors proclaimed the first Grand Tour in two hundred years: whoever brings her the four petals of the Rose of the Winds will be first through the Door of Doors. The same night a young man went over the balustrade of Cloudgate in the fog. You have eighteen coin, and the coast road under your feet.

### The House That Grows

*Kyr* · `campaign:the-house-that-grows`

- Regions and sites: hhg
- Kits placed: —

> You are in your second year learning the Watch, and Kezu of Cobble Ring is your teacher. Two nights ago she sat up with a room of glass that fell into Haddo's barley, and at dawn she shut her eyes on purpose and let its small door open. Since then she sleeps too much, and lies about her dreams.

### The Liberty of the Ice

*Kyr* · `campaign:the-liberty-of-the-ice`

- Regions and sites: pellam
- Kits placed: —

> The river Lisk has frozen hard under Pellam Bridge for the first time in thirty-one winters, and the city is holding a Frost Fair on it: a street of booths on the ice, a gin-tent, a printing press, an ox roasting on a hearth of bricks, and a law of its own, cried at noon every day from a mast with a glove on it. Say what you will. Keep what you shake on. The roads are shut by snow. You have twenty coin, no plans, and a face nobody would ever suspect of anything.

### The Long Man

*Kyr* · `campaign:the-long-man`

- Regions and sites: longman
- Kits placed: —

> At the head of Merrowdale a long green ridge lies across the valley, and the village under it says a giant king is buried there. Something tall walks its crest at night. The steward of the Hall has posted forty crowns for whoever will lay it, and the autumn storm is three days off. Choose three companions.

### The Lull

*Kyr* · `campaign:the-lull`

- Regions and sites: lull
- Kits placed: —

> Over the march there is a valley you can walk into one day in seven. On the other six the road goes round a bare hill and comes back to the stone. They don't work in there, they say; whatever is done there without meaning it comes apart at sunset. And a night slept there is a week gone outside.

### The Patient Star

*Kyr* · `campaign:the-patient-star`

- Regions and sites: season
- Kits placed: —

> Two thousand years ago a seed fell on the Ghessil Uplands and did not go out. Its light stops time in stone and slows it in flesh. You are a cutter of Quell, in debt; your uncle has stood eleven months in an open granary vault under the glass, alive. Under the plateau a citadel is building itself downward, and above it something is coming down the light.

### The Quiet in the Sky

*Kyr* · `campaign:the-quiet-in-the-sky`

- Regions and sites: larum
- Kits placed: —

> For nine hundred years the hamlet of Larum, under a high pass, has heard the warrior dead fighting in the snow above it: on still days, faint, like a smithy the size of the sky. Forty days ago the noise stopped. Larum cannot sleep for the quiet.

### The Third Night

*Kyr* · `campaign:the-third-night`

- Regions and sites: wrayford
- Kits placed: —

> Three years you have been on the far side of the fells, hiring out with the droves. Your mother's letter took a week to find you: your father went out on the road with the cart, it said, and did not come home. Now you are coming down the drove road to Wrayford, the bridge-city on the Wray, on an August morning, a week late.

### The Empty Seat

*Kyr* · `campaign:theemptyseat`

- Regions and sites: seatcity, theemptyseat, city-news, guild-news
- Kits placed: —

> A king is dead. Two sons have claims. A courier is selling the summons route; before the armies reach the gate, the towers must find someone whose orders they will obey.

### Thrume

*Kyr* · `campaign:thrume`

- Regions and sites: thrume
- Kits placed: —

> In the salt town under the fells, people pay to sleep, and some of them do not come home. The giants of Thrume have come down off the mountain for the first time in living memory, and the Margravine of Ebb will pay a barony for the thane's head before the Duke of Harle's host crosses the river. Choose three companions.

### The Warm Wall

*Kyr* · `campaign:warmwall`

- Regions and sites: warmwall
- Kits placed: —

> At the foot of the Brynach fells a bath-hall has stood cut in two by a brick wall for thirty-one winters, and the hot spring that heats both halves is going cold. Two women keep the two sides and have not spoken since the wall went up. In three days the spring will be gone, and on the second evening a man will come down the drove road and stop at the gate, and not knock.

### The Weather Drove

*Kyr* · `campaign:weatherdrove`

- Regions and sites: weatherdrove
- Kits placed: —

> Wickering drinks for a year if the Widow rains on the Seven Gardens. She is a cloud the Shales have driven nine generations, and this autumn she came down off the mountains and went into a glasshouse.

### Wet Drusilla

*Kyr* · `campaign:wetdrusilla`

- Regions and sites: wetdrusilla
- Kits placed: —

> Dryquay is a harbour with no sea. The Contrary Mary sails at two, two days out across the Ebb with Wet Drusilla Sarsby's ashes, to be sung over with all nine verses of her song.

### A Face for the Whale

*Kyr* · `campaign:whaleface`

- Regions and sites: whaleface
- Kits placed: —

> A girl has netted a whale's reflection, and the whale will not leave without its face. By dawn it will be on the roofs of Ostrel. There is one place on the coast where it can be given its face back, and one night to walk it there.

### What Tessary Owes

*Kyr* · `campaign:what-tessary-owes`

- Regions and sites: tessary
- Kits placed: —

> The legions of Tessary have come home from eleven years' war, and some of them are walking into the sea. An eel-wife of the Withies has pinned a notice at the Landgate: her son set his boots together on the Watersteps a fortnight ago and walked into the water, and she will give her savings to whoever can tell her where he went. You have come down the marsh road with a little coin and no particular plans.

### Windfall

*Kyr* · `campaign:windfall`

- Regions and sites: windfall
- Kits placed: —

> The Wardens' orchard on the Saltings has begun to walk inland toward Hythe's churchyard. The Reeve's axes come on the third night.

### The Fair on Old Winnard

*Kyr* · `campaign:winnard`

- Regions and sites: winnard
- Kits placed: —

> At the lowest ebb in sixty-one years a hill of shell has come up out of the Hexam Slakes, and Ebbscar holds its Landing Fair on its back: three days, a thousand lanterns, a wedding and the Great Brass. The pearls the boys bring up from under it are warm, and one of them ticked.

### The Blue Hour at Woadsel

*Kyr* · `campaign:woadsel`

- Regions and sites: woadsel
- Kits placed: —

> For twelve days the hour of blue light that gives Woadsel's cloth its colour has come up grey. The barges come on the fourth morning, and a buyer who wants grey is waiting with a pen. Something is winking on the Glass Ridge at dusk.

### The Wrong Boat

*Kyr* · `campaign:wrongboat`

- Regions and sites: wrongboat
- Kits placed: —

> You paid for passage on one barge and you are standing on another, with somebody else's hamper, and a woman with a coin-scale has begun to ask the quay about you. Choose three companions, and decide how to get down the river.

## Appendix: Orsino's world material

Orsino's planes, traps, wonders, treasure and magic items, with how much of each Kyr holds.

### Planes

10 in Orsino; 10 held by Kyr.

#### Arcadia

*Represented · plane* · `orsino:plane:Arcadia`

- Terrain: forest
- Alignment: neutral good
- Domain: life
- Weather: pleasant
- Native: fae
- Laws: bonusSpellDC 1, spellDurationMultiplier 1.2, bonusSpellSlots 1

> A lush, idyllic realm of eternal spring, where nature thrives and harmony reigns.

*A place's law (law(place, plane_arcadia)): everyone fighting there fights under the plane's spell DC. Its spell durations are not modelled: spells last as their own definitions say, and slots are a calling's.*

#### Cthelll

*Adapted · plane* · `orsino:plane:Cthelll`

- Terrain: swamp
- Alignment: neutral evil
- Domain: death
- Weather: foggy
- Native: —
- Laws: bonusSpellDC 1

> A dark, swampy plane shrouded in mist and mystery, home to ancient secrets and lurking dangers.

*A place's law (law(place, plane_cthelll)): everyone fighting there fights under the plane's spell DC.*

#### Gehenna

*Adapted · plane* · `orsino:plane:Gehenna`

- Terrain: mountain
- Alignment: lawful evil
- Domain: war
- Weather: sulfurous clouds and ash
- Native: —
- Laws: bonusSpellDC -1

> A fiery, volcanic landscape filled with treacherous terrain and the echoes of eternal conflict.

*A place's law (law(place, plane_gehenna)): everyone fighting there fights under the plane's spell DC.*

#### Hades

*Represented · plane* · `orsino:plane:Hades`

- Terrain: cave
- Alignment: lawful evil
- Domain: knowledge
- Weather: permanently overcast
- Native: —
- Laws: bonusSpellDC -1, spellDurationMultiplier 0.8

> A shadowy underworld of gloom and despair, where lost souls wander and forgotten knowledge lies buried.

*A place's law (law(place, plane_hades)): everyone fighting there fights under the plane's spell DC. Its spell durations are not modelled: spells last as their own definitions say, and slots are a calling's.*

#### Limbo

*Represented · plane* · `orsino:plane:Limbo`

- Terrain: desert
- Alignment: chaotic neutral
- Domain: chaos
- Weather: windy
- Native: —
- Laws: bonusSpellDC 1, spellDurationMultiplier 1.3

> A chaotic desert wasteland where the sands shift unpredictably and reality bends to whimsy.

*A place's law (law(place, plane_limbo)): everyone fighting there fights under the plane's spell DC. Its spell durations are not modelled: spells last as their own definitions say, and slots are a calling's.*

#### Mechanus

*Represented · plane* · `orsino:plane:Mechanus`

- Terrain: mountain
- Alignment: lawful neutral
- Domain: order
- Weather: clear skies
- Native: —
- Laws: bonusSpellDC 1, spellDurationMultiplier 0.8

> A realm of perfect order and precision, where everything operates like clockwork in harmonious balance.

*A place's law (law(place, plane_mechanus)): everyone fighting there fights under the plane's spell DC. Its spell durations are not modelled: spells last as their own definitions say, and slots are a calling's.*

#### Pandemonium

*Represented · plane* · `orsino:plane:Pandemonium`

- Terrain: cave
- Alignment: chaotic evil
- Domain: trickery
- Weather: howling winds
- Native: —
- Laws: bonusSpellDC -1, spellDurationMultiplier 0.9

> A tumultuous plane of howling winds and swirling chaos, where nothing remains constant for long.

*A place's law (law(place, plane_pandemonium)): everyone fighting there fights under the plane's spell DC. Its spell durations are not modelled: spells last as their own definitions say, and slots are a calling's.*

#### Prime Material

*Adapted · plane* · `orsino:plane:Prime Material`

- Terrain: —
- Alignment: 
- Domain: —
- Weather: —
- Native: —
- Laws: bonusSpellDC 0, spellDurationMultiplier 1, bonusSpellSlots 0, resurrectable true

> The mundane world of everyday life, where magic is present but not overwhelming.

*A place's law (law(place, plane_prime_material)): everyone fighting there fights under the plane's spell DC.*

#### Ysgard

*Represented · plane* · `orsino:plane:Ysgard`

- Terrain: snow
- Alignment: lawful good
- Domain: war
- Weather: snowstorms
- Native: dwarf
- Laws: bonusSpellDC -1, spellDurationMultiplier 1.2

> A frigid, mountainous realm of valor and heroism, where mighty warriors clash amidst snowstorms.

*A place's law (law(place, plane_ysgard)): everyone fighting there fights under the plane's spell DC. Its spell durations are not modelled: spells last as their own definitions say, and slots are a calling's.*

#### Zephyrus

*Represented · plane* · `orsino:plane:Zephyrus`

- Terrain: forest
- Alignment: neutral neutral
- Domain: storms
- Weather: thunderstorms
- Native: elf
- Laws: bonusSpellDC 1, spellDurationMultiplier 1.1, bonusSpellSlots 1

> A vibrant forested plane perpetually stirred by thunderstorms, alive with elemental energy.

*A place's law (law(place, plane_zephyrus)): everyone fighting there fights under the plane's spell DC. Its spell durations are not modelled: spells last as their own definitions say, and slots are a calling's.*

### Traps

100 in Orsino; 0 held by Kyr.

| Name | Springs | Seen as | In Kyr |
|---|---|---|---|
| Acid pool | type damage kind acid amount =3d6 | A pool of acid forms | — |
| Acid rain | type damage kind acid amount =6d6 | A rain of acid pours down | — |
| Acid spray | type damage kind acid amount =2d6 | A spray of acid burns | — |
| Apocalypse | type damage kind true amount =20d6 | Apocalyptic energies ravage the area | — |
| Blinding flash | type debuff status blinded | A flash of blinding light erupts | — |
| Blinding rune | type debuff status blinded | A rune glows with blinding energy | — |
| Bone spear | type damage kind piercing amount =6d6 | A spear of bone shoots out | — |
| Chaos rune | type debuff status insane | A rune glows with chaotic energy | — |
| Concealed blade | type damage kind slashing amount =1d8 | A concealed blade swings out | — |
| Confusion gas | type damage kind psychic amount =1d4; type debuff status confused | A gas of confusion spreads | — |
| Confusion rune | type debuff status confused | A rune glows with confusing energy | — |
| Cursed mark | type debuff status cursed | A cursed mark appears | — |
| Darkness field | type debuff status blinded | A field of magical darkness envelops the area | — |
| Darkness rune | type debuff status blinded | a rune glows with dark energy | — |
| Death word | type damage kind necrotic amount =5d6 | A word of death is spoken | — |
| Dimensional shred | type damage kind force amount =6d6 | Dimensions tear apart | — |
| Disease cloud | type debuff status disease | A virulent disease spreads | — |
| Divine light | type damage kind radiant amount =10d6 | A beam of harsh judgment shines down | — |
| Doom rune | type debuff status doom | A rune glows with ominous energy | — |
| Electrified floor | type damage kind lightning amount =3d6 | The floor becomes electrified | — |
| Energy burst | type damage kind force amount =10d6 | A burst of energy explodes | — |
| Energy drain | type debuff status fatigue | Energy is drained away | — |
| Entangling vines | type debuff status entangled | Vines erupt from the ground | — |
| Falling rocks | type damage kind bludgeoning amount =3d6 | Rocks fall from above | — |
| Falling spikes | type damage kind piercing amount =4d6 | Spikes fall from above | — |
| Fear gas | type damage kind psychic amount =1d4; type debuff status fear | A noxious cloud fills the area | — |
| Fear rune | type debuff status fear | A rune glows with fearful energy | — |
| Flame burst | type damage kind fire amount =2d6 | A burst of flame erupts | — |
| Flame jet | type damage kind fire amount =3d6 | A jet of flame shoots out | — |
| Flame tornado | type damage kind fire amount =8d6 | A tornado of flame swirls | — |
| Flame wave | type damage kind fire amount =5d6 | A wave of flame surges | — |
| Flame whip | type damage kind fire amount =4d6 | A whip of flame lashes out | — |
| Force blast | type damage kind force amount =8d6 | A blast of force energy erupts | — |
| Force field | type damage kind force amount =3d6 | A force field surrounds the area | — |
| Force push | type debuff status prone | A forceful push knocks you back | — |
| Force spike | type damage kind force amount =4d6 | A spike of force energy shoots out | — |
| Freezing blast | type damage kind cold amount =2d6; type debuff status slow | A sudden blast of freezing air chills | — |
| Freezing rune | type damage kind cold amount =3d6 | A rune glows with icy energy | — |
| Freezing spray | type damage kind cold amount =4d6 | A spray of freezing air chills | — |
| Frost bite | type damage kind cold amount =7d6 | A bite of frost chills deeply | — |
| Frost nova | type damage kind cold amount =5d6 | A nova of frost erupts | — |
| Gate of shadows | type planeshift location Cthelll | A gate to the shadow realm opens | — |
| Gravity well | type debuff status agony | A well of gravity pulls inward | — |
| Hateful whisper | type debuff status fear; type debuff status mocked | A hateful whisper fills the mind | — |
| Hidden dart | type damage kind piercing amount =1d6 | A hidden dart shoots out | — |
| Holy burst | type damage kind radiant amount =5d6 | A burst of holy energy explodes | — |
| Ice spikes | type damage kind cold amount =6d6 | Spikes of ice shoot up | — |
| Lava spray | type damage kind fire amount =6d6 | A spray of lava erupts | — |
| Life drain | type damage kind necrotic amount =5d6 | Life energy is drained | — |
| Lightning bolt | type damage kind lightning amount =2d6 | A bolt of lightning strikes down | — |
| Lightning wave | type damage kind lightning amount =4d6 | A wave of lightning surges | — |
| Maze rune | type debuff status mazed | A rune glows with maze-like energy | — |
| Mental shock | type damage kind psychic amount =6d6 | A shock of mental energy assaults the mind | — |
| Mind fog | type debuff status confused; type debuff status distracted | A fog of confusion clouds the mind | — |
| Mind spike | type damage kind psychic amount =8d6; type debuff status stun | A spike of mental energy pierces the mind | — |
| Necrotic aura | type damage kind necrotic amount =3d6 | An aura of necrotic energy radiates | — |
| Necrotic burst | type damage kind necrotic amount =4d6 | A burst of necrotic energy explodes | — |
| Necrotic touch | type damage kind necrotic amount =2d6 | A necrotic touch drains life | — |
| Necrotic wave | type damage kind necrotic amount =8d6 | A wave of necrotic energy washes over | — |
| Petrification rune | type debuff status petrified | A rune glows with petrifying energy | — |
| Pit opening | type damage kind bludgeoning amount =2d6; type debuff status prone | The ground gives way | — |
| Plague cloud | type debuff status disease | A cloud of plague spreads | — |
| Planar rift | type planeshift location =oneOf(Limbo, Pandemonium, Mechanus) | A rift to another plane opens | — |
| Poison cloud | type damage kind poison amount =1d4 | A cloud of poison gas swirls into the room | — |
| Poison darts | type damage kind poison amount =2d6 | Darts coated in poison shoot out | — |
| Poison gas | type damage kind poison amount =3d6 | A cloud of poison gas fills the area | — |
| Poison mist | type damage kind poison amount =7d6 | A mist of poison fills the area | — |
| Poisoned spikes | type damage kind piercing amount =2d6; type damage kind poison amount =1d6 | Spikes coated in poison shoot up | — |
| Psychic rune | type damage kind psychic amount =4d6 | A rune glows with psychic energy | — |
| Psychic scream | type damage kind psychic amount =2d6 | A psychic scream assaults the mind | — |
| Psychic wave | type damage kind psychic amount =3d6 | A wave of psychic energy washes over | — |
| Radiant burst | type damage kind radiant amount =3d6 | A burst of radiant energy explodes | — |
| Radiant flash | type damage kind radiant amount =2d6 | A blinding flash of radiant light shines | — |
| Radiant rune | type damage kind radiant amount =4d6 | A rune glows with radiant energy | — |
| Radiant surge | type damage kind radiant amount =8d6 | A surge of radiant energy bursts forth | — |
| Scything blade | type damage kind slashing amount =2d8 | A scything blade swings through the air | — |
| Shadow bolt | type damage kind necrotic amount =7d6 | A bolt of shadow energy strikes | — |
| Shadow grasp | type debuff status hexed; type debuff status slow | Shadows reach out to grasp | — |
| Shock wave | type damage kind lightning amount =6d6 | A wave of shock energy reverberates | — |
| Silence rune | type debuff status silence | A rune glows with silencing energy | — |
| Silencing field | type debuff status silence | A field of silence envelops | — |
| Sleep gas | type debuff status asleep | A gas of sleep spreads | — |
| Sleep rune | type debuff status asleep | A rune glows with soporific energy | — |
| Sonic boom | type damage kind sonic amount =2d6 | A booming sonic wave reverberates | — |
| Sonic rune | type damage kind sonic amount =3d6 | A rune glows with sonic energy | — |
| Sonic wave | type damage kind sonic amount =1d8 | A wave of sonic energy erupts | — |
| Spike trap | type damage kind piercing amount =2d6 | Spikes shoot up from the ground | — |
| Spinning blade | type damage kind slashing amount =3d8 | A blade spins rapidly | — |
| Spore burst | type debuff status poison; type debuff status disease; type debuff status slow | A burst of spores erupts | — |
| Stun rune | type debuff status stun | A rune glows brightly | — |
| Stunning dart | type damage kind piercing amount =1d3; type debuff status stun | A stunning dart shoots out | — |
| Sunburst | type damage kind radiant amount =2d6; type debuff status sunmarked | A sudden burst of sunlight blinds and marks you | — |
| Telekinetic push | type debuff status prone | A telekinetic push knocks back | — |
| Thunder clap | type damage kind lightning amount =5d6 | A clap of thunder reverberates | — |
| Thunder strike | type damage kind lightning amount =8d6 | A strike of thunder crashes down | — |
| Time dilation | type debuff status slow | Time dilates unnaturally | — |
| Time warp | type debuff status slow; type debuff status weakened; type debuff status confused | Time warps unpredictably | — |
| Vine snare | type damage kind slashing amount =2d6; type debuff status entangled | Vines erupt to entangle | — |
| Vine whip | type damage kind slashing amount =4d6; type debuff status entangled | A whip of vines lashes out | — |
| Withering gas | type debuff status weakened | A gas of withering spreads | — |

### Wonders

80 in Orsino; 0 held by Kyr.

| Name | Does | Seen as | In Kyr |
|---|---|---|---|
| Ancient obelisk | type upgrade stat wis amount 2 | a towering obelisk inscribed with ancient runes of power. | — |
| Ancient trees | type heal amount 2d8 | a massive tree with gnarled roots and a trunk that seems to pulse with life. | — |
| Arcane clock | type buff status haste duration 20 | a clock that seems to measure time in a non-linear fashion. | — |
| Arcane lantern | type learn abilityName true_sight | a lantern that emits a magical light, illuminating hidden truths. | — |
| Arcane sculpture | type learn abilityName dispel_magic | a sculpture that seems to shift and change form when not being observed. | — |
| Arcane symbols | type buff status focus duration 10 | symbols that glow with magical energy, pulsing rhythmically. | — |
| Arcane tree | type upgrade stat int amount 1 | a tree that seems to grow magical energy within its branches. | — |
| Arcane well | type heal amount 3d8 | a well that seems to draw water from other planes of existence. | — |
| Celestial fountain | type heal amount 3d6; type upgrade stat con amount 1; type buff status protected duration 50 | a fountain that flows with water imbued with celestial energy, healing those who drink from it. | — |
| Celestial glow | type buff status scaleskin duration 10 | a soft glow that seems to come from the heavens themselves. | — |
| Celestial map | type learn abilityName sunburst | a map that depicts the starfall_crystals and constellations of distant realms. | — |
| Celestial observatory | type learn abilityName meteor_swarm | an observatory that seems to connect to the stars and celestial realms. | — |
| Color shifts | type buff status acidproof duration 10; type buff status lightproof duration 10; type buff status soundproof duration 10 | colors that shift and change in a mesmerizing way. | — |
| Dancing lights | type buff status agility duration 10 | lights that move and dance in intricate patterns. | — |
| Divine aegis | type grantPassive traitName favored | an invulnerable sphere of light imbued with divine protection. | — |
| Dragon statue | type upgrade stat str amount 1 | a majestic statue of a dragon that seems almost alive, its eyes gleaming with intelligence. | — |
| Dreamscape portal | type planeshift location Arcadia | a portal that seems to lead to a realm of dreams and imagination. | — |
| Eerie chimes | type buff status calm duration 30 | chimes that produce otherworldly sounds when the wind blows. | — |
| Enchanted aura | type buff status protected duration 10; type buff status mageproof duration 10 | a shimmering aura that seems to protect the area from harm. | — |
| Enchanted flute | type buff status inspired duration 30 | a flute that produces haunting melodies when played. | — |
| Enchanted grove | type heal amount 3d6 | a grove of trees that seem to radiate magical energy. | — |
| Enchanted labyrinth | type learn abilityName maze | an intelligent painting of a labyrinth that shifts and changes, confounding those who enter. | — |
| Enchanted mirror | type learn abilityName reflection | a mirror that shows not just reflections, but glimpses of other places. | — |
| Enchanted obelisk | type upgrade stat str amount 1 | an obelisk inscribed with runes of great power. | — |
| Enchanted statue garden | type learn abilityName flesh_to_stone | a garden filled with statues that seem to come to life when not being observed. | — |
| Enchanted statues | type buff status shielded duration 10; type buff status warded duration 10 | a statue that appears to move slightly when not directly looked at. | — |
| Enchanted tapestry | type learn abilityName invisibility | a tapestry that depicts scenes that seem to move and change. | — |
| Endless staircase | type teleport location lastRoom | a staircase that seems to go on forever, leading to unknown places. | — |
| Eternal candle | type buff status lightproof duration 20 | a candle that burns without ever melting, its flame flickering eternally. | — |
| Eternal flame | type grantPassive traitName firekissed | a flame that burns without fuel, its light never fading. | — |
| Eternal garden | type upgrade stat con amount 2 | a garden that blooms eternally, filled with plants of otherworldly beauty. | — |
| Ethereal fountain | type heal amount 4d6 | a fountain that flows with water from another plane of existence. | — |
| Ethereal music | type buff status inspired duration 10; type buff status courage duration 10 | a haunting melody that seems to come from nowhere, filling the air. | — |
| Floating disk | type buff status flight duration 10 | a disk that hovers in the air, rotating slowly. | — |
| Floating lights | type buff status mind_blank duration 10 | small lights that float in the air, moving in intricate patterns. | — |
| Glowing crystals | type buff status cunning duration 10 | a crystal that emits a soft, radiant glow. | — |
| Glowing pool | type heal amount 4d8 | a pool that glows with a soft, radiant light. | — |
| Glowing runes | type buff status insight duration 10 | runes that glow with an inner light, pulsing softly. | — |
| Illusory visions | type buff status clarity duration 10; type buff status wisdom duration 10 | visions that appear and disappear at the edge of your sight. | — |
| Intelligent painting | type learn abilityName polymorph | a painting that seems to change and shift, depicting different scenes. | — |
| Levitating objects | type buff status grace duration 10 | various objects levitating gently in the air, defying gravity. | — |
| Life tree | type upgrade stat con amount 1 | a magnificent tree that radiates life energy, its leaves shimmering with vitality. | — |
| Living book | type learn abilityName lightning_bolt | a book that seems to write itself, its pages filled with ever-changing text. | — |
| Living mural | type learn abilityName haste | a mural that seems to depict scenes that change and shift over time. | — |
| Living statue | type upgrade stat str amount 1; type upgrade stat con amount 1 | a statue that appears to move and breathe when not being observed. | — |
| Magical fountain | type heal amount 2d10 | a fountain that flows with water imbued with magical properties. | — |
| Magical lantern | type buff status warded duration 50 | a lantern that emits a light that reveals hidden truths. | — |
| Magical sundial | type buff status haste duration 50 | a sundial that seems to measure time in a mystical way. | — |
| Magical weather | type buff status fireproof duration 10; type buff status waterproof duration 10; type buff status stormproof duration 10 | weather phenomena that seem to be controlled by magic. | — |
| Mysterious portal | type teleport location =oneOf(firstRoom, lastRoom, randomRoom) | a swirling portal that seems to lead to another place. | — |
| Mystic compass | type upgrade stat dex amount 1 | a compass that always points toward a place of great magical power. | — |
| Mystic conduit | type learn abilityName plane_shift | a conduit that channels mystical energies from other planes of existence. | — |
| Mystic pedestal | type upgrade stat dex amount 1 | a pedestal that seems to radiate magical energy. | — |
| Mystic statue | type upgrade stat int amount 1 | a statue that seems to radiate an aura of ancient power. | — |
| Mystical fog | type buff status splendor duration 10 | a thick fog that seems to have a life of its own. | — |
| Mystical jewel | type upgrade stat cha amount 1 | a jewel that emits a soft, radiant light, pulsing with magical energy. | — |
| Mythic portal | type planeshift location =oneOf(Arcadia, Cthelll, Gehenna, Hades, Limbo, Mechanus, Pandemonium, Ysgard, Zephyrus) | a portal that connects to legendary realms and mythical places. | — |
| Oathstone circle | type buff status oathbound duration 100 | a circle of stones that seem to bind those who stand within it to their oaths. | — |
| Petrified forest | type upgrade stat con amount 1 | a forest of petrified trees that seem to pulse with ancient energy. | — |
| Phantasmal orb | type teleport location randomRoom | an orb that glows with an inner light, showing visions of distant places. | — |
| Phantom flame | type buff status fireproof duration 10 | a flame that burns without heat, flickering in the air. | — |
| Phantom garden | type heal amount 5d6 | a garden that seems to bloom with flowers of ethereal beauty. | — |
| Phoenix heart | type upgrade stat maxHp amount 5 | a radiant heart that pulses with fiery energy, symbolizing rebirth and immortality. | — |
| Seeing stone | type upgrade stat wis amount 1 | a polished stone that allows one to see distant places or events. | — |
| Shadow portal | type planeshift location Cthelll | a dark portal that seems to lead to a shadowy realm. | — |
| Shifting walls | type buff status steelskin duration 10 | walls that subtly shift and change position when not being observed. | — |
| Shimmering veil | type buff status warded duration 50 | a veil of shimmering light that seems to separate two realms. | — |
| Singing crystal | type buff status inspired duration 20 | a crystal that emits a melodious sound when touched. | — |
| Soul mirror | type upgrade stat cha amount 1 | a mirror that reflects not just physical appearances, but the true nature of one's soul. | — |
| Spectral figures | type buff status splendor duration 10 | ghostly figures that move silently through the area. | — |
| Starfall crystal | type upgrade stat int amount 2 | a crystal formed from fallen stars, radiating cosmic energy. | — |
| Storm core | type upgrade stat dex amount 1 | a swirling core of storm energy, crackling with lightning. | — |
| Time dilation | type buff status haste duration 10 | an area where time seems to pass differently | — |
| Time stop aura | type learn abilityName time_stop | an aura that can temporarily halt the flow of time within its vicinity. | — |
| Timeworn relic | type upgrade stat con amount 1 | an ancient relic that seems to pulse with the energy of ages past. | — |
| Titan golem | type upgrade stat str amount 2 | a colossal golem imbued with the strength of titans. | — |
| Unearthly silence | type buff status focus duration 10; type buff status calm duration 10 | a profound silence that seems to absorb all sound. | — |
| Void singularity | type upgrade stat int amount 1; type upgrade stat wis amount 1; type upgrade stat cha amount 1 | a swirling vortex of darkness that seems to absorb all light and matter around it. | — |
| Whispering tree | type upgrade stat wis amount 1 | a tree that seems to whisper secrets to those who listen. | — |
| Whispering voices | type buff status wisdom duration 10 | soft whispers that seem to come from the walls themselves. | — |

### Treasure tiers

6 in Orsino; 0 held by Kyr.

| Name | Worth | Holds | In Kyr |
|---|---|---|---|
| Basic | 10 | wooden bowl, cloth pouch, broken dagger, tattered map, wooden figurine, minor healing potion, firewood, shoes, candle, manacles, waterskin, flask, rations, torch, bedroll, blanket, soap, fish hook, needle and thread, skillet, whetstone | — |
| Grand | 2500 | emerald, sapphire, crown of insight, helm of the stars, ring of strength, ring of major protection, amulet of focus, amulet of protection, ring of regeneration, ring of spell turning, ring of the firmament, priceless painting, royal scepter, dragons egg, jeweled crown, golden idol, titan statue, celestial chart, scroll of domination, deck of multiplicity, sword of ages, robe of elvenkind, darkwood staff, angelmail, dragonhelm | — |
| Legendary | 5000 | black diamond, diamond, black opal, fire opal, star ruby, scroll of apocalypse, fallen star, crystal eye, diamond necklace, kraken claw, phoenix feather, divine scepter, jeweled statue, vial of phoenix tears, tirions fury, ring of perfect turning, arcane conduit, aegis of eternity, aeon stone, jeweled zodiac, diamond eye, opalescent skull, intelligent book | — |
| Major | 1000 | amethyst, tourmaline, bolt blade, potion of barkskin, scroll of domination, ancient orrery, ancient crown, sacred idol, lost tome, ring of protection, ring of thorns, belt of giant strength, boots of swiftness, crystal orb, nunchaku, wardstone, katana, longbow, galvorn mail, longsword of flames, wardstone, gloves of dexterity, helm of intellect, mantle of charisma | — |
| Minor | 200 | dagger, longsword, shortbow, chainmail, major healing potion, wand of magic missile, scroll of fireball, scroll of cure disease, agate, carnelian, moonstone, onyx, quartz, broken crown, lensing crystal, music box, ancient tome, broken scepter, dowsing rod, holy symbol, thieves tools, antidote, ring of minor protection, elixir of strength, amulet of vitality, amulet of health, ring of minor strength, mantle of charisma, wand of cure minor wounds, wand of paralyzing touch, canvas, lock, hammer, ladder, musical instrument, rope | — |
| Negligible | 50 | simple ring, bronze statue, bronze bracelet, faded painting, faded tome, crowbar, dice, lantern, oil flask, pouch, quill, shovel, signal whistle, tent, vinegar, wind chime, alchemist fire, first aid kit, holy water, cloak pin, healing potion | — |

### Magic items

48 in Orsino; 48 held by Kyr.

| Name | Kind | Rarity | Does | In Kyr |
|---|---|---|---|---|
| Aegis of Eternity | shield | legendary | ac -6 resistAll 0.3 onAttacked [{"type":"damage","amount":"2d6","kind":"true","target":"attacker"}] | faithful |
| Aeon Stone | orbital | legendary | onCombatStart [{"type":"buff","status":"haste","target":"self"}] onAttacked [{"type":"debuff","status":"slow","target":"attacker","saveDC":35}] | faithful |
| Amulet of Focus | amulet | rare | int 3 wis 3 bonusSpellDC 2 | faithful |
| Amulet of Health | amulet | uncommon | con 2 | faithful |
| Amulet of Protection | amulet | legendary | ac -2 resistAll 0.1 | faithful |
| Amulet of Vitality | amulet | — | con 1 | faithful |
| Angelmail | body | legendary | ac -4 resistRadiant 0.5 onAttacked [{"type":"damage","amount":"1d8","kind":"radiant","target":"attacker"}] | faithful |
| Arcane Conduit | weapon | legendary | bonusSpellDC 5 int 5 | faithful |
| Belt of Giant Strength | belt | rare | str 6 | faithful |
| Bolt Blade | weapon | rare | onAttackHit [{"type":"damage","amount":"1d6","kind":"lightning","target":"target"}] | faithful |
| Bone Armor | body | rare | resistNecrotic 0.4 onAttacked [{"type":"damage","amount":"1d3","kind":"necrotic","target":"attacker"}] | faithful |
| Boots of Swiftness | boots | uncommon | dex 2 | faithful |
| Censer of Consecration | special | rare | bonusSpellDC 3 wis 3 onCombatStart [{"type":"cast","spellName":"consecrated_ground","target":"self"}] | faithful |
| Cloak of Invisibility | cloak | legendary | onCombatStart [{"type":"buff","status":"invisible","target":"self"}] | faithful |
| Cloak of Protection | cloak | common | ac -1 saveVersusAll 1 | faithful |
| Crown of Insight | helm | legendary | wis 4 | faithful |
| Darkwood Staff | weapon | rare | bonusSpellDC 2 int 2 | faithful |
| Dragonhelm | helm | legendary | ac -3 resistFire 0.5 onAttacked [{"type":"damage","amount":"1d6","kind":"fire","target":"attacker"}] | faithful |
| Dun Rìerdan Waystone | amulet | rare | con 2 resistAll 0.05 revealLocation dun_ri | represented |
| Galvorn Mail | body | legendary | ac -5 resistAll 0.2 | faithful |
| Gloves of Dexterity | gloves | uncommon | dex 1 | faithful |
| Helm of Intellect | helm | uncommon | int 2 | faithful |
| Helm of the Stars | helm | rare | str 1 dex 1 con 1 int 1 wis 1 cha 1 | faithful |
| Ironglass Dagger | dagger | common | bonusDamage 1d2 | adapted |
| Longsword of Flames | weapon | rare | onAttackHit [{"type":"damage","amount":"1d6","kind":"fire","target":"target"}] | faithful |
| Mantle of Charisma | cloak | uncommon | cha 4 | faithful |
| Phoenix Talon | weapon | legendary | onAttackHit [{"type":"damage","amount":"=3d6","kind":"fire","target":"target"},{"type":"heal","amount":"=1d8","target":"self"}] | faithful |
| Ring of Major Protection | ring | legendary | ac -3 | faithful |
| Ring of Minor Protection | ring | uncommon | ac -1 | faithful |
| Ring of Minor Strength | ring | — | str 1 | faithful |
| Ring of Perfect Turning | ring | legendary | resistAll 0.5 reflectSpellChance 0.75 | represented |
| Ring of Protection | ring | rare | ac -2 | faithful |
| Ring of Regeneration | ring | legendary | onTurnEnd [{"type":"heal","amount":"=1d2-1"}] | faithful |
| Ring of Spell Turning | ring | legendary | reflectSpellChance 0.5 resistAll 0.2 saveVersusMagic 4 onSaveVersusMagic [{"type":"damage","amount":"=1d6","target":"attacker","kind":"true"}] | represented |
| Ring of Strength | ring | uncommon | str 2 | faithful |
| Ring of the Firmament | ring | rare | resistFire 0.5 resistCold 0.5 resistLightning 0.5 | faithful |
| Ring of Thorns | ring | rare | onAttacked [{"type":"attack","target":"attacker","kind":"force"}] | faithful |
| Ring of True Sight | ring | legendary | seeInvisible true | faithful |
| Robe of Elvenkind | body | rare | dex 2 evasion 10 onAttacked [{"type":"debuff","status":"blinded","target":"attacker","saveDC":25},{"type":"debuff","status":"slow","target":"attacker","saveDC":25}] | faithful |
| Robe of the Archmagi | body | legendary | int 4 wis 4 bonusSpellDC 4 resistAll 0.15 | faithful |
| Silvered Bracers | bracers | common | ac -1 | faithful |
| Singing Stone | amulet | uncommon | bonusSpellDC 1 bonusSpellDamage 1 | faithful |
| Staff of Power | weapon | legendary | bonusSpellDC 6 int 6 onAttackHit [{"type":"damage","amount":"=3d6","kind":"force","target":"target"}] | faithful |
| Staff of the Necromancer | weapon | legendary | bonusSpellDC 5 int 5 onAttackHit [{"type":"damage","amount":"=2d6","kind":"necrotic","target":"target"}] | faithful |
| Sword of Ages | weapon | legendary | onAttackHit [{"type":"damage","amount":"=1d4+1","kind":"true","target":"target"},{"type":"debuff","status":"weakened","target":"target","saveDC":30}] | faithful |
| Sword of Goblinkind | weapon | rare | dex 3 int 3 onAttackHit [{"type":"debuff","status":"confused","target":"target","saveDC":20}] | faithful |
| Tirion's Fury | weapon | legendary | onAttackHit [{"type":"damage","amount":"=2d6+2","kind":"true","target":"target"},{"type":"debuff","status":"stun","target":"target","saveDC":35}] | faithful |
| Wardstone | amulet | rare | onCombatStart [{"type":"buff","status":"warded"}] | faithful |

### Consumables

28 in Orsino; 28 held by Kyr.

| Name | Kind | Does | In Kyr |
|---|---|---|---|
| Alchemist's Fire | flask | type damage amount 1d6 kind fire | faithful |
| Antidote | potion | type removeStatus statusName Poison | adapted |
| Cloudberry | food | type heal amount 1d4+1 | faithful |
| Comfrey | herb | type heal amount 2d4; type removeStatus statusName Bleeding | faithful |
| Dandelion | herb | type heal amount 1d3; type removeStatus statusName Poison | faithful |
| Deck of Multiplicity | special | type randomEffect randomEffects [{"description":"Ace of Clubs","type":"buff","status":"haste","target":"self"},{"description":"King of Clubs","type":"buff","status":"scaleskin","target":"self"},{"description":"Dame of Clubs","type":"buff","status":"major_strength","target":"self"},{"description":"Jack of Clubs","type":"buff","status":"wisdom","target":"self"},{"description":"Ten of Clubs","type":"buff","status":"clarity","target":"self"},{"description":"Nine of Clubs","type":"buff","status":"focus","target":"self"},{"description":"Eight of Clubs","type":"buff","status":"rage","target":"self"},{"description":"Seven of Clubs","type":"buff","status":"steelskin","target":"self"},{"description":"Six of Clubs","type":"buff","status":"strength","target":"self"},{"description":"Five of Clubs","type":"buff","status":"ironskin","target":"self"},{"description":"Four of Clubs","type":"buff","status":"cunning","target":"self"},{"description":"Three of Clubs","type":"buff","status":"splendor","target":"self"},{"description":"Two of Clubs","type":"buff","status":"courage","target":"self"},{"description":"One of Clubs","type":"buff","status":"barkskin","target":"self"},{"description":"Ace of Coins","type":"cast","spellName":"death"},{"description":"King of Coins","type":"cast","spellName":"disintegrate"},{"description":"Dame of Coins","type":"cast","spellName":"flesh_to_stone"},{"description":"Jack of Coins","type":"cast","spellName":"meteor_swarm"},{"description":"Ten of Coins","type":"cast","spellName":"polymorph"},{"description":"Nine of Coins","type":"cast","spellName":"sandstorm"},{"description":"Eight of Coins","type":"cast","spellName":"chain_lightning"},{"description":"Seven of Coins","type":"cast","spellName":"ice_storm"},{"description":"Six of Coins","type":"cast","spellName":"fire_storm"},{"description":"Five of Coins","type":"cast","spellName":"cone_of_cold"},{"description":"Four of Coins","type":"cast","spellName":"dispel_magic"},{"description":"Three of Coins","type":"cast","spellName":"lightning_bolt"},{"description":"Two of Coins","type":"cast","spellName":"fireball"},{"description":"One of Coins","type":"cast","spellName":"ice_bolt"},{"description":"Ace of Swords","type":"damage","amount":"1d100","kind":"radiant"},{"description":"King of Swords","type":"damage","amount":"1d60","kind":"psychic"},{"description":"Dame of Swords","type":"damage","amount":"1d20","kind":"true"},{"description":"Jack of Swords","type":"damage","amount":"1d12","kind":"acid"},{"description":"Ten of Swords","type":"damage","amount":"1d10","kind":"sonic"},{"description":"Nine of Swords","type":"damage","amount":"2d8","kind":"poison"},{"description":"Eight of Swords","type":"damage","amount":"2d8","kind":"cold"},{"description":"Seven of Swords","type":"damage","amount":"3d6","kind":"fire"},{"description":"Six of Swords","type":"damage","amount":"3d6","kind":"necrotic"},{"description":"Five of Swords","type":"damage","amount":"3d6","kind":"lightning"},{"description":"Four of Swords","type":"damage","amount":"4d4","kind":"force"},{"description":"Three of Swords","type":"damage","amount":"4d3","kind":"slashing"},{"description":"Two of Swords","type":"damage","amount":"6d2","kind":"piercing"},{"description":"One of Swords","type":"damage","amount":"8d2","kind":"bludgeoning"},{"description":"Ace of Cups","type":"debuff","status":"asleep","saveDC":30},{"description":"King of Cups","type":"debuff","status":"confused","saveDC":30},{"description":"Dame of Cups","type":"debuff","status":"fatigue","saveDC":30},{"description":"Jack of Cups","type":"debuff","status":"fear","saveDC":30},{"description":"Ten of Cups","type":"debuff","status":"slow","saveDC":30},{"description":"Nine of Cups","type":"debuff","status":"weakened","saveDC":30},{"description":"Eight of Cups","type":"debuff","status":"feebleminded","saveDC":30},{"description":"Seven of Cups","type":"debuff","status":"petrified","saveDC":30},{"description":"Six of Cups","type":"debuff","status":"charmed","saveDC":30},{"description":"Five of Cups","type":"debuff","status":"blinded","saveDC":30},{"description":"Four of Cups","type":"debuff","status":"deafened","saveDC":30},{"description":"Three of Cups","type":"debuff","status":"paralyzed","saveDC":30},{"description":"Two of Cups","type":"debuff","status":"poison","saveDC":30},{"description":"One of Cups","type":"debuff","status":"silence","saveDC":30},{"description":"Ace of Hearts","type":"heal","amount":"3d20","target":"self"},{"description":"King of Hearts","type":"heal","amount":"4d12","target":"self"},{"description":"Dame of Hearts","type":"heal","amount":"4d10","target":"self"},{"description":"Jack of Hearts","type":"heal","amount":"4d8","target":"self"},{"description":"Ten of Hearts","type":"heal","amount":"3d8","target":"self"},{"description":"Nine of Hearts","type":"heal","amount":"4d6","target":"self"},{"description":"Eight of Hearts","type":"heal","amount":"5d4","target":"self"},{"description":"Seven of Hearts","type":"heal","amount":"6d3","target":"self"},{"description":"Six of Hearts","type":"heal","amount":"8d2","target":"self"},{"description":"Five of Hearts","type":"heal","amount":"14","target":"self"},{"description":"Four of Hearts","type":"heal","amount":"10","target":"self"},{"description":"Three of Hearts","type":"heal","amount":"9","target":"self"},{"description":"Two of Hearts","type":"heal","amount":"8","target":"self"},{"description":"One of Hearts","type":"heal","amount":"6","target":"self"},{"description":"Ace of Shields","type":"summon","creature":"dragon"},{"description":"King of Shields","type":"summon","creature":"pc"},{"description":"Dame of Shields","type":"summon","creature":"monster","options":{"_class":"elemental"}},{"description":"Jack of Shields","type":"summon","creature":"monster","options":{"_class":"aberration"}},{"description":"Ten of Shields","type":"summon","creature":"monster","options":{"_class":"fey"}},{"description":"Nine of Shields","type":"summon","creature":"monster","options":{"_class":"demon"}},{"description":"Eight of Shields","type":"summon","creature":"monster","options":{"_class":"giant"}},{"description":"Seven of Shields","type":"summon","creature":"monster","options":{"_class":"celestial"}},{"description":"Six of Shields","type":"summon","creature":"monster","options":{"_class":"construct"}},{"description":"Five of Shields","type":"summon","creature":"monster","options":{"_class":"beast"}},{"description":"Four of Shields","type":"summon","creature":"npc","options":{"race":"human"}},{"description":"Three of Shields","type":"summon","creature":"npc","options":{"race":"elf"}},{"description":"Two of Shields","type":"summon","creature":"npc","options":{"race":"dwarf"}},{"description":"One of Shields","type":"summon","creature":"animal"}] | represented |
| Elixir of Strength | potion | type buff status strength | faithful |
| First Aid Kit | kit | type heal amount 1d4+1; type removeStatus statusName Bleeding | adapted |
| Foxglove | herb | type heal amount 1d4+2; type removeStatus statusName Poison\|Fatigue\|Weakened | adapted |
| Goodberry | food | type heal amount 1d4+1 | faithful |
| Potion of Healing | potion | type heal amount 3d4+3 | faithful |
| Heather | herb | type heal amount 1d3+1; type removeStatus statusName Fatigue | faithful |
| Kingsfoil | herb | type heal amount 2d4+2; type removeStatus statusName Poison | faithful |
| Major Potion of Healing | potion | type heal amount 4d4+4 | faithful |
| Minor Potion of Healing | potion | type heal amount 2d4+2 | adapted |
| Flask of Oil | flask | type debuff status oiled saveDC 25 | adapted |
| Potion of Barkskin | potion | type cast spellName Barkskin | faithful |
| Rashers of Bacon | food | type heal amount 1d3 | faithful |
| Scroll of Apocalypse | scroll | type cast spellName Apocalypse | faithful |
| Scroll of Cure Disease | scroll | type removeStatus statusName Disease | faithful |
| Scroll of Domination | scroll | type cast spellName dominate_person | faithful |
| Scroll of Fireball | scroll | type cast spellName Fireball | faithful |
| Scroll of Shapechange | scroll | type cast spellName shapechange | represented |
| Wand of Cure Minor Wounds | wand | type cast spellName Cure Minor Wounds | faithful |
| Wand of Magic Missile | wand | type cast spellName Magic Missile | faithful |
| Wand of Paralyzing Touch | wand | type cast spellName Paralyzing Touch | faithful |
| Wand of Polymorph | wand | type cast spellName Polymorph Other | represented |
| Wand of Wonder | wand | type randomEffect randomEffects [{"type":"cast","spellName":"magic_missile"},{"type":"cast","spellName":"fireball"},{"type":"cast","spellName":"lightning_bolt"},{"type":"cast","spellName":"cone_of_cold"},{"type":"cast","spellName":"invisibility","target":"self"},{"type":"cast","spellName":"flight","target":"self"},{"type":"cast","spellName":"heal","target":"self"},{"type":"cast","spellName":"summon_monster"},{"type":"cast","spellName":"summon_elemental"}] | represented |

### Gear

68 in Orsino; 68 held by Kyr.

| Name | Worth | Does | In Kyr |
|---|---|---|---|
| Ale | 2 | type heal amount 3d4 | faithful |
| Backpack | 5 | A sturdy backpack for carrying your gear on your adventures. | adapted |
| Barrel | 10 | A large barrel for storing liquids or bulk goods. | adapted |
| Bedroll | 1 | A comfortable bedroll for sleeping outdoors. | faithful |
| Bell | 1 | A small bell that can be used to signal others or scare off wildlife. | adapted |
| Blanket | 1 | A warm blanket for cold nights around the campfire. | faithful |
| Boots | 2 | A sturdy pair of boots for trekking through rough terrain. | faithful |
| Box | 3 | A sturdy box for storing small items and valuables. | adapted |
| Bracers | 4 | A pair of leather bracers for protecting your forearms in combat. | faithful |
| Caltrops | 1 | A bag of caltrops that can be scattered on the ground to slow down pursuers. | faithful |
| Candle | 1 | A simple wax candle that provides light in dark places. | adapted |
| Canvas | 2 | A roll of canvas for making tents, sails, or other fabric items. | faithful |
| Chain | 5 | A length of sturdy chain for securing items or climbing. | faithful |
| Chalk | 1 | A piece of chalk for marking walls or drawing maps. | faithful |
| Cloak | 3 | A warm cloak for protection against the elements. | faithful |
| Cloak pin | 2 | A pin for securing a cloak in place. | faithful |
| Crowbar | 2 | A sturdy crowbar for prying open doors or crates. | adapted |
| Dice | 1 | A set of dice for gambling or passing the time. | faithful |
| Doublet | 3 | A stylish doublet for formal occasions or impressing nobles. | faithful |
| Firewood | 1 | A bundle of firewood for starting campfires. | faithful |
| Fish hook | 1 | A sharp fish hook for catching fish. | faithful |
| Fishing net | 3 | A sturdy fishing net for catching multiple fish at once. | faithful |
| Flask | 1 | A small flask for carrying liquids. | adapted |
| Flint and steel | 2 | A flint and steel for starting fires. | faithful |
| Gloves | 2 | A pair of gloves for protecting your hands. | faithful |
| Gown | 3 | An elegant gown for formal occasions. | faithful |
| Hammer | 2 | A sturdy hammer for driving nails or breaking objects. | faithful |
| Holy symbol | 5 | A holy symbol for religious ceremonies or warding off evil. | adapted |
| Holy water | 25 | type damage kind radiant amount 2d6 condition {"trait":"undead"} | adapted |
| Hose | 2 | A length of hose for carrying water or other liquids. | faithful |
| Iron spikes | 1 | A set of iron spikes for securing tents or climbing walls. | adapted |
| Ladder | 4 | A portable ladder for reaching high places. | adapted |
| Lamp | 3 | An oil lamp that provides light in dark places. | adapted |
| Lantern | 7 | A lantern that provides bright light for extended periods. | adapted |
| Lock | 10 | A sturdy lock for securing doors or chests. | faithful |
| Manacles | 8 | A pair of manacles for restraining prisoners. | faithful |
| Mirror | 5 | A small mirror for signaling or personal grooming. | faithful |
| Musical instrument | 10 | A musical instrument for entertainment or rituals. | adapted |
| Needle and thread | 1 | A needle and thread for repairing clothing or gear. | faithful |
| Piton | 1 | A metal spike for anchoring ropes in rock or ice. | adapted |
| Pole | 2 | A long pole for support or investigation. | adapted |
| Pot | 3 | A cooking pot for preparing meals while traveling. | adapted |
| Pouch | 2 | A small pouch for carrying personal items. | adapted |
| Quill | 1 | A feather quill for writing or drawing. | faithful |
| Quiver | 3 | A quiver for holding arrows or bolts. | adapted |
| Rations | 2 | type heal amount 1d4 | represented |
| Robe | 4 | A flowing robe for wizards or priests. | faithful |
| Rope | 1 | A length of sturdy rope for climbing, tying, or securing items. | adapted |
| Sack | 2 | A large sack for carrying bulky items. | adapted |
| Satchel | 3 | A small satchel for carrying books or scrolls. | adapted |
| Scrollcase | 2 | A protective case for carrying scrolls or maps. | adapted |
| Shoes | 2 | A comfortable pair of shoes for everyday wear. | faithful |
| Shovel | 3 | A sturdy shovel for digging or moving earth. | adapted |
| Signal whistle | 1 | A whistle for signaling allies or alerting to danger. | faithful |
| Skillet | 2 | A cast iron skillet for cooking meals over a campfire. | faithful |
| Soap | 1 | A bar of soap for personal hygiene while traveling. | faithful |
| Spellbook | 15 | A book containing spells and magical knowledge for wizards. | adapted |
| Tent | 10 | A portable tent for shelter while camping outdoors. | faithful |
| Thieves tools | 25 | A set of tools for picking locks and disarming traps. | adapted |
| Torch | 1 | A wooden torch that provides light and can be used as a weapon. | represented |
| Tunic | 2 | A simple tunic for everyday wear. | faithful |
| Twine | 1 | A ball of twine for tying or binding objects. | faithful |
| Vellum | 3 | A sheet of vellum for writing or drawing. | faithful |
| Vinegar | 2 | type heal amount 1d4 | faithful |
| Waterskin | 2 | A waterskin for carrying fresh water on long journeys. | adapted |
| Whetstone | 1 | A whetstone for sharpening blades and tools. | faithful |
| Wind chime | 3 | A decorative wind chime that produces soothing sounds when the wind blows. | faithful |
| Wine | 3 | type heal amount 2d4 | faithful |

### Statuses

141 in Orsino; 141 held by Kyr.

| Name | Does | In Kyr |
|---|---|---|
| Acid Burn | onTurnEnd [{"type":"damage","amount":"=1d6","kind":"acid"}] | faithful |
| Acidproof | resistAcid 0.5 | faithful |
| Agility | dex 4 evasion 10 initiative 5 | faithful |
| Agony | int -1 wis -1 onTurnEnd [{"type":"damage","amount":"=2d4","kind":"necrotic"}] | faithful |
| Anointed | resistRadiant 0.5 bonusDamage 1 toHit 1 saveVersusAll 2 | faithful |
| Asleep | noActions true | faithful |
| Augured | allRolls 2 saveVersusAll 2 initiative 5 | faithful |
| Barkskin | ac -2 | faithful |
| Battlecry | bonusDamage =1d3 | faithful |
| Bleeding | onTurnEnd [{"type":"damage","amount":"=1d2","kind":"bleed"}] | faithful |
| Blessed | toHit 1 bonusDamage 1 | faithful |
| Blinded | toHit -4 evasion -10 allRolls -2 | faithful |
| Blood Frenzy | toHit 2 bonusDamage 2 ac 2 | faithful |
| Blurred | saveVersusMagic 2 ac -1 evasion 10 | faithful |
| Burning | onTurnEnd [{"type":"damage","amount":"=1d3","kind":"fire"}] | faithful |
| Calm | immuneFear true immuneInsanity true toHit 1 saveVersusWill 2 | faithful |
| Chanting | saveVersusAll 1 bonusSpellDC 1 bonusSpellSlots 1 toHit 2 onTurnEnd [{"type":"heal","amount":"=1d3 + #level","target":"allies"}] | adapted |
| Charmed | changeAllegiance true | faithful |
| Clarity | allRolls 2 immuneCharm true | faithful |
| Confused | randomActions true | faithful |
| Courage | saveVersusAll 2 immuneFear true | faithful |
| Fox's Cunning | int 2 allRolls 1 | faithful |
| Cursed | str -1 dex -1 int -1 wis -1 cha -1 con -1 | faithful |
| Darkproof | resistNecrotic 0.5 immuneCharm true immuneFear true immuneSleep true | faithful |
| Deafened | resistSonic 0.5 bonusDamage -2 ac 2 toHit -2 saveVersusAll -1 | faithful |
| Death Ward | saveVersusDeath 5 | faithful |
| Defending | ac -2 | faithful |
| Deflection | ac -3 evasion 10 | faithful |
| Despair | cha -2 toHit -2 bonusDamage -2 saveVersusAll -2 | faithful |
| Disabled | noActions true noStatusExpiry true | represented |
| Diseased | con -2 saveVersusAll -2 onTurnEnd [{"type":"damage","amount":"=1d4","kind":"necrotic"}] | faithful |
| Distracted | toHit -1 bonusDamage -1 evasion -5 | faithful |
| Divine Champion | toHit 3 bonusDamage 3 saveVersusAll 3 immuneFear true | faithful |
| Dodging | ac -2 evasion 5 | faithful |
| Dominated | changeAllegiance true controlledActions true | faithful |
| Doomed | str -4 dex -4 con -4 int -4 wis -4 cha -4 | faithful |
| Drenched | toHit -2 resistLightning -1 resistCold -2 | faithful |
| Dug In | ac -2 saveVersusAll 3 toHit -2 | faithful |
| Bear's Endurance | con 2 tempHp 15 | faithful |
| Engulfed | onTurnEnd [{"type":"damage","amount":"=2d6","kind":"acid"}] noActions true | faithful |
| Enlarged | str 4 bonusDamage =1d4 toHit 1 ac 1 evasion -5 | faithful |
| Enlightened | int 4 wis 4 allRolls 2 bonusSpellDC 2 | faithful |
| Entangled | dex -5 toHit -2 evasion -5 initiative -5 | faithful |
| False Life | tempHp =10d6 + 2 * #level | faithful |
| Fatigued | str -1 dex -1 con -1 allRolls -1 | faithful |
| Frightened | toHit -2 initiative -5 allRolls -1 saveVersusAll -2 | faithful |
| Feebleminded | int -4 wis -4 cha -4 allRolls -2 mayUseItems false | represented |
| Fireproof | resistFire 0.5 | adapted |
| Flight | evasion 20 ac -5 | faithful |
| Focus | toHit 2 saveVersusMagic 3 bonusSpellDC 2 bonusSpellSlots 1 | adapted |
| Frozen | noActions true dex -5 | faithful |
| Ghost Touch | onAttackHit [{"type":"damage","amount":"=1d3","kind":"necrotic","target":"target"}] | faithful |
| Cat's Grace | dex 2 evasion 5 | faithful |
| Haste | dex 4 initiative 10 extraAttacksPerTurn 1 ac -2 | faithful |
| Hexed | allRolls -2 saveVersusAll -2 | faithful |
| Hidden | ac -4 evasion 10 onAttack [{"type":"removeStatus","statusName":"Hidden"}] | faithful |
| Infected | con -1 saveVersusAll -2 toHit -1 bonusDamage -1 | faithful |
| Insane | randomActions true allRolls -1 saveVersusWill -2 | faithful |
| Sage's Insight | int 4 allRolls 2 saveVersusAll 3 bonusSpellDC 2 | faithful |
| Inspired | toHit 2 tempHp 5 saveVersusAll 1 | faithful |
| Invisible | invisible true onAttack [{"type":"removeStatus","statusName":"Invisible"}] onOffensiveCasting [{"type":"removeStatus","statusName":"Invisible"}] | faithful |
| Invulnerable | untargetable true | faithful |
| Ironskin | ac -5 | faithful |
| Keen Weapon | toHit 2 bonusDamage 2 criticalRangeIncrease 2 | faithful |
| Keen Senses | toHit 2 evasion 5 bonusDamage 1 saveVersusAll 1 | faithful |
| Lightproof | resistRadiant 0.5 | faithful |
| Mage-Armored | ac -4 tempHp 20 | faithful |
| Mageproof | resistForce 0.5 saveVersusMagic 2 | faithful |
| Major Augured | int 4 wis 4 allRolls 3 saveVersusAll 3 initiative 10 | faithful |
| Perfect Clarity | int 2 allRolls 3 saveVersusAll 2 immuneCharm true immuneInsanity true | faithful |
| Heroism | toHit 2 bonusDamage 2 saveVersusAll 3 immuneFear true | faithful |
| Raven's Cunning | int 4 allRolls 2 | faithful |
| Major Deflection | ac -5 evasion 15 | faithful |
| Severely Distracted | toHit -2 bonusDamage -2 evasion -10 allRolls -1 | faithful |
| Mammoth's Endurance | con 6 tempHp 40 | faithful |
| Major False Life | tempHp =20d6 + 4 * #level resistNecrotic 0.5 saveVersusDeath 2 | faithful |
| Greater Focus | toHit 4 saveVersusMagic 5 bonusSpellDC 4 bonusSpellSlots 2 | adapted |
| Archmage's Insight | int 6 allRolls 3 saveVersusAll 5 bonusSpellDC 4 bonusSpellSlots 1 | adapted |
| Greatly Inspired | toHit 4 bonusDamage 2 tempHp 15 saveVersusAll 2 | faithful |
| Major Reflect | reflectDamagePercent 0.75 | faithful |
| Major Spellturn | reflectSpellChance 0.75 | represented |
| Phoenix's Splendor | cha 4 toHit 2 bonusDamage 1 | faithful |
| Giant's Strength | str 6 bonusMeleeDamage =1d3 | faithful |
| Major Warded | saveVersusMagic 2 saveVersusAll 1 resistFire 0.25 resistCold 0.25 resistLightning 0.25 resistForce 0.75 resistAcid 0.25 resistSonic 0.25 resistNecrotic 0.25 tempHp =21 + 3 * #level | faithful |
| Major Weakened | str -4 bonusDamage -4 | faithful |
| Sage's Wisdom | wis 4 allRolls 2 saveVersusAll 2 | faithful |
| In Maze | noActions true untargetable true | faithful |
| Meditating | noActions true saveVersusMagic 2 resistForce 0.25 onTurnEnd [{"type":"heal","amount":"=1d2 + #level","target":"self"}] | faithful |
| Migraine | resistRadiant -2 resistSonic -2 | faithful |
| Mind Blank | resistPsychic 0.5 saveVersusWill 2 immuneCharm true immuneInsanity true immuneFear true immuneSleep true | faithful |
| Mindproof | resistPsychic 0.5 immuneCharm true immuneInsanity true immuneFear true immuneSleep true | faithful |
| Insight | saveVersusAll 2 bonusSpellDC 1 | faithful |
| Minor Reflect | reflectDamagePercent 0.25 | faithful |
| Minor Warded | saveVersusMagic 1 resistForce 0.25 tempHp =7 + #level | faithful |
| Mirror Images | ac -2 saveVersusAll 2 evasion 15 | faithful |
| Mocked | toHit -1 bonusDamage -1 saveVersusAll -1 | faithful |
| Naturality | resistPoison 0.5 resistAcid 0.25 immuneDisease true saveVersusAll 1 | faithful |
| Oathbound | ac -2 toHit 2 bonusDamage 2 onEnemyMelee [{"type":"attack","target":"attacker","description":"oathbound attack"}] | faithful |
| Oiled | resistFire -2 | faithful |
| Overwatching | bonusDamage 2 onEnemyMelee [{"type":"attack","target":"attacker","description":"overwatch attack"},{"type":"removeStatus","statusName":"Overwatching"}] | faithful |
| Paralyzed | noActions true str -5 dex -5 | faithful |
| Petrified | noActions true immuneFear true immuneCharm true immuneStun true immuneSleep true immunePoison true immuneDisease true | faithful |
| Poison | onTurnEnd [{"type":"damage","amount":"=1d4","kind":"true"}] | faithful |
| Praying | toHit 1 saveVersusAll 2 bonusHealing 2 tempHp 10 | faithful |
| Hunting Prey | ac 2 onAttacked [{"type":"damage","description":"being a marked target","target":"self","amount":"=1d8","kind":"true"}] | faithful |
| Prone | noActions true dex -2 | faithful |
| Protected | resistNecrotic 0.5 immuneCharm true | faithful |
| Pure Strike | toHit 4 bonusDamage 4 onAttackHit [{"type":"damage","amount":"=2d6","kind":"true","target":"target"}] | faithful |
| Raging | toHit 1 bonusDamage 2 ac 3 | faithful |
| Rallied | con 2 toHit 1 saveVersusAll 1 | faithful |
| Reckless | toHit -2 ac 2 | faithful |
| Reflect | reflectDamagePercent 0.5 | faithful |
| Riposting | evasion 3 ac 1 onMissReceived [{"type":"attack","target":"attacker","description":"riposte"}] | faithful |
| Scalded | allRolls -1 | faithful |
| Scaleskin | ac -8 resistFire 0.25 | faithful |
| Shielded | ac -1 tempHp 10 saveVersusMagic 1 | faithful |
| Armor Shred | ac 2 | faithful |
| Silence | noSpellcasting true | faithful |
| Slimed | resistAcid -2 | faithful |
| Slow | dex -5 initiative -10 extraAttacksPerTurn -1 | faithful |
| Soundproof | resistSonic 0.5 | faithful |
| Spellturn | reflectSpellChance 0.5 | represented |
| Eagle's Splendor | cha 2 toHit 1 | faithful |
| Steelskin | ac -10 resistPiercing 0.5 resistSlashing 0.5 | faithful |
| Stoneskin | ac -3 | faithful |
| Stormproof | resistLightning 0.5 | faithful |
| Bull's Strength | str 2 | faithful |
| Stunned | noActions true allRolls -2 | faithful |
| Sunmarked | saveVersusMagic -1 resistFire -0.25 resistRadiant -0.25 onAttacked [{"type":"damage","description":"being sunmarked","target":"self","amount":"=1d4","kind":"radiant"}] | faithful |
| Taunted | forceTarget you | faithful |
| Thirst | con -2 saveVersusAll -1 resistFire -1 | faithful |
| Time Stopped | extraTurns 3 triggerReactions false | represented |
| Time Walk | untargetable true ac -5 evasion 20 extraAttacksPerTurn 4 | faithful |
| True Sight | seeInvisible true | faithful |
| Vigorous | toHit 1 criticalRangeIncrease 2 con 2 tempHp 10 saveVersusAll 1 bonusDamage 1 | faithful |
| Vital Boost | con 4 tempHp 20 saveVersusAll 2 | faithful |
| Warded | saveVersusMagic 1 resistFire 0.15 resistCold 0.15 resistLightning 0.15 resistForce 0.5 tempHp =14 + 2 * #level | faithful |
| Waterproof | resistCold 0.5 | adapted |
| Weakened | str -2 bonusDamage -2 | faithful |
| Wildheart | toHit 2 bonusDamage 2 con 4 resistPoison 0.5 resistAcid 0.25 immuneDisease true | faithful |
| Owl's Wisdom | wis 2 saveVersusAll 1 | faithful |

### Difficulty tiers

6 in Orsino; 0 held by Kyr.

| Name | Ranks | In Kyr |
|---|---|---|
| 0 | peasant, grunt, untested | — |
| 1 | untested, rookie | — |
| 2 | seargeant, captain | — |
| 3 | veteran, champion | — |
| 4 | elite, paragon | — |
| 5 | epic, legendary | — |

### Dungeon kinds

5 in Orsino; 0 held by Kyr.

| Name | Shapes | In Kyr |
|---|---|---|
| Fortress | tower, keep, stronghold, citadel, bastion, redoubt, barbican, martello, outpost, fastness | — |
| Library | archive, vault, scriptorium, repository, bookhouse | — |
| Mine | cave, cavern, lair, delve, tunnel, hollow | — |
| Temple | fane, shrine, sanctum, reliquary, sanctuary, monastery, cathedral | — |
| Tomb | ossuary, cenotaph, crypt, catacomb, mausoleum, necropolis, sepulcher, charnel | — |

