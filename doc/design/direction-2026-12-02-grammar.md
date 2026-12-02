# The grammar of the interface (the owner, 2 December, after a playtest)

The owner's words, kept whole. The immediate defects are filed in doc/architecture/bugs.md (OR-7180 and on); the
directions are wanted scenarios in their capabilities' feature files. The owner's instruction governs the order: "Do not
allow the broader ambitions to delay the immediate repairs. But please understand the repairs in relation to those
ambitions."

---

So I've returned to playtesting and am already encountering what feel like P0/P1 issues within the first few
interactions. We need to take the baseline experience much more seriously. Some of these are straightforward
regressions; others reveal that we still haven't established a sufficiently coherent artistic and interaction grammar.
Please distinguish the immediate defects below from the broader experimental and creative directions. I don't want the
latter to distract from repairing the former, but neither do I want the repairs to occur without an understanding of
what we're ultimately trying to achieve.

## 1. Immediate defects and regressions

### Title page

The buttons are too large. The title page needs greater restraint, elegance and compositional balance.

It may benefit from a purely graphic emblem or sigil at the top, although I don't want us to introduce meaningless
ornamentation simply to fill space.

The embers are promising. They give the title page a certain atmospheric identity without requiring an elaborate
illustration. We should consider enhancing and varying that treatment.

The title page is our first aesthetic encounter with the player. It deserves to be deliberately composed rather than
treated as a utilitarian menu.

### Menu action items

The action items still do not feel sufficiently smooth, clean or coherent in their interaction.

Please investigate the whole experience of moving between available actions, soft committing, committing, receiving
feedback and transitioning into the next set of possibilities.

This is not necessarily a request for more animation. It is a request for a more precise and satisfying rhythm of
interaction.

### Zodiac and sky instrument

The sky instrument is currently broken in several significant respects:

- Zoomed targets are incorrectly positioned, sometimes appearing approximately 500 pixels above where they should be.
- Elements are cut off by the viewport.
- Orientation, alignment and arrangement are incorrect during inspection.
- Although the pacing appears to have improved, the sequencing has regressed.
- The instrument sometimes begins zooming toward an object and then immediately returns to the full view.

This last issue suggests an underlying state-transition or synchronization problem. Please investigate it as such
rather than applying another superficial adjustment to animation timing.

The instrument should possess a coherent lifecycle: overview, attention, transition, focused inspection, sustained focus
and deliberate return.

It should not automatically undo its own focus state.

Check the relationship between engine focus, client animation state, soft commitment, committed actions, encyclopedia
selection and the recomposition of available actions.

### Class selection

The class selection interface is cut off at the side of the screen and is insufficiently well ordered.

However, this is not the principal problem.

Hovering over a class triggers an encyclopedia entry which effectively replaces much of the left-hand side of the screen
with parchment. This creates a severe visual discontinuity because the underlying composition was not itself parchment.

The problem is not simply the size or placement of the encyclopedia entry. It is that we haven't properly separated the
constituent layers of the interface or established a coherent material language for the page.

## 2. Establish a rigorous grammar of the interface

I want to distinguish four fundamentally different components of the player experience.

| Component | Purpose |
|---|---|
| Narration | Communicates what is occurring, what the protagonist perceives, and the significance of the present circumstances. |
| Menu action items | Express the authoritative possibilities available to the player. |
| Instrument | Provides a visual, spatial and potentially interactive representation of the same possibilities. |
| Encyclopedia note | Supplies relevant knowledge, description, illustration or explanation concerning the object of the player's attention. |

These are distinct responsibilities. They should not continually collapse into one another.

### The instrument

An instrument is an alternative visual means of exploring and selecting from the available actions.

It should never allow the player to perform a gameplay action for which there is no corresponding authoritative action
item.

The sky is an instrument. A collection of tarot cards can be an instrument. A set of character figures can be an
instrument. A rotating arrangement of class emblems can be an instrument.

The instrument might be three-dimensional, spatially composed, animated or otherwise visually expressive. It is not
simply another arrangement of large menu buttons.

An instrument can occupy as much as 90% of the visual field when appropriate. The other elements do not need to compete
with it for attention.

But its expressive freedom must not produce a second action system.

Hovering over, selecting or committing to an object in the instrument must correspond to the same semantic operation as
doing so through the menu.

The available actions should have the same identities and consequences regardless of how the player encounters them.

### The encyclopedia note

The encyclopedia note is not the instrument.

It is an editorial and intellectual accompaniment to the player's attention.

When the player soft commits to something, relevant encyclopedia content may appear. That content should remain stable
until the player directs their attention elsewhere.

It should not flicker in and out because the pointer briefly leaves an element, an animation occurs or the underlying
action list recomposes.

The system should retain the last meaningful object of attention.

If the player begins exploring another object, the note can update accordingly.

We should think of this as a sustained relationship between attention and knowledge rather than a conventional transient
tooltip.

### Material coherence

Different kinds of experience should have different visual materials, but those materials need to be internally
coherent.

If a page is going to prominently surface encyclopedia illustrations and entries, the entire page should generally
belong to the parchment aesthetic.

Do not flicker a large piece of parchment onto an otherwise dark glass composition.

The encyclopedia should feel as though it belongs to the page, rather than temporarily interrupting it.

Combat, on the other hand, should almost certainly not be parchment.

Combat should emphasize the painted environment, simple black or near-black interface surfaces, legible figures,
silhouettes, strong contrasts and clear visual punctuation.

We should take the Spectrum combat presentation extremely seriously as a reference. It is remarkably close to the kind
of clarity and energy we want.

We can exploit the greater capabilities of the baseline client—portraits, lighting, colour, richer imagery and
sound—without abandoning that fundamental simplicity.

### Class selection as an instrument

Consider presenting the class emblems as figures arranged on a rotating wheel or turntable.

Alternatively, they might be composed as a coherent group, with the object of attention becoming prominent while the
surrounding figures recede.

The visual relationship among the classes should be interesting in itself.

The player explores the group, directs their attention toward a class, sees its corresponding encyclopedia note and
commits through the authoritative action system.

This gives us a concrete opportunity to prove that the four constituent layers can coexist coherently.

Please do not solve the class page solely by resizing its current cards.

Use it as a test of our larger conception of instruments.

## 3. A coherent lifecycle of attention and commitment

We need to investigate the general state machine behind these experiences.

There should be meaningful distinctions between:

- Something being available.
- Something receiving attention.
- Something being soft committed.
- An instrument transitioning into a focused representation.
- A focused representation being sustained.
- An action being committed.
- Its consequence being presented.
- The new situation becoming available for interaction.

Hover, soft commitment and hard commitment should not become interchangeable events.

An animation finishing should not independently change what the engine believes the player is attending to.

An encyclopedia entry appearing should not inadvertently cause the instrument to reset.

An update to the action list should not necessarily erase an otherwise valid focus.

A narration update should not prematurely terminate the presentation of the previous action's consequence.

We need a disciplined account of the relationships between these events, including what happens when the player acts
rapidly, changes their mind, resizes the viewport or interrupts an animation.

This should be tested across instruments, not merely repaired on the zodiac page.

The zodiac is exposing a general problem.

## 4. Back, return, reversal and reconsideration

I increasingly think we need a universal convention for returning or reconsidering.

Ideally, this is not merely a client-side Back button. It should be expressed through the engine's understanding of what
the protagonist has just done.

The fourth foreground action seems like a potentially appropriate place for this.

| Previous activity | Possible return action |
|---|---|
| Entered a room | Return to the previous room |
| Departed from a person | Speak to that person again |
| Entered a focused interaction | Return to the surrounding situation |
| Sold an item | Buy the item back at the original transaction price |
| Entered a shop | Return outside |
| Began inspecting an instrument | Return to its overview |
| Entered a character-creation selection | Return to the previous selection |
| Undertook an irreversible action | Gather your thoughts |

We should investigate a short grace period for reversing recent transactions without financial penalty. Buying back
something just sold should not become an opportunity for the game to extract an arbitrary fee.

The broader principle is that the engine should understand the continuity of the protagonist's recent activity.

This is not necessarily a universal Undo mechanic.

Returning to a room is not the same as erasing what happened there. Buying an object back is not the same as reversing
history. Reconsidering an irreversible decision is not the same as cancelling its consequences.

Preserve the difference between returning, compensating, withdrawing, reconsidering and actually reversing a state
change.

Where a return is physically or socially impossible, the game should acknowledge that fact rather than silently offering
an invalid action.

Gather your thoughts could provide a meaningful fallback when no ordinary return action exists.

The player should almost never experience the feeling that they have accidentally entered an interface or situation
from which the game provides no intelligible way to proceed.

## 5. Gather your thoughts: the intellectual life of the protagonist

Gathering one's thoughts should eventually become much more than a fallback action or a route into a
character-management menu.

It should provide access to a substantial intellectual dimension of Westernesse.

Clues found throughout the world must cash out in genuinely interesting ways.

A clue should be capable of:

- Unlocking new questions and conversations.
- Altering the interpretation of previously discovered information.
- Allowing a deduction to be made.
- Revealing a new intention or undertaking.
- Identifying a potential companion.
- Revealing the significance of an existing person, object or place.
- Enabling a new practical action.
- Suggesting an experiment or investigation.
- Changing the protagonist's understanding of a danger or opportunity.

Clues acquired in widely separated places should sometimes become meaningful in conjunction with one another.

Knowledge should not remain isolated within the adventure that supplied it.

There should be a whole other order of the game available to protagonists who consistently follow the blue lines.

A learned character should gradually become capable of perceiving a much more articulated world.

They should formulate questions that other characters cannot formulate, recognize connections that others cannot
recognize, and discover companions, institutions and undertakings that might remain inaccessible throughout an ordinary
martial life.

This is one of the principal ways we can produce different genres of experience within the same game.

We should preserve the distinction between acquiring evidence and acquiring certainty. A clue might support several
interpretations. A deduction might be mistaken. A question might expose an entirely new uncertainty.

The intellectual pleasure should come from genuinely developing one's understanding, not simply collecting blue-colored
rewards.

## 6. Engine observability and the visibility of dice

I want to establish a broader principle:

**Anything that makes a meaningful difference in the engine should be observable somewhere in the system.**

This does not mean that every internal operation should interrupt the player or be continuously visible.

But the engine should not be full of consequential operations whose existence can only be discovered by inspecting
source code.

Dice are an obvious example.

The engine is continually rolling dice. This could become a surprisingly interesting aspect of the experience.

For some styles of play, the player might enjoy seeing consequential rolls appear in a small toast, including their
modifiers and outcomes.

For another style of play, the player might want to initiate the roll themselves, particularly when making a significant
skill check.

For most ordinary internal rolls, the player may not want to observe them at all.

| Level | Experience |
|---|---|
| Implicit | Only the fictional consequence is presented. |
| Acknowledged | A brief indication that a check has occurred. |
| Revealed | The player can see the dice, modifiers and result. |
| Participatory | The player explicitly initiates a consequential roll. |
| Diagnostic | The complete underlying resolution and provenance can be inspected. |

These should not become different rules systems.

The same authoritative check should be capable of being presented at different levels of visibility.

A participatory roll should not silently reroll the result or alter the probability because the player is interacting
with a visual die.

We should also distinguish what the protagonist is entitled to know from privileged information about the simulation.
Revealing a secret perception check might itself reveal something the protagonist has failed to perceive.

Dice are only one example of the wider principle.

Changes to relationships, time, knowledge, environmental conditions, abilities and ongoing effects should have
intelligible manifestations somewhere appropriate.

Some belong in narration. Some belong in instruments. Some belong in the Book. Some belong in a small notification.
Some belong only in privileged diagnostics.

The problem to solve is not maximum visibility. It is meaningful observability without overwhelming the player.

## 7. The surface of Westernesse as an artistic canvas

I want us to approach some of the presentation work as an art project rather than simply a series of interface
enhancements.

The glass, parchment or other surface through which we encounter Westernesse is itself a potentially expressive
material.

We have already experimented with screen shakes. But we could develop a much more interesting vocabulary of effects
operating at the boundary between the fictional world and the interface.

Consider: embers and sparks; firelight and subtle illumination; rain and droplets; condensation on glass; water slowly
running down the surface; fog, vapour and drifting smoke; dancing lights and motes; colour dragging or chromatic
displacement; heat distortion; momentary disturbances of the image.

These could be used with considerable restraint.

Imagine entering somewhere cold and seeing condensation at the edge of the screen.

Imagine a violent magical event briefly disturbing the colour or apparent stability of the world.

Imagine a quiet room in which the illumination gently changes as a flame moves.

Imagine an unfamiliar plane whose visual characteristics appear to alter the very surface through which we perceive it.

These should not necessarily be effects depicted inside the painted image.

They might operate at an intermediate layer between the world and the UI.

That distinction is artistically interesting.

The virtual world appears to exert a pressure upon the surface through which we experience it.

## 8. An experimental repertoire of backgrounds and effects

I would like to develop approximately ten different treatments of a relatively neutral animated background, and
approximately ten independent overlay or distortion effects.

These should initially be artistic experiments.

Don't assume we already know where every one of them belongs or what particular engine property must trigger it.

| Background treatment | Overlay or surface effect |
|---|---|
| Slowly rising embers | Sparse sparks |
| Diffuse firelight | Heat refraction |
| Deep moving fog | Condensation |
| Distant rain | Droplets and rivulets |
| Drifting dust | Local illumination |
| Dark water and caustics | Rippling distortion |
| A quiet celestial field | Dancing points of light |
| Subtle mineral or crystalline textures | Chromatic displacement |
| Moving shadows | Brief exposure or contrast changes |
| Almost imperceptible darkness and light | Image persistence or colour dragging |

The pairings are illustrative rather than prescribed. The value comes partly from being able to compose the treatments
in different ways.

Create a small, convenient means of rapidly previewing these combinations.

We should be able to vary colour, intensity, movement, density and pacing and see how the same effect behaves against
different kinds of imagery.

The title page is one obvious canvas, but it is not the only one.

We should consider how these techniques can contribute to exploration, combat, sleep, planar travel, magical effects,
weather, the discovery of wonders and moments of contemplation.

They may also help us develop a richer musical and visual language of transitions between states.

Please approach this with artistic curiosity rather than immediately building a large declarative effect framework.

Find several treatments that are genuinely beautiful. Learn from them. Generalize the useful elements.

## 9. Spectrum and monochrome interpretations

The relationship between these effects and the Spectrum renderer is especially interesting.

Can an ordinary environmental effect be interpreted as an alteration of the Spectrum's restricted visual vocabulary?

| Phenomenon | Possible Spectrum interpretation |
|---|---|
| Fire | Shifting attribute colours, sparse pixel embers, irregular illumination |
| Fog | Dithering, softened edges, interrupted contours |
| Rain | Sparse animated lines, changing contrast |
| Heat | Local pixel displacement or restrained colour instability |
| Magical disturbance | Colour dragging, transient palette shifts, geometric interference |
| Darkness | Progressive disappearance of nonessential outlines |
| Dancing lights | Small moving areas of illumination |

We might discover an extraordinarily expressive set of colourization and distortion algorithms through this work.

The Spectrum renderer should not simply receive a low-resolution copy of an effect designed for the baseline client.

It should interpret the phenomenon according to its own artistic language.

Likewise, can the monochrome client possess firelight, embers, droplets and illumination without abandoning its
monochromatic identity?

There is no reason that monochrome must mean static or visually inert.

Luminance, contrast, density, texture, movement and persistence provide an enormous expressive vocabulary.

I want to explore what each renderer can do particularly well, rather than merely establish a hierarchy of graphical
capability.

Across them, the underlying world remains the same. Their means of rendering its qualities differ.

## 10. Embers, fire and thematic continuity

The embers may have a deeper thematic significance than their present use on the title page.

The Dark Lord's army is the Ashen Horde. There is a Plane of Fire. The relics of the Mathematical Age may eventually
become matters of tremendous strategic significance.

Perhaps there are ancient instruments or weapons accessible through the Plane of Fire which rival political powers are
attempting to discover or control.

Perhaps particular forms of mathematical knowledge provide the means of reaching them.

Perhaps some of the greater historical struggles of Westernesse involve competition over capabilities inherited from
civilizations whose understanding vastly exceeded that of the present age.

This would give the Plane of Fire a significance extending beyond being an exotic region populated by fiery creatures.

It could participate in the politics, scholarship, military ambitions and metaphysical history of the world.

However, I do not want every story to become about fire, ash or embers.

A recurring thematic element becomes powerful through variation, association and occasional absence.

The title page can establish something of this identity without explaining it.

## 11. The mathematical wonders as singularities

We need to begin conceptualizing the extraordinary instruments and wonders associated with the Mathematical Age.

These should possess a different order of significance from ordinary magical objects.

The world may already contain many spells, supernatural beings, unusual creatures and accessible planes. The
mathematicians' accomplishments should nevertheless remain genuinely extraordinary even within that expanded
conception of reality.

I am imagining each of the great mathematical instruments as a singularity.

There is only one of a particular instrument in a world.

It has a history, a location, an identity and an extraordinary relationship to some aspect of existence.

It is not simply a rare item that can be generated repeatedly.

We should investigate several complementary forms of distribution:

- A core collection of singular instruments present within each world.
- A held-back collection from which an additional extraordinary instrument or variation might be selected for a
  particular world.
- Instruments whose discovery is made especially plausible by particular standings, traditions, professions or forms
  of knowledge.
- Instruments accessible only through exceptional undertakings or the acquisition of other capabilities.

These are possibilities to investigate, not a settled world-generation specification.

In general, I like the idea that the great instruments actually exist in the world independently of whether the
protagonist discovers them.

A commoner and a prince may have radically different means of learning about the same thing.

Perhaps certain instruments are particularly associated with commoners, others with adventurers, aristocrats or
princes.

But their existence should not simply be fabricated in response to the selected character.

## 12. The orrery and permanent senses

The observatory or orrery provides a particularly interesting first example.

We could reuse and expand the existing sky instrument.

Imagine a great mechanism of bronze gearworks, orbiting wheels, engraved circles and moving spheres beneath a view of
the heavens.

It should not simply be a decorative representation of astronomical information.

It is an instrument for developing a different relationship to the cosmos.

There should be a progression of astronomical understanding.

| Source of understanding | Possible permanent knowledge or sense |
|---|---|
| Ordinary perception | Daylight, darkness, visible weather and celestial phenomena |
| Literacy and calendrical knowledge | Season, date and other established calendar information |
| Study of astronomy | The current zodiacal sign, recognizable constellations and celestial relationships |
| Advanced natural philosophy | Predictions concerning eclipses, astronomical cycles and other derived phenomena |
| Study of an exceptional orrery | More immediate awareness of particular celestial configurations |
| Study of the singular mathematical observatory | An extraordinary form of perception unavailable through conventional astronomy |

These should remain coherent with the actual calendar, sky and simulation.

Studying astronomy should not merely unlock another encyclopedia page.

It should grant a lasting intellectual or perceptual capability.

The protagonist should subsequently possess information they previously needed an instrument or specialist to acquire.

A permanent sense might appear in the sky instrument, the Book, the narration or the foreground possibilities when
relevant.

It should also influence what the protagonist can do.

Knowing the approach of an eclipse might allow a ritual to be timed correctly, a phenomenon to be investigated, a
particular creature to be anticipated or a celestial undertaking to be planned.

The discovery thus changes the protagonist's relationship to the world beyond the place where it occurred.

But the greatest observatory should possess something much more mysterious.

Imagine an ancient intelligence, perhaps twenty thousand years old, still inhabiting a high, cold tower.

It has observed the rise and fall of empires.

It continues to scan the heavens.

What is it looking for? What does it remember? What is it worried about? Why has it continued this activity for so
long?

We should not answer these questions too quickly.

The wonder resides as much in the existence and purpose of the instrument as in the powers it might confer.

## 13. Five mathematical instruments, five relationships to reality

We could use our five-color model as a creative organizer for the great instruments.

Each might be concerned with a different aspect of existence, while all ultimately belonging to violet because they
transcend ordinary capabilities.

| Affinity | Possible instrument | Domain |
|---|---|---|
| Red | An instrument of force, motion or material stresses | Physical processes |
| Gold | An instrument of historical or relational correspondence | Undertakings, relationships and the organization of events |
| Green | An instrument of matter, generation or transformation | Materials, resources and living forms |
| Blue | The great orrery or observatory | Knowledge, celestial relationships and prediction |
| Violet | An instrument of possibility or planar correspondence | The structure of realities and the extraordinary |

These are directions to develop imaginatively, not names or mechanics to implement immediately.

The instruments should not simply correspond to five large numerical bonuses.

Each should grant a permanent way of perceiving, understanding or intervening in the world.

Each should make some aspect of the existing world newly intelligible.

Each should have a particular history, and perhaps an independent purpose that does not coincide with the
protagonist's intentions.

They might be remnants of the intellectual enterprise through which the mathematicians discovered communication between
realities, stabilized correspondences and eventually escaped their catastrophe.

Some might still be operating. Some might be awaiting a particular event. Some might be intelligences in their own
right. Some might have become incomprehensible even to the civilization that built them.

These are among the things that should make the world feel genuinely ancient, intellectually rich and strange.

## 14. The immediate work and the broader investigation

Please separate the next work into the following categories.

**Immediate regression repair.** Correct the zodiac alignment, clipping, sequencing and focus behaviour. Repair the
class-selection layout and material discontinuity. Reduce the scale of the title-page buttons. Investigate the
still-unsatisfactory rhythm of menu action interactions.

**General interaction integrity.** Establish the distinct responsibilities of narration, menu actions, instruments and
encyclopedia notes. Preserve a single authoritative action system. Develop a coherent lifecycle of attention, soft
commitment, focus and commitment. Investigate a general return or reconsideration convention.

**Artistic experiments.** Develop a small repertoire of background treatments, atmospheric animations and surface
effects. Explore their composition and their distinct interpretations in the baseline, Spectrum and monochrome clients.
Do not turn this into a large infrastructure project before we have discovered effects we actually enjoy.

**Observability and intellectual agency.** Investigate the presentation of dice and consequential engine operations.
Make knowledge and clues produce genuinely new questions, deductions and actions. Deepen the significance of gathering
one's thoughts.

**Longer-term corpus development.** Begin designing the singular mathematical instruments, their permanent senses, their
histories and their relationships to the wider metaphysics and political circumstances of Westernesse.

Do not allow the broader ambitions to delay the immediate repairs. But please understand the repairs in relation to
those ambitions.

We are not merely trying to make a collection of interfaces behave correctly. We are trying to establish a coherent
aesthetic and intellectual means of encountering a fictional world.
