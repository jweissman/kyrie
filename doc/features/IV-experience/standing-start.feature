# IV. Experience › Beginning.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: A standing chosen at the start: commoner, hero, aristocrat, prince

  Scenario: asks the standing in a phase of its own, its four by what each holds and owes, taken by a hold
    Spec: test/features/character/standing-chosen.pin.test.ts
    In: Character › A standing chosen at the start
    Test: asks the standing in a phase of its own, its four by what each holds and owes, taken by a hold

  Scenario: sets out with the standing chosen, the commoner with a dagger and the life made saying so
    Spec: test/features/character/standing-chosen.pin.test.ts
    In: Character › A standing chosen at the start
    Test: sets out with the standing chosen, the commoner with a dagger and the life made saying so

  Scenario: makes an aristocrat a noble, not asked a heroic calling, and a hero a hero again
    Spec: test/features/character/standing-chosen.pin.test.ts
    In: Character › A standing chosen at the start
    Test: makes an aristocrat a noble, not asked a heroic calling, and a hero a hero again

  Scenario: is drawn by the mono page and by the Spectrum as every step is, its four rows and the way out
    Spec: test/features/character/standing-chosen.pin.test.ts
    In: Character › A standing chosen at the start
    Test: is drawn by the mono page and by the Spectrum as every step is, its four rows and the way out

  Scenario: sets out each of the four with its own purse, kit, name and clock
    Spec: test/features/character/standing-starts.pin.test.ts
    In: Character › Each standing's start
    Test: sets out each of the four with its own purse, kit, name and clock

  Scenario: earns a living by the day in the first town, spent and slept, until someone vouches for them
    Spec: test/features/character/standing-commoner.pin.test.ts
    In: Character › The commoner lives in the engine
    Test: earns a living by the day in the first town, spent and slept, until someone vouches for them

  Scenario: does not offer the First Aims to a commoner who has done two of its parts
    Spec: test/features/character/standing-commoner.pin.test.ts
    In: Character › The commoner lives in the engine
    Test: does not offer the First Aims to a commoner who has done two of its parts

  Scenario: buys plate and wears it into the fights, is above hiring on, and meets the house's debt
    Spec: test/features/character/standing-aristocrat.pin.test.ts
    In: Character › The aristocrat starts rich, with a clock running
    Test: buys plate and wears it into the fights, is above hiring on, and meets the house's debt

  Scenario: loses the house's name when the purse is spent past the debt, and can be taken on after
    Spec: test/features/character/standing-aristocrat.pin.test.ts
    In: Character › The aristocrat starts rich, with a clock running
    Test: loses the house's name when the purse is spent past the debt, and can be taken on after

  @OR-3946 @P1 @requirement
  Scenario: The prince's succession decided by the world on the tenth day
    Wanted: The prince's clock proven in play: the claimant's letter on the first evening, and on the tenth day the
      claim held where the deep under the town was gone down into, else passed (the station an aristocrat's) | the
      owner, 29 November, evening ("the prince tests clocks and factions")
    Status: open (29 Nov)
    How: data/standing/prince is written (succession, deed_done, claim_held, claim_lost); wanted, a seeded walk
      that holds the deed and one that does not, and a claimant who acts on the clock (an envoy to the town, a rival
      bidding for the town's three: a faction, OR-3171's demands from above)
    When: M22-beta, Game

  @OR-3947 @P2 @direction
  Scenario: The vizier, the king and the Dark Lord as standings of the same world
    Wanted: The rest of 19 November's six (directions-2026-11-19.md §3, §5; OR-3989, OR-3991): a vizier (delegated
      authority, a principal's orders on their own clock, intelligence and intrigue), a king (office: orders that move
      companies, an envoy's acts), a Dark Lord (an advanced start or a transformation), each a combination of holdings,
      reach, obligations and clocks in data and Kyr, never an engine of its own | the owner, 19 and 29 November
      Archaeology (21 Dec, F12): greater standing grants reach, not the simulation's private truth: a king or a vizier
      decides on incomplete reports | the owner's archaeology, 21 December (asks/2026-12-16-archaeology.md, F12).
    Status: open (29 Nov)
    How: one more entry in data/standing/standings.json and a module of its own each; first the two-faction spike (§5) that
      the king's and the vizier's orders need
    When: M22-gamma

  @OR-3948 @P2 @requirement
  Scenario: Retainers who come with a standing
    Wanted: An aristocrat's steward and a prince's sworn man-at-arms set out with them (travelsWith from the first),
      costing their keep, leaving when unpaid |
      doc/design/direction-2026-11-29-standing.md (archived: docs-prune-2026-12-28)
    Status: open (29 Nov)
    How: a companion written by the standing's module as RegionRecruits writes one, its wage a clock
    When: M22-beta, Game

  @OR-3949 @P1 @requirement
  Scenario: The quest-giver's heroic work and the institutions gated by standing
    Wanted: The town's reliable quest-giver and its institutions (anchors-1129) each ask `not lowly(party)` of their
      heroic jobs and ranks, and offer a commoner the ordinary work (the floor), so a commoner lives first and is
      vouched for before the heroic work opens | the owner, 29 November, evening ("The commoner shouldn't have access
      to most heroic-level quests and engagements")
    Status: open (29 Nov)
    How: one condition on each heroic job and rank (data/rules/station.kyr's lowly, genteel); a pin that a commoner is
      offered the floor's work and not the heroic, and a hero both
    When: M22-beta, Game

  @OR-3950 @P2 @direction
  Scenario: Hidden perks and the jackpot path drawn by standing
    Wanted: The creation brief's rare draws (catfolk's, Omniscience, the Knight of faith) placed by the life-lot: the
      poorest start carrying the most room for the hidden one | the owner, 29 November (owner-planes-creation-death)
    Status: open (29 Nov)
    How: a standing's table names its hidden perk chances; designed in direction-2026-11-29-standing.md, not built
    When: M22-beta, creation

  @OR-4573 @P2 @requirement
  Scenario: An aristocrat set out by address takes no heroic calling either
    Wanted: An aristocrat set out by address takes no heroic calling either: creation makes the aristocrat a noble
      (StandingCallings), but a life set out with `--as human/warrior/… --standing aristocrat` (the runner, the terminal,
      test/features/character/standing-aristocrat and standing-starts) still sets out a warrior born to a house, who
      buys plate and wears it | play-1130, 30 November
    Status: open (30 Nov)
    How: acceptance: the world's start takes the standing's calling whatever the address says (or refuses the pair,
      as a people refuses a calling), and the aristocrat's pin re-cut for the noble: a crew hired with the house's coin
      and armour it can wear, its debt met or lost as now
    When: M22-beta, Game

  @OR-7490 @P2 @direction
  Scenario: A prince begins constrained, captive, with strategy points to make incredible offers
    Wanted: A prince's (or king's) start is constrained, arguably more hardly than a commoner's: kidnapped, sharing a
      cell with a thief who hates royals and the prince's family in particular ("THIEF. Pah! Baughwa! I hate the name
      of Alarion! / PRINCE ORDYS OF ALERIA. Well, I am no Alarion I to be sure. For good or for ill."). A strategy
      point wins over a recalcitrant ally; the prince works out of a complex with a little fighting and mostly by
      commanding a retinue, upgraded as a troupe | the owner, 4 December
    Status: open (4 Dec)
    How: a direction; proved first as the prince's opening in the reference game
    When: M23, Game

  @OR-7491 @P2 @direction
  Scenario: Three orders of points: leadership for a troupe, command for a region, strategy for the world
    Wanted: The higher orders of play improve the population rather than the hero: leadership points configure,
      upgrade and specialize a small group (a venturing unit as the guild organizes them); command points bestow
      benefits on the whole region the safehouse's aura reaches; strategy points are story points on the global
      stage, wish-like transformations or major deployments. A troupe upgraded as one is the emerging idea | the
      owner, 4 December
    Status: open (4 Dec)
    How: a direction; with the standings' points pages (owner-entrypoints-1202) and the wealth chart (OR-7451)
    When: M23, Game

  @OR-7725 @P2 @direction
  Scenario: An aristocrat founds a house, placed in a high city
    Wanted: An aristocrat founds a house, choosing its elements (insignia, animal sign); it is placed in the world as an
      institution in a high city, so it exists, and countrymen know the character by it | the owner, 6 December
    Status: open (7 Dec, register-1207)
    How: held for the next sprint
    When: M23, World

  @OR-7726 @P2 @direction
  Scenario: A king chooses a house and the character of the realm
    Wanted: Kings choose from a few predefined houses and the character of their realm, as scenarios: (a) poor but
      exuberant, young and lively; (b) great and populous, on the verge of seven catastrophes, its council deaf to the
      lich; (c) a desert kingdom of nomads where only the capital stays put; (d) a scholastic kingdom whose towers
      squabble as the warlord approaches. The arc: unite city and region, unseat the dark lord | the owner, 6 December
    Status: open (7 Dec, register-1207)
    How: held for the next sprint; beside OR-7490 and OR-7516
    When: M23, World

  Scenario: keeps the Bonfire's light from the first frame of a life made through creation, and never wants for it
    Spec: test/features/character/standing-commoner.pin.test.ts
    In: Character › The commoner lives in the engine
    Test: keeps the Bonfire's light from the first frame of a life made through creation, and never wants for it

  @OR-8615 @P2 @direction
  Scenario: The standings named as the age named them: Villein, Freeholder, Guildsman, Knight, and Lord
    Wanted: Common, Hero, Aristocrat and Prince renamed Villein, Freeholder, Guildsman and Knight, the logic the same
      (whether the safe-house is owned, how well it is furnished, whom nearby one may order): the villein the commoner
      calling, the freeholder any heroic calling, the guildsman and the knight the aristocrat's; a fifth, Lord, a purely
      strategic start as a prince or a minor king; and a pass over the material (creation's words, the encyclopedia,
      adventures that name a standing) | the owner, 15 December (asks/2026-12-15-standings-tethys-economy.md (archived: docs-decisions-2026-12-28))
    Status: open (15 Dec)
    When: M22-beta, Game

  @OR-8649 @P3 @direction
  Scenario: Every point spend narrativised
    Wanted: The owner, 2 December: "every point spend is meaningfully narrativised" (the signet order, the will save):
      a point spent at a standing's start told as what it bought in the world, not as a number moved | the owner, 2
      December (memory: owner-entrypoints-1202); unticketed until the lead's spin-down review of 15 December
    Status: open (15 Dec)
    When: after M22-beta

  @OR-10060 @P2 @direction
  Scenario: The aristocrat holds more kinds of wealth, each a sense of its own
    Wanted: The aristocrat holds more kinds of wealth than coin (jewels, platinum, letters of credit), each read by a
      wealth sense of its own; the wealth chart's ten thousand coin stands meanwhile, the owner: "we don't need to
      move on the aristocrat now in any way -- it's fine as is" | the owner, 25 December (asks/2026-12-25-letter-of-
      credit.md)
    Status: deferred (25 Dec): the owner's idea, nothing built now
    When: M22-beta, Game

  @OR-10061 @P3 @direction
  Scenario: The aristocrat's stake in standing and favour
    Wanted: The aristocrat's stake is the house's name: standing and favour with the liege-lord and the town, which
      deeds and debts move (beside OR-10060) | the owner, 25 December (asks/2026-12-17-letter-of-credit.md)
    Status: deferred (25 Dec): with OR-10060
    When: M22-beta, Game

  @OR-10062 @P2 @requirement
  Scenario: Money is a sense of its own, never in the place's head
    Wanted: Money is a distinct concept on the resting scene: a widget, a money sense, active when the life holds
      money, never shown just anywhere nor mixed into the title or headline of the place (beside OR-9748) | the owner,
      25 December (asks/2026-12-17-letter-of-credit.md)
    Status: open (25 Dec)
    When: M22-beta, Game

  @OR-10063 @P2 @requirement
  Scenario: A weather sense, shown when it changes outside
    Wanted: A weather sense: a tiny rounded square with a soft depiction of the weather's state, an optional widget
      active when the company goes outside and when the weather changes | the owner, 25 December
      (asks/2026-12-17-letter-of-credit.md)
    Status: open (25 Dec)
    When: M22-beta, Game

  @OR-10064 @P1 @direction
  Scenario: Only meaningful changes are surfaced
    Wanted: Every surface (the head, the senses, the telling) shows what has changed and matters, never repeats the
      current state of things: the money, the weather, a place's facts said when they change, not on every page | the
      owner, 25 December (asks/2026-12-17-letter-of-credit.md)
    Status: open (25 Dec)
    When: M22-beta, Game

  @OR-10931
  Scenario: A house's heir, sent to the inn for a crew, is led to whoever there would come along (OR-10931)
    Spec: test/small/process-contract.test.ts
    In: an aim that waits on a companion
    Test: is furthered by asking one along who is not yet willing, and then by taking them on

  @OR-13917 @P2 @direction
  Scenario: An aristocrat and a prince begin among affairs already under way, and never as a commoner with more coin
    Wanted: The commoner establishes a life; the adventurer becomes someone extraordinary; the aristocrat inherits a
      house, its standing and what it owes; the prince inherits an old wrong of the realm, and great means to meddle
      in it. Each begins in its own arena, with its own authority, company and duties: patronage, succession, a
      rivalry, an affection, a quarrel of faiths | the owner, 30 December (asks/2026-12-30-territory-and-drama.md,
      DR-638)
    How: in the quarter of OR-13916. Acceptance: one opening of each, whose first three choices a commoner could not
      be offered, and whose first day changes what somebody of the household intends. OR-7490's captive prince is one
      such beginning, and no longer the only one; beside OR-7725, OR-3946, OR-7516
    Status: open (30 Dec)
    When: M22-gamma, World
