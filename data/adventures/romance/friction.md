# The Rose of Orlane: friction

This branch is a deliberately traditional adventure romance: visible treasure, captives in danger, a dragon fought in its lair, and magic learned from a recovered book. It belongs away from the starting settlement as a province to discover.

- A rescued group can leave its prison, but Kyr has no compact authored `Rescue` whose captivity, release and aftermath remain one semantic object.
- `Resolve teach` gives runnable spells to a caster and correctly gives none to a non-caster. The prose cannot say which named reader learned which spell without parallel state.
- A hoard is several ordinary items in a room. That needs no new system, but reach should recognize taking treasure as the point of the scene.
- Returning a heavy bell is holding one item, not a carrying problem shared by the company. Expedition logistics deserve a later proof slice, not a special case.

The inscription opens the prison, the prisoners identify the spellbook, the book teaches usable magic, and the returned bell changes Orlane. None is decorative talk leading nowhere.

## Phase II, 10 December

- A rescue bargain can reuse ordinary `Action`, `Resolve` state and the screen's
  states; no combat resolver was added. Saint Arda's clue now changes who may be
  hurt before the dragon fight begins.
- The three rescued treasure-seekers are still one group. The language's
  `Rescue` semantics remain missing, so their release, travel and bell-carrying
  are expressed by a relation, a world move and an ordinary item transfer.
- A spared dragon is mechanically distinct from a dead one at the ending, but
  the ordinary take action can still put the hoard in play. Deeper ownership and
  theft semantics remain outside this slice.
