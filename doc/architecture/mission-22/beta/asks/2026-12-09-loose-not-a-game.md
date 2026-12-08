# Still loose, not quite a game yet: the owner, 9 December (late morning)

**The owner, 9 December (late morning)**, verbatim:

````text
I think we should probably forbid Kyr fences unless they're absolutely required. But in any case I'm still seeing weird gaps in the experience. There's often a stray "Something Else..." menu action item that opens up tens (!) of additional actions. These ought to be sanely ordered and hierarchized -- ways, people, yourself (which can include waiting/light actions). In general we should _never_ show more than four items, even including "Back" or "something else..." kind of actions (these should always count against the four). We talked at one point about having a 'global' back button (ie take me to where I was previously if still accessible); that might let us get rid of a common button that's taking up action real estate. And 'something else' could be a standard idea too -- ie if there's too many actions we page them, but don't waste a slot on a 'more...' or 'something else...' -- have a standard paging action. Just trying to think of ways to improve things. The sky still feels very shaky. We don't seem to select perks. Very little is diegetically defined about your character (the idea was we can skip a lot of character setup if there are situations where companions ask you questions about your past). Overall it still feels very loose and not quite a game yet
````

**Decided (the lead as creative director, 9 December):**

- **Kyr fences** in a script are a lint error. The only exception is an allowlist entry (file, lines, and the dialect gap
  it stands in for), whose count is a ratchet that only falls (proposal-2026-12-09-script-dialect.md, principle 5, amended).
- **Four, always** (OR-8098): a page shows at most four selectable rows, counting everything. There is no "Back",
  "Something else…" or "More…" row. The engine orders every act of the place in one list: what it promotes first, then
  ways, people, things, and yourself (waiting, light, rest, the character), each under its heading. The page shows it
  four at a time.
- **Paging is the frame's control, not a row.** It is a quiet pair of marks at the foot of the menu column (and a key),
  drawn only when there is more than one page. It is the same on every page of the game, a fight's unfolding menus
  included.
- **Back is the frame's control, not a row.** It returns to where the player was before, when that page can still be
  reached (a talk left, a store, a lens, a page of the menu). It is drawn beside the pager, and greyed when there is
  nowhere to return to. Every "Back" and "Leave" row the engine draws today is removed.
- **The sky** (OR-8099): the owner still finds it shaky after OR-7978. The cause is looked for in motion, not in a
  still: a recording of the drift at 1280 and 390, frame to frame.
- **Perks** (OR-8123): the headless spec offers a perk at every level, but the owner's play selected none. Either the
  page never asks it, or a life in the reference country never levels in an hour. The page's own walk to a level gained
  is the acceptance.
- **The character told in play** (OR-8124, a requirement): what creation asks about the past (origin, reason, standing,
  a bond) is asked instead by people in play, at moments that make it matter: Wenna in the pit asks why you are there,
  and the answer is the reason. Creation keeps only what a first fight needs (calling, ancestry, name). The oubliette is
  the first case.
- **"Not quite a game yet"** is the measure these rows answer to; it is not filed as a row of its own.

**Rows:** OR-8098, OR-8099, OR-8123, OR-8124, OR-8097 (amended).
