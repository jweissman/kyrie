# An external review of the character page (shared by the owner, 11 December)

The owner: "Grain of salt since external review but maybe some interesting ideas here for us". The review follows
verbatim, then the lead's reading of it against the standing rulings, for OR-8189.

---

This is a fascinating UI challenge. You are dealing with a tabletop RPG character sheet (looks heavily inspired by D&D 5e or Old-School Essentials) rendered in a digital format. 

Right now, this UI functions as a **database**, but it fails to act as a **dashboard**. It is highly readable in terms of text size, but it lacks hierarchy, visual grouping, and the "fantasy" aesthetic that makes RPGs compelling.

Here is a breakdown of what is wrong, followed by actionable ways to improve clarity, compactness, expressiveness, and aesthetic appeal.

---

### What's Wrong: The Core Issues

**1. Flat Visual Hierarchy**
Your eye doesn't know where to go. The name "Averil" is large, but it’s the same color and weight as the headers below it. The health bar, the most critical piece of combat information, is a tiny sliver on the right. Everything is fighting for attention, resulting in nothing standing out.

**2. Wasted Space vs. Cramped Space**
*   **Wasted:** There is a massive vertical gap between the character header and the stats. The "Saves" section is a massive block of tiny text. The inventory items are floating in a sea of black.
*   **Cramped:** The "Can Do" list is an endless, undifferentiated column. The "Saving Throws" descriptions (poison, disease, etc.) are very tight and hard to scan. 

**3. Missing Mechanic Context (Clarity)**
Under stats, it says "robust, spry, brilliant." This is great for flavor, but a player needs the **numeric modifiers** (e.g., +2, +4) at a glance. The player shouldn't have to read "spry" to remember that means a +3. 
Also, in the top left, "Blow," "Electric Arc," and "Spark" are listed. Are these weapon attacks? Cantrips? Actions? They need labels.

**4. Lack of Aesthetic "Soul"**
It looks like a standard web app admin panel. The dark mode is just flat charcoal (#1a1a1a). The fonts are standard web fonts. The icons are pasted in without a unifying frame. It doesn't *feel* like a magical world.

---

### How to Improve: Actionable Solutions

To make this clearer, more compact, and aesthetically compelling, you need to move from a **List view to a Card/Dashboard view.**

#### 1. Establish a Strict Visual Hierarchy
*   **Top Bar:** Keep it, but make the character name and class pop more. Use a distinct, stylized serif font for "Averil."
*   **The Vitals (HP, AC, Level):** Move these to the top right, right next to the portrait. Make the HP bar thicker. Use a segmented design (like ticks on a thermometer) to show 1 of 5. Add a shield icon for Armour (7).
*   **Stats (STR, DEX, etc.):** Make these a prominent horizontal row. The modifier (+3) should be huge, the stat name (DEXTERITY) small, and the flavor word (spry) italicized underneath.

#### 2. Compact and Group Information (The Grid)
Use subtle background panels or thin borders to group related items.
*   **Combat Box:** Group Armour, HP, Saves, and weapon attacks together.
*   **Spellcasting Box:** Group Spell Slots, Prepared Spells, and Cantrips. 
*   **Inventory Box:** Create a grid for items.

#### 3. Redesign Specific Elements for Clarity
*   **The "Can Do" List:** Break this up. Separate **Cantrips** (at-will), **Prepared Spells** (1st level), and **Not Yet** (Locked spells). Use color coding (e.g., Red for fire, Blue for lightning, Purple for arcane) on the spell names.
*   **Prepared Today / Prepare Instead:** Right now, these are standard HTML buttons. Make them look like spell slots. Use a toggle switch or an empty/filled circle icon to denote if a spell is prepared.
*   **Saves:** Don't write out "poison, disease, death, stunning, breath...". Just use the D&D standard: "CON Save +2 (vs. Poison/Death)". If they need the full rules, they can hover over it (tooltip).
*   **Inventory:** Don't float items in the dark. Put them in a 3x3 or 4x2 grid. Show equipment slots (Head, Body, Main Hand, Off Hand, Ring). The "Sun" item has a huge empty box above it—that should be an equipment slot for an amulet or trinket.

#### 4. Imbue with Aesthetic Interest (The "Vibe")
*   **Color Palette:** Move away from pure black/dark gray. Use a deep, rich **midnight blue, dark plum, or charcoal brown** for the background. Use **gold, copper, or parchment-white** for text and accents. Use glowing colors for magic (e.g., a soft glowing cyan for the spell slots).
*   **Typography:** Use a highly legible, slightly condensed Sans-Serif for body text (like *Inter* or *Roboto*), and a thematic Serif for headers and numbers (like *Cinzel* or *Merriweather*).
*   **Texture:** Add a very subtle, low-opacity texture to the background—like aged parchment, dark leather, or stone. It immediately makes the UI feel tactile.
*   **Iconography:** The item icons are 3D renders, which clash with the flat UI. Either frame them in ornate borders (like a physical inventory grid) or redraw them as flat, stylized vector icons.

---

### A Conceptual Redesign (How it should flow)

Imagine the screen divided into three distinct vertical columns:

**Column 1: The Character & The Body**
*   Large Portrait.
*   Name & Class (Big, stylized).
*   Core Stats (STR, DEX, CON, INT, WIS, CHA) in a vertical stack with large numbers.
*   Saves (Grouped closely with Stats).
*   HP and Armour.

**Column 2: The Action (Center Screen)**
*   This is where combat happens. 
*   **Attacks/Actions:** "Blow (1d6+1)", "Electric Arc (2d8)".
*   **Spellcasting:** A prominent display of Spell Slots (e.g., 5 glowing dots). 
*   **Spell List:** A compact list of prepared spells with clear tags (Level 1, Cantrip). Use a distinct "Prepared" toggle.

**Column 3: The Inventory & Details**
*   **Equipment:** Slots for Head, Body, Weapon, Trinket. (The Sun goes here).
*   **Pack:** A grid showing the Rope, Spellbook, Candle.
*   **Notes/Log:** A quick link to their backstory or recent journal entries.

**Summary of fixes:**
1.  **Increase font contrast:** Large numbers, small labels.
2.  **Color:** Add a thematic palette (Navy/Gold or Charcoal/Copper).
3.  **Spacing:** Tighten the grid, but use "cards" to separate sections.
4.  **Icons:** Unify the style of the items.
5.  **UX:** Put the most used information (Health, Modifiers, Main Attack) in the largest, most central areas. Put flavor text and long descriptions in tooltips or secondary areas.

---

## The lead's reading (for OR-8189's design document)

**Taken, as the design's spine:**
- **A dashboard, not a database:** the most used things largest and central (health, the qualities' numbers, the
  main blow), flavour and long rules secondary.
- **The three columns,** which are OR-8189's sections:
  - the character and the body (likeness, name and calling, qualities, saves, health, armour);
  - what they do (blows and spells with their dice, the slots that hold them);
  - what they carry (worn slots, then the pack).
- **The numbers shown:** each quality's modifier large, its name small, the word under it. This reverses OR-7410's
  one-of-the-two ruling for the sheet only, and the design document says so.
- **Labels on what an act is** (blow, cantrip, spell, ability).
- **Spells split** at will / prepared / not yet; preparation drawn as slots filled or empty, not buttons.
- **Saves said the SRD's way** (CON save +2, vs poison and death), the long list behind a focus.
- **Equipment as a body plan of worn slots** (head, body, hands, charm, ring), the pack a grid, each item framed alike.
- **The health bar thicker,** next to the likeness.

**Not taken, by standing rulings:**
- **Colour on spell names:** words are never in a hue (test/small/colour-grammar). A spell's school may carry the one
  small left indicator, not its words.
- **Glowing slots, glow, a "soft glowing cyan":** no glow, no lights behind (the owner, 29 November); nothing flashes.
- **Parchment or leather texture, a navy or plum ground:** Westernesse is dark glass throughout (6 December);
  parchment is the trap. Gold stays the Atlas's and the title's modest tint.
- **Hover tooltips** as the only way to a rule: a phone has no hover; the long rule opens as the page's own focus.
- **Cinzel / Inter:** the type stays the design system's; the hierarchy comes from size and weight, not a new face.
