# The register audit of 1 December

The owner: "peruse our register itself, to see nothing is duplicated, that everything is 'one' problem or report, in
general just to make sure things look good/clean." Done on register-1201 against AGENTS.md's planning rules and
doc/architecture/registers.md. Every row of the two registers and the record was read mechanically (2,471 rows: the
buglist, the feature files' id-tagged scenarios, open-register.md and register-archive.md). The 917 live rows (898 open,
19 deferred) were compared for duplicates by weighted word overlap, within a capability and across the buglist and
the feature files, and the closest pairs were read whole. Bundles, kinds and statuses were found by reading the live
buglist row by row.

## Counts

| Fix | Rows |
|---|---|
| Malformed, mended | 212: 209 buglist rows with a ninth cell (3 of them with text in it), 1 capability off the map, 2 closed defects filed as feature scenarios |
| Duplicates marked | 6 |
| Split into one problem each | 18 rows, into 34 new rows (OR-6180 to OR-6213); 5 of the 18 closed on the proofs their statuses cite |
| Kinds corrected | 9 defects that are requirements, moved to their feature files; 3 split parts filed as requirements |
| Statuses corrected | 3, and the 5 closures above |
| Planning | 30 closed rows taken off the slice's outside list; 4 split P1s declared outside it |

Nothing is closed without a proof. Every closure here cites a spec that exists and is in no quarantine, or a row
that holds what is left.

## Malformed

- **The buglist's ninth cell (209 rows).** These rows had an empty cell between sources and status. RegisterTickets
  counts from a row's end, so 206 of them were read correctly anyway. The cell is gone, and every row now has the
  header's eight columns.
- **OR-5412.** Its closure (1 Dec, spine-1201) had been written into the stray cell, and the old "open (2026-12-01)"
  was left in the status column, so the row read as open. The status is now the closure, followed by "before: open".
- **OR-2070, OR-4881.** spine-1201's notes were in the stray cell and are now joined to the end of each status. Both
  stay open.
- **OR-2844.** Its capability `page-ui` is not on the map; it is now `spectrum`, as its twin OR-2542 is.
- **OR-4852, OR-4854.** These closed defects were filed as tagged met scenarios in title.feature and rows.feature.
  They are now closed rows in the buglist with the same proof. The scenarios stay as plain met pins.
- Not changed: the record's historical tables, about 600 closed rows in two old layouts with a stray cell. Every
  one of them reads its state correctly.

## Duplicates

| Row | Duplicate of | Why |
|---|---|---|
| OR-952 | OR-542 | The same throw: Kyr's entry is first loaded with the inner import cycle half-made. OR-542 holds the remedy |
| OR-2391 | OR-2910 | The same red case in test/opening-browser, after presenting became the making's first step. OR-2910 says what is wanted |
| OR-44 | OR-1138 | Its title parts were taken (OR-01, OR-4852). What it still held, setting out measured in the page, is what OR-1138 measures |
| OR-469 | OR-457 | The First Aims' further horizons in gamma. OR-457 holds them, deferred to M22-gamma (moved to the record) |
| OR-4731 | T24-06 | The third of three foes under a phone's fold in a fight. T24-06 is the defect with its acceptance; OR-4731's reading becomes its evidence (moved to the record) |
| AX-10 | OR-4881 | An uninterrupted leg under 5 ms. Its levers were worked as OR-1436, OR-1700, OR-5412 and OR-2070; the leg against 5 ms is OR-4881, in the active queue (moved to the record) |

A wanted scenario cannot read as a duplicate inside a feature file: its state is open, deferred or met. So the three
feature-file duplicates are closed in the record, in a new section 63. test/small/registers-migration was taught that
a wanted row closed there may leave its file.

Read and kept apart:

- OR-560 and OR-741: the knowledge door's census and its API boundary. OR-741 says so itself.
- OR-2531 and OR-2589: the arcana's first proof and the deck. They were split on purpose.
- OR-1960 and OR-2715: the start's measures before and after the snapshot.
- OR-2843 and OR-2840: the grave sentence on the page, and in the terminal.

## Split (no "partly")

| Row | Now | New rows |
|---|---|---|
| TR-21 (P1) | The page walks the journey after it is made and learns the land at the end | OR-6180 (each hex lit, no spec), OR-6181 (a road leg's hexes at once, it.failing), OR-6182 (a road place's whole length known, it.failing), OR-6183 (a journey from the scene not walked on the map); the four declared outside the slice with TR-21's reason |
| CB-19 | Closed: traps called by what is seen (test/trap-answer, test/what-it-takes); the crown is CL-44's (test/iscoed-cold-four); the pole is SI-04's | OR-6184 (experience fast), OR-6185 (the bier only in words) |
| NP-05 | Closed: the cart (test/terminal-road-in), the wagoner (OR-75), "lies dead"; a creature named at once is CL-37's | OR-6186 (the lantern's three lines) |
| FH-14 | Closed: waiting says it mends nothing (test/small/wait-mends) | OR-6187 (lit lights and oil), OR-6188 (herbs), OR-6189 (rest and food) |
| UI-04 | Closed: the inn's bed (test/sitting-out-the-night), Escape leaves a talk (test/way-out-browser) | OR-6190 (one-way back garden), OR-6191 (the circus off the map) |
| R10-10 | Closed: the dead man's map in the pack (test/map-origin-find) | OR-6192 (light shown only in Wait) |
| R9-11 | Number keys under Look | OR-6193 (spell names), OR-6194 (the prepared spell) |
| UI-03 | Clicks landing on hidden text | OR-6195 (Go… by text), OR-6196 (preview against walk) |
| UI-11 | The screen-reader pass | OR-6197 (keys only, images off) |
| NM-11 | Ways in a site named as edges | OR-6198 (PD-03's crown-aim page) |
| UI-15 | A named and a plain thing as two rows | OR-6199 (lantern and oil apart) |
| AP-08 | Look… lists refused acts | OR-6200 (Look closely says nothing) |
| CP-15 | A den's mouth with no inside | OR-6201 (letters read in the dark), OR-6202 (named things not takeable), OR-6203 (no gate guards) |
| US-04 | Peaceful errands not kept in the Notes | OR-6204 (promises with terms, decline, defer: a requirement, gold-thread.feature) |
| WM-07 | A module's rain against the world's FAIR | OR-6205 (night nine to six in every season), OR-6206 (yesterday's weather at 04:00), OR-6207 (the weather as a module's rule word: a requirement, choices.feature) |
| CB-24 | A hazard for a company kills a party of one | OR-6208 (two Persons, two fights); the Level half is AB-03's |
| OR-1217 | A kind's article and proper-name flag | OR-6209 (`kyrie names` surnames: a requirement, forms.feature), OR-6210 (generic companion lines) |
| NM-08 | The map's zoom | OR-6211 (marker under its card), OR-6212 (the route card's empty image), OR-6213 (Go there → Market as a square) |

Each kept parent's status names its parts and the one problem it holds now. Each new row carries its parent's
priority, capability, sources and words, and is marked "unverified since" where its parent was.

Still bundled, left for a later pass because the ids ran short:

- AU-06: six Kyr rule and ending forms;
- UI-02: five phone faults, one browser pass;
- OR-31, OR-05, CP-04: one class each, with instances listed.

## Kinds

These were moved from the buglist to their capability's feature file as wanted `@requirement` scenarios. Each is in
register-kinds.json with `was: defect` and why. Their priorities are unchanged.

- **OR-1977** (companions): the character page made again. Its own status calls it a requirement.
- **OR-1094, OR-1095, OR-1096** (paintings): a report, a measure with a preference, and a commission list.
- **OR-1121** (rows): the character sheet as a ledger in the handbook's typography.
- **MT-21, AU-47, AU-52** (forms):
  - offices declared as facts;
  - a kind's owner for display;
  - lint to say where authored lines are cut.
- **PA-13** (rows): the identity work's name page, not yet built.

Kept as a defect after a look: AU-50, a column of "An hour passes." that breaks the page economy.

test/small/registers-migration's check of where each row went now allows a defect that the buglist took and that
register-kinds.json has since reclassified.

## Statuses

- **OR-1362** (P1): closed on test/screen-oracle and test/small/parts-asked-names (the screen's parts kept by what
  they read). Its measured remainder was already filed: OR-1602, OR-2200, OR-2201, OR-2202.
- **OR-2626**: its status said closed but it had no proof lines, so it read as open. It is met by the spec its status
  names (a-portrait-of-ones-own-people).
- **OR-123**: met by its spec, but its Status line still said open. The line now says met.
- Checked and left:
  - no closed row cites a missing spec;
  - three closed rows cite a now-quarantined spec beside their main proofs (OR-91's act-budget, T24-18's and
    OR-881's aim-successor-asking);
  - GR-24 and OR-182 wait on lanes that are red on the nightly of 1 December (OR-2018).

## The slice and the active queue

Every live P0/P1 defect is declared in the slice or outside it. The four split P1s are declared outside with TR-21's
reason. The 30 outside entries whose rows have since closed were removed. The active queue's seven rows (six blockers,
one platform) exist and are open, and every blocker is in the slice.
