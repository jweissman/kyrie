# Concept algebra: occupations that combine, inherit and drive an economy (direction, prior art)

The owner, 29 November, late:

> "Cartesia's engine had a large set of 'concept algebra' that I was thinking we could at least explore to permit
> connections between things in certain cases? For instance here's the professions … it would be a dream to make this
> (a) governing how large-scale evolution of simulated economies actually works -- ie dictated by what the occupations
> your people can do; (b) something that actually changes and shifts over time (you inherit either one of your parents
> occupations, but could also get their combination in rare cases); (c) a tree that could offer perks, with a paragon
> quest for each profession and teaching you a means to survive; (d) individually connecting the professions to one
> another; etc. There are more general lists of 'combinations'. Anyway, I mention it as prior art and not even fully
> sure how it fits in but thought you should know about it"

This is a direction, kept whole and not commissioned. It is the owner's prior art, recorded so it shapes what comes next.

## What Cartesia has

`~/work/cartesia/tce` is the Tiny Card Engine (Ruby, an Electron front). Its `data/concepts` is a combination
algebra written as `A + B = C`, about 46,750 lines across sixteen element lists and the general combos:
- occupations;
- archetypes;
- backgrounds;
- creatures and species;
- effects;
- elements;
- events;
- feelings;
- ideas;
- landforms;
- objects;
- climates and settings;
- colours.

**Occupations:** 356 rules over 288 occupations. Baker + Innkeeper = Tavernkeeper; Artisan + Muse = Poet; Blacksmith +
Blacksmith = Armorer; Beastmaster + Sorcerer = Dragon. Fifteen are never made, the roots: advisor, courtesan, drunkard,
guardian, herald, huntress, judge, monk, necromancer, playwright, secretary, student, thief, wanderer, and one stray
(mountain).

**archetypes/basis.txt** grows a whole archetype tree from four seeds: hero, villain, explorer and guardian. Hero + Villain
= Rebel, Explorer + Guardian = Mentor, and then Warrior + Hero = Knight.

## Where it could fit

The owner's four uses, each placed against what Kyrie has:

**(a) An economy driven by occupations.** A settlement's economy grows from what its people can do. An occupation
present makes its goods and needs its inputs, and a combination unlocks a new trade when two meet. It fits the
civilizational atlas (gamma's commission) and Deem's generation of towns. In the reference game it would be the first
town's two traders and shrine, and what their trades make possible.

**(b) Occupations inherited and shifting.** A child takes one parent's occupation, or rarely their combination. It
fits the long campaign (direction-2026-11-27-the-long-campaign.md) and lives led onward. The world's census of
occupations then evolves over generations as the algebra allows.

**(c) A perk tree with a paragon quest for each.** An occupation's tree offers micro-perks, the owner's
"micro-perks" in the character book (owner-book-and-charms), and its paragon quest teaches a means to survive. That
maps onto the background and trade steps of creation, and onto situations in the kits library.

**(d) The professions connected one to another.** The algebra is a graph: who can teach whom, who needs whom. Bonds
(the shrine-keeper's) and errands could follow its edges.

**And the arcana.** Cartesia is a card engine. The owner's cards "trigger certain conditions -- we should try to
discover the rest ourselves". A combination algebra over the cards (two carried cards whose concepts combine yield a
third effect, found by holding them together) is exactly discovery by combination. It is the arcana builder's to weigh.

## Licence and form

Cartesia is the owner's own, so its data may be brought over. Bring it as Deem tables (`A + B = C` as a combination
table, with a lint that every result is reachable from the roots) and as Kyr declarations, never Ruby.

## A first proof, when commissioned

The occupations algebra as a Deem combination table, with the reference town's people's trades drawn from its roots
and first combinations. One rare inherited combination in a lineage shows (b). A census says which occupations the
first country holds and which it could reach.

## Chancery's features: a graded character model (the owner, 29 November, later)

Cartesia's chancery (`tce/lib/chancery`) describes a character by graded features, each a scale of four to six words
from least to most, in four families:
- **physical:** spirit, strength, cunning, agility, guile. Strength runs weak, robust, mighty, indomitable.
- **social:** wealth, sophistication, power, knowledge. Wealth runs impoverished, comfortable, affluent, luxuriant,
  opulent, decadent.
- **mental:** insight, depth, education, disposition, valor, presence.
- **spiritual:** wit, empathy, integrity, beauty, charm, resolve, temperament, gender, philosophy, faith, demeanor,
  justice.

The owner: "might be helpful for narrating things, and I do just like it as a character model too".

**Where it fits:**
- **Narration.** A person is said by one graded word where a number stands behind it: a mighty smith, a sly
  factor, a devout keeper. One word, chosen by the scale, never a list (the prose rules). Where the engine has the
  quantity, the word is read from it. Strength, agility, insight, education and presence map to the SRD's six; wealth
  maps to coin and station (the owner's commoner, yeoman, landholder, hero ladder); power to standing and renown;
  valor to morale. The word then rises as the quantity does, so the narration tells a change.
- **The character model.** Features the engine doesn't yet hold (guile, sophistication, wit, empathy, integrity,
  faith, demeanor, justice) become generated traits of the world's people, drawn by Deem per person (and per
  occupation, with the concept algebra). They are read by talk and by bonds: an incorruptible keeper refuses a bribe,
  a sardonic dealer answers so. The character page's book could show the company's own as words, never numbers.
- **Voice.** A speaker's features choose their register (the speech rules): a droll speaker's turn differs from a
  grim one's.

**A first proof, when commissioned:** the scales as a Deem table, the reference town's three people each drawn with
three features, and one place in narration and one in talk where a feature's word is read from the engine's quantity
and changes when it does.

### Temperament's sixteen roles (the owner's eco, earlier still)

Chancery's `temperament` scale (guardian, artisan, rational, idealist) comes from the owner's earlier project eco,
where each temperament opens into four social roles, after Keirsey's temperaments:
- **idealist:** champion, healer, teacher, counselor;
- **rational:** inventor, architect, fieldmarshal, mastermind;
- **artisan:** performer, composer, persuader, crafter;
- **guardian:** provider, protector, supervisor, inspector.

**Where it fits:**
- **Behaviour.** A person's role says what they do in a scene, not only how they are described. A counselor asks
  the company what troubles it; an inspector checks the company's goods at the gate; a provider feeds the hungry
  stranger; a mastermind plans against them. It gives talk its initiative (the owner's direction: conversation owned
  by the engine, people asking the company questions; OR-165), and gives bonds what each person values in a
  companion.
- **The occupations.** A role sorts the concept algebra's 288 occupations into sixteen families (the
  Tavernkeeper a provider, the Curator an inspector, the Poet a composer), so a settlement's economy (OR-2536) has
  its temperaments as well as its trades.
- **The company.** The player character's own temperament and role are a creation question, or are inferred from
  what the player chooses. They are shown as words in the book, and they shade which perks and paragon quests are
  offered.

This belongs to OR-2537's first proof: the reference town's three people each with a temperament and role that their
talk reads.
