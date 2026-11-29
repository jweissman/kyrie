# Negative space: Experience and Platform (the owner, 29 November, morning)

The project instrument read IV Experience as 13 of 14 capabilities represented and VI Platform as 7 of 7, its two
largest drivers for the better. The owner read that as a sign the two aspects were planned too shallowly, not that
they were nearly done, and gave two lists of ideas to fill their negative space: Experience, and Platform (in Dwarf
Fortress's structural spirit, then as a fantasy console's four pillars: operating, playing, authoring, explaining).

Each idea is mapped onto the feature map (doc/architecture/feature-map.json): a new capability of IV or VI, a matching
capability of III Simulation where it is plainly a simulation behaviour, or an existing capability it already is.
Each is a scenario in its capability's feature file (doc/features), met where a spec proves it and wanted otherwise,
and each such scenario cites this file in its Sources.

## The owner's words

Our project instrument says our drivers forward right now are --

```
  +13.9  IV Experience, Experience                      13 of 14 capabilities represented
    +10  VI Platform, Game                              7 of 7 capabilities represented
```

I feel like both are so _poor_ right now this indicates we haven't planned those sections deeply enough? Here's some ideas for experience, maybe some we haven't mapped yet -- maybe useful for filling in some negative space there.

```
1. Cross-Mode & Cross-Scale FrictionA place's reputation outliving its rulers: A town, roadhouse, tower, or holding keeps its old habits, grudges, or standing even after its leaders change or fall—so arriving there means dealing with inherited expectations rather than a blank slate.What stays behind when you leave: Things you claim, clear, provoke, leave unguarded, or stir up at a site don't freeze in amber—other actors, scavengers, locals, or rivals can move in or react while you're elsewhere.Scale mismatch between personal intent and group momentum: Trying to pull off a quiet personal move (sneaking, bargaining, slipping away) when a group, caravan, escort, or crowd around you has its own momentum and visibility.Borrowed stakes from another life or era: Stepping into a thread already set in motion—an old debt, an unsettled feud, an abandoned claim, or a named object whose past follows it into new hands.
2. Myth & World Structure Colliding With Ground TruthSupernatural rules that have teeth in ordinary scenes: Magic, spirits, bloodlines, or omens aren't just flavor labels—they bend what's possible, create strange costs or side effects, or clash with local norms and laws.Customs and law as live constraints: Local rules, hospitality, taboos, property claims, and authority change what counts as a normal act vs. a provocation—sometimes even when you didn't realize you crossed a line.Regional character shaping what's normal: A place's climate, terrain, scarcity, or history quietly sets baseline expectations—what people expect you to carry, fear, trade, or watch out for.Mysteries that stay partial until investigated: Strange events, odd places, or uncanny signs don't hand over their full explanation up front; pieces show up across places, talk, and observation.
3. Deep State Meets Partial PerceptionMisreading the room: Getting the tone, threat level, or motive wrong at first glance—mistaking a desperate person for a threat, or a quiet corner for safe ground—until closer attention or actions reveal otherwise.Information aging and going stale: What you heard or saw earlier was true then, not necessarily now—a road clears or floods, someone moves on, a rumor turns out half-right, or a lead goes cold.Traces that don't spell out the whole story: Footprints, damage, witnesses, or half-heard talk point toward something, forcing you to weigh whether to follow, check, or leave it alone.Being judged on incomplete evidence: Others act on what they think they saw, heard, or suspect about you—even if they have the wrong person, the wrong motive, or only part of the picture.
4. Escalation, Leverage, and Non-Binary OutcomesA situation escalating in stages: Trouble doesn't always jump straight to a fight to the death—warnings, posturing, demands, cornering, or calls for help can build before blows land.Bargaining when both sides have something to lose: Leverage isn't only gold—information, safe passage, sparing someone, dropping a claim, or holding a card can shift what someone is willing to do.Retaliation with a memory: Crossing someone—or their kin, patron, or faction—can come back later as pursuit, a closed door, a price hike, or a trap rather than an instant counterattack.Living with a bad outcome: Surviving a costly turn—wounded, stripped of gear, discredited, or forced to retreat—changes the next stretch of play instead of resetting the tension.
5. Quiet Ground vs. Active PressureDowntime that actually means something: Pausing to rest, tend gear, take stock, or wait out bad weather feels like a real breath between pressures, with its own small choices and risks.The world moving while you aren't looking: Events, shifts, or troubles develop in the background so returning to a place or checking in later can find things subtly or sharply changed.Ordinary life under a shadow: People trying to keep trade, talk, or daily routines going while trouble brews nearby creates a very different feel from a pure combat zone.Knowing when to press on vs. pull back: The interface and situation make it clear when you're stretching thin, overstaying your welcome, or biting off more than you can chew.

#### Offstage Causality & Delayed Consequences

* **Agents and actors acting on their own leads:** Rivals, investigators, thieves, or messengers move around, follow trails, or carry out errands on their own—so you can run into someone already partway through an errand or find a site altered before you arrive.
* **Delayed fallout from a past act:** A slight, a stolen object, a spared enemy, or a ruined place pays off ten scenes or three journeys later rather than immediately.
* **Unfinished business changing hands:** Something you left behind or didn't settle gets picked up, contested, or repurposed by someone else in the world.
* **Word traveling faster or slower than you:** News of what happened in one place might already be waiting at the next stop—or lag behind while you arrive ahead of the story.

#### Institution, Guild, and Household Friction

* **Internal splits inside a group:** People who share a banner or home don't always agree—old grudges, rival ambitions, or divided loyalties mean helping one member can annoy or alienate another.
* **Demands and expectations from above or below:** Leaders, patrons, elders, or subordinates ask for things—favors, protection, goods, presence, or restraint—that don't always line up with what's convenient.
* **Rules colliding with custom:** What's written or declared in theory clashes with what people actually do on the ground, creating gray zones where bending a rule has a cost.
* **Inherited burdens of a station or title:** Holding a rank, favor, or standing brings duties, eyes on you, or awkward obligations alongside whatever perks come with it.

#### Materiality, Craft, and Physical Contagion

* **Things carrying their origin and history:** A weapon, relic, garment, or piece of gear isn't just a stat block—where it came from, who owned it, or what happened around it can matter to who sees it or wants it.
* **Wear, degradation, and makeshift fixes:** Gear and spaces take real punishment over time—dulling, breaking, fouling, or getting patched together in ways that work for now but show strain.
* **Contagion, taint, or lingering residue:** Bad magic, corruption, filth, or strange exposure doesn't always vanish when the scene ends—it can linger on people, places, or objects and cause trouble later.
*  Improvisation under scarcity: When you don't have the proper tool, room, or resource, what you can scrape together or make do with changes the odds and the cost.

#### 4. Encounter Dynamics, Stances, and Shifting Momentum

* **Shifting advantage mid-encounter:** Footing, surprise, numbers, terrain, or a sudden turn can flip who has the edge halfway through a clash or standoff.
* **Reading intent before steel is drawn:** Body language, posture, crowd mood, or how someone answers can tip you off that a situation is about to turn—before anything starts swinging.
* **Unlikely allies and uneasy truces:** Sharing a common danger, a tight spot, or a mutual interest can force people who don't trust each other to cooperate—until the pressure lifts.
* **Withdrawal, pursuit, and getting away clean:** Breaking off an engagement, slipping away in confusion, or chasing down someone trying to flee feels distinct from standing toe-to-toe.

#### The World's Weirdness & Uncanny Edges

* **Signs that point to something unnatural:** Strange tracks, odd behavior in animals or locals, or wrong details in a place hint at something beyond ordinary bandits or weather.
* **Bargains and costs that aren't purely material:** Strange help, dark favors, or uncanny power ask for something heavy—a piece of yourself, a debt, a mark, or a lasting change.
* **Places that feel "off" before you know why:** A site's history, stillness, ruin, or strange arrangement creates unease before a single threat appears.
* **Knowledge that only makes sense piece by piece:** A name, a phrase, a scrap of lore, or a half-seen sign stays mysterious until another detail clicks next to it.
```

And on platform --

```
#### Saves, Start-Up, and World Continuity

* **Resuming into a world that kept moving or kept its history:** Loading or entering a world shouldn't lose who did what, what changed, or where things stand—nor pretend a long-running state never accumulated scars, debts, or unresolved threads.
* **Cold start vs. warm continuity without contradiction:** Whether a session comes up fresh, from a pre-built pool, or from saved state, the resulting world and starting situation should agree on facts, rules, and expectations rather than quietly diverging.
* **Cost scaling with world history, not just current screen:** As worlds grow older, wider, or more populated, start-up, saving, and transition work shouldn't silently bloat into heavy passes over irrelevant history.
* **Graceful handling of mismatched, partial, or legacy state:** When a save, world snapshot, or module set comes from an older shape or an incomplete state, the platform should diagnose or refuse cleanly instead of corrupting downstream state.

#### Incremental Computation, Causality, and World Time

* **Explanatory causality ("why did this happen, or why didn't it?"):** A platform that only computes outcomes without keeping *why* a rule fired, blocked, or stayed asleep leaves both play and debugging blind when something surprising occurs.
* **Deferred and catch-up simulation without cheating the world:** When places, actors, or processes advance offstage or get picked up later, catching up should respect real constraints, time, and friction rather than faking results or melting the clock.
* **Separating fact, belief, claim, and presentation:** What *is* true in the world, what an actor *believes* or *claims*, what a rule *permits*, and how a client *renders* it shouldn't get mashed into one blob.
* **Bounded re-evaluation under local change:** Small local changes—a step, a rumor, a weather shift, a single actor moving—shouldn't force unrelated parts of the world or UI to recompute as if everything changed.

#### Architecture, Rules, and Emergent Friction

* **Composable rules and interactions with real side effects:** Actions, abilities, objects, and conditions should interact through shared rules and costs rather than isolated ad-hoc branches that can't reach across scales or contexts.
* **Identity persisting across change:** A person, place, group, or thing that changes form, status, allegiance, name, or condition should still carry its continuity and past ties where appropriate.
* **Subtractable and replaceable subsystems:** Optional instruments, clients, or rule slices should be able to be absent, swapped, or constrained without leaving broken assumptions behind.
* **Scale-appropriate representation:** What matters at a local skirmish, a journey leg, a settlement, or a whole world shouldn't force every layer to carry every irrelevant detail at once.

#### Testing, Inspection, and Verification of Emergent Behavior

* **Observing *why* a run got stuck, repetitive, or off-pace:** Beyond pass/fail checks, tooling should show when play falls into ruts, misses intended beats, takes too long to reach real friction, or breaks under cold/unfamiliar inputs.
* **Proving invariance under different orders and schedules:** Real bugs often hide in *order*—which actor goes first, how steps are batched, or how a walk is paced—rather than just a single fixed script.
* **Replaying and inspecting weird world states:** Being able to step into or inspect a specific moment, seed, or failure case—and see what the world thought was going on—turns opaque bugs into concrete fixes.
* **Measuring real user-felt weight, not just raw numbers:** Timings and checks should reflect actual pacing, responsiveness, and readability across devices, input modes, and rendering options rather than isolated micro-metrics alone.

---

Looking at [Dwarf Fortress Development](https://www.bay12games.com/support.html), Tarn's structural design keeps returning to **where simulation mechanics cross boundaries and create unintended or demanding situations**—such as artifacts moving between hands and sites, roles bleeding into one another, local mechanics feeding larger economies or conflicts, and systems having real friction rather than clean shortcuts.

To keep pushing *new* top-down **Platform** ideas in that exact spirit—without repeating saves/loads, causal chains, or basic test runs—let's look at another set of structural fault lines where a platform/engine usually has quiet assumptions that break once things get rich.

#### Objects, Claims, and Custody Across Systems

* **Custody vs. ownership vs. claim:** Holding or wearing something isn't the same as owning it or having a right to it—so carrying, selling, displaying, or taking an item can carry disputed claims or lingering ties even across hands and sites.
* **Physical presence vs. abstract accounting:** Things that exist in the world (gear, supplies, bodies, artifacts, constructions) shouldn't quietly vanish or multiply when crossing between scenes, hands, storage, or modes.
* **Mutating or specialized objects:** Items can change state—worn down, altered, bound to a place or person, or carrying effects—without breaking the rules that govern how ordinary things are handled.
* **Competition over the same things:** Multiple actors, groups, or sites can want, hold, or contest the same objects or spots, creating friction outside a single linear quest.

#### Role & Perspective Shifts on the Same World

* **Same world, different vantage:** Stepping into a different role, place, or situation should change what you see, care about, and can act on—while keeping the underlying world's facts and history intact.
* **Mutual visibility across roles:** What one perspective does or leaves behind can become visible, inconvenient, or consequential from another vantage point rather than living in a sealed bubble.
* **Asymmetric capabilities and limits:** Different roles, kinds, or positions face genuinely different constraints and openings—not just swapped labels over identical mechanics.
* **Smooth handoff between modes or scales:** Moving from small-scale/personal action to broader movement, organization, or aftermath—and back—shouldn't feel like falling off a cliff or starting over.

#### World Scale, Sprawl, and Unvisited Edges

* **Unvisited places and distant populations still mattering:** Places and groups far from the current view still have their own state, movement, or pressures that can reach you later or shape what you find when you arrive.
* **Incremental detail as you close in:** Rough or distant facts can sharpen into concrete local detail when approached or examined, without contradicting what was already settled at a distance.
* **Crowding, sprawl, and local character:** Settlements, roads, borders, and wilds aren't uniform—density, activity, and local conditions should differ meaningfully from place to place.
* **Bounded work when worlds get big:** Larger worlds and longer histories naturally carry more data and relationships, so the platform needs clear ways to keep cost proportional to what's actually needed.

#### Rule Generalization vs. Special-Case Exceptions

* **General mechanisms over one-off scripts:** Capabilities and constraints should come from shared rules and structures rather than bespoke hacks that only work in one scene or one way.
* **Side effects and secondary collisions:** When two real rules meet—say movement, danger, social standing, or environment—their interaction should produce coherent consequences rather than silent clashes.
* **Room for the weird without breaking invariants:** Unusual rules, strange conditions, or edge cases should push the simulation in interesting directions while keeping core world consistency intact.
* **Clear boundaries when a rule shouldn't apply:** Knowing *where* a rule stops, gets blocked, or doesn't fit is just as important as knowing when it fires.
Looking at [Dwarf Fortress Development](https://www.bay12games.com/support.html), Tarn builds around deep structural intersections—where roles, histories, sites, magic, and world rules collide—but when you step into the shoes of a **creative director** or **fantasy console designer**, the platform itself has a personality, constraints, and ergonomics of its own. A great fantasy console or simulation platform doesn't just run rules; it makes **operating** it crisp, **playing** it legible and alive, **authoring** it expressive and forgiving, and **explaining** it transparent and surprising.

Looking across those four pillars in Tarn's top-down structural style, here is a deeper set of **Platform** experience pins—focused on how the machine feels and behaves in the hands of a player, author, operator, and explainer.

#### Operating (The Machine in Your Hands)

* **Crisp machine boundaries and honest limits:** The platform's capacities, budgets, modes, and constraints feel intentional and legible—like knowing how many channels, cells, or steps a machine has—so limits spark craft rather than mysterious stalls.
* **Frictionless switching between views, states, and modes:** Moving between a live run, a saved snapshot, an inspection state, or a different rendering lens feels immediate and grounded, keeping your place in the world instead of losing context.
* **Predictable pacing and tactile responsiveness:** Starting up, stepping forward, saving, or shifting states has a clear cadence—fast where you're iterating or reacting, deliberate where weight belongs.
* **Clean recovery when something goes sideways:** Bad inputs, broken assumptions, or out-of-range states surface clear diagnostics and safe fallbacks instead of silent corruption or dead ends.

#### Playing (Emergence You Can Actually Read)

* **Legible stakes amidst emergent mess:** When groups, weather, rumors, danger, and choices collide, the platform surfaces what is actually shifting without flattening complex causes into canned text.
* **Moments of quiet, tension, and payoff:** The pacing breathes—letting ordinary travel, preparation, or observation set up sharp turns, tight corners, or earned breakthroughs.
* **Consequences that stick and echo:** Choices, wounds, reputations, bargains, and shifts in the world carry real weight forward rather than resetting when the scene changes.
* **Room for improvisation and odd angles:** Players can test strange combinations, oblique approaches, or unconventional solutions and see the world respond coherently rather than hitting hard walls.

#### Authoring (Writing Rules, Situations, and Worlds That Compose)

* **Composable situations and parameterized hooks:** Authors can shape encounters, roles, pressures, and world rules that adapt to who is there and what the world holds, rather than hard-coding dead-end branches.
* **Graduated depth—simple to start, rich to layer:** You can sketch a quick setup, scenario, or rule cleanly, then layer in deeper motives, histories, costs, or edge cases as the idea grows.
* **World rules that carry their own consequences:** When an author introduces a custom rule, faction, magic, or setting quirk, it hooks naturally into world state, reactions, and trade-offs instead of floating as isolated flavor.
* **Fast feedback loops while shaping content:** Tweaking a scenario, rule, or setting lets you immediately see how it plays out in motion rather than guessing blind across slow rebuilds.

#### Explaining (Seeing the Why Behind the World)

One of the best parts of watching deep simulations—and one of the hardest things to get right—is understanding *why* the world behaved the way it did, whether you're a player piece-milling a mystery or a creator debugging a world.

* **Causal trails without spoiling the mystery:** The platform can trace *why* an event, refusal, rumor, or outcome happened while respecting what characters or players actually know at that moment.
* **Side-by-side truth vs. belief vs. telling:** Being able to see what actually happened in the world, what someone believed, and what got told makes both drama and debugging crystal clear.
* **Human-readable stories out of raw simulation state:** Complex histories, relationships, disputes, and chains of events can be surfaced as clear accounts rather than raw internal tables.
* **Inspectable moments and "what if" clarity:** Being able to look closely at a turn, seed, or state—and see what blocked or enabled an outcome—turns mysteries into things you can understand and reason about.
```
