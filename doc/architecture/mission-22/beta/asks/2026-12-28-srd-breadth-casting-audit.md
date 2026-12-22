# The SRD breadth branch, and the spec that weighs most of check:fast (the owner, 28 December, night)

Verbatim:

> Maybe you could integrate `agent/srd-breadth-20261220` if you have bandwidth. Also the haystack builder noticed that a single test was like 90% of the weight of `check:fast`, we should exclude/quarantine it if you think that's the right move -- casting-audit.

**The builder's calls:**
- **Neither advances a node of the critical path;** both are the owner's asks, taken as small as they are.
- **casting-audit moved, not quarantined.** It is deterministic, not flaky, so quarantine (test/quarantine.json: flaky
  specs, with a replacement) is the wrong tool. It parses every scene in data/: 0.65 s where the parse cache is warm
  (node_modules/.cache/kyrie-parse, 1.1 GB in a builder's worktree), about 15 s where it is cold (the owner's
  checkout held 7 MB; a fresh clone none), measured twice each. Its kept time (92 ms) was a warm reading, which let it
  into check:fast's ultrafast step (specs kept under 0.25 s), and cold it broke the push lane's ten-second rule. It
  moves to test/casting-audit.test.ts with its cold time kept (15.5 s), so it runs in CI's suite and the nightly and
  no longer on every save or push. Its ratchet (bare consequential acts ≤ 8) is held as before.
- **The SRD breadth branch** (16 commits, rebased onto main at 12e5bf90f by its own builder, with a full-lane CI run of
  its own under way): landed through the gate once that run is green, since it changes rules, data and fights; it
  lands before or after OR-10361's keyed draw, whichever is green first, and the other is run again on top of it.
