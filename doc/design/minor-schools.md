# Minor schools

An Illuminationist starts with a choice of lights. Dancing Lights follows a friend for a minute. Flare takes the
edge off a sentry's aim. The first hard choice comes when a friend needs a light and the enemy needs blinding.

A mage takes **Minor schools…** on the page of arts. Reading the courses leaves the old choice in place.
Taking one spends the same choice as a major school. Its title goes on the character sheet. It costs the
same slots to cast a spell, however many teachers know it.

## Building a course

Start with one act. Change the person it happens to, the time it lasts or the risk the caster takes.
A lesson should make a player reconsider a decision in a fight, on the road or in the dark.

| Title | Starting point | The decision that changes with practice |
| --- | --- | --- |
| Illuminationist | Dancing Lights | Dazzle the watchers or light a companion. Daybreak burns a whole rank, especially the dead. Mirror Rampart turns the light back to shield the company. |
| Acoustician | Wail of the Banshee | Shout leaves survivors deaf. Greater Shout can stun them too. A tough foe can resist the stun and still lose hearing. |
| Gatekeeper | Maze | Short Step gets only the caster out of a snare. Dimension Door gets the company out of a fight. Maze removes the foe instead. At ninth level Summon Colossus opens the gate the other way. |
| Summoner | Summon Monster IX | Call an ally to cover a retreat or press an attack. At higher levels the ally can hold the line for longer. |
| Chronomancer | Time Stop | Borrowed Moment buys one action for a ward or escape. A master can spend several actions preparing the same ambush. |
| Oneiromancer | Weird | Sleep is limited by Hit Dice. Phantasmal Killer risks two saves against one mind. Weird takes that risk across a whole band. |

Dimension Door currently resolves as certain retreat. The player cannot pick a square or cross a locked door
with it. Short Step clears entanglement and gives one round of displacement. It leaves the caster in the fight.

## Keeping a spell's identity

* The school and tradition still determine the ordinary lists. Each spell has one primary subschool in
  `data/catalog/subschools.json`. Use the SRD heading where it names one. Elsewhere use the spell's main
  effect. Light, sound and time are local subjects. A divine spell can share one with an arcane spell.
* A course in `data/catalog/traits.json` has a title, a subject and one playable arcane lesson at each level
  from zero through nine. The subject supplies alternatives across schools. A teacher can also borrow a
  technique. Oneiromancers teach Sleep, which keeps its compulsion tag. A Gatekeeper borrows Knock.
  The handbook gives the full sequence. The starting hand and the level-up choices use the same list.
* The broader families in `data/sources/families.json` can include prayers, unbuilt spells and design notes.
  The Illuminationist studies arcane Daylight. The divine Daylight remains a prayer.
