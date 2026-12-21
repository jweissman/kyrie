# The owner's asks

One file per ask, named by its date and subject, holding the owner's words (condensed only where long), the lead's
reading, and the register rows it became. An ask is closed when every row it names is closed. The register is the
plan; these files are the audit of where each row came from. The sprint's intake
([sprint-2026-12-03.md](../sprint-2026-12-03.md)) lists the open ones for the week.

At each revision's opening, run `scripts/machine/heavy.sh bun test test/small/register-tickets.test.ts`.
The check follows every explicit OR id in a dated ask to its own row, including tagged met scenarios and
duplicates in the record. A mention in prose alone cannot satisfy it. It cannot discover an unnumbered direction
or tell whether the proof still matches the request. Read those against the latest rulings.

The r5 audit recovered two open requirements from hex-1210 at 8d117b2d5 (OR-7899 and OR-7900). Ten ids
already had proving scenarios. The record links the unused design number OR-7348 to the open OR-7743.
The later opening sequence (OR-8733) and the books exception (OR-8507) govern their earlier requests.
