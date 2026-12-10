# The shared rules validated at each install: where the time goes (OR-5411)

13 December, the maturity track (sharedcheck-1209). This round measured and designed; it changed nothing in code.
The answer differs from what OR-5411 assumed. **Within a process, the shared rules are no longer validated again at
each install.** The time OR-5411 counts is spent on something else: the restored country's own declarations,
validated whole by the first install in each new process.

## What validation checks (ModuleCompiler.validate)

The whole joined module is validated: the country's modules, who comes, and the shared rules beside them. There are
three kinds of check.

1. **Checks over the whole.** Spatial (every place's parent, every way's ends), unique ids by kind, each entity's kind
   and creature binding, the signatures and queries, the goal, the Initially changes.
   - They depend on every module's names together, and are not kept.
   - Cost: about 18 ms of a kept start's validation (spatial 1, unique 3, entities 4, signatures 9–10, initial 4–5).
2. **Checks of each declaration** (an action, a rule, an observation: `once`).
   - Each depends only on the lookups it makes. The check notes them as it goes: an entity's type (`t id type`), a kind
     (`k kind`), and a function by name with its types from the list it came from (`s list name types`).
   - test/shared-validity is the non-monotone case. Lay to rest's `site` parameter is refused beside a module that
     names an entity `site`. That is a change in the answer to one note (`t site …`), not a dependence on the module as
     a whole.
   - So a declaration's verdict is a function of its notes' answers, which makes an incremental check sound when it is
     keyed by those answers rather than by edition.
3. **The predicates of goals** (pressures, outcomes, people's goals): checked in the same pass, and small.

## What already exists

CheckedActions (OR-5410, OR-5411's first slice) is the incremental scheme for kind 2:
- A declaration checked once keeps its notes.
- Met again, it is passed where every note answers as it did, and checked whole where one does not.
- A copy (lowered, renamed into an installation) is passed through its original's notes, renamed.
- A whole pass's notes are asked once as a pack.
- `CheckedActions.oracle` turns all of this off, and test/small/check-packs holds the incremental verdict to the full
  one, mutation-checked, the case of a changed answer included.

The scheme is sound for the reason above, and test/shared-validity's case is exactly a changed note. So there is no
per-edition scheme to build: the notes already key each verdict to what it depends on.

## The numbers

A start into a kept country on a quiet machine (load 0.45; three runs; probe removed). The company's installs, each
validated:

| Install | Validation (ms) | Declarations checked whole | Declarations in it |
|---|---:|---:|---:|
| region (the country's part, again for who comes) | 59–63 | **1750** | 1750 |
| adit | 4 | 37 | 209 |
| origin | 2 | 7 | 179 |
| career | 2 | 2 | 174 |
| first_aims | 2 | 6 | 178 |
| arrival | 2 | 2 | 174 |
| tinker_resident | 3 | 18 | 190 |
| **in all** | **73–84** | 1822 of 4455 (2633 passed) | |

- The installs after the first pass almost all of theirs. The shared rules are about 174 declarations, passed at every
  install after the first.
- **The first install checks everything whole, 1750 of 1750.** Nothing was checked yet in this process: the country was
  checked whole in the earlier process that made and kept it (JoinedCheck), and its verdicts were not kept with it.
- Of its 1750, about 174 are the shared rules (some 6 ms); the rest, about 1576, are the country's own.
- Validation is 73–84 ms of the install load (262–297 ms) on this machine. Of it, 59–63 ms is that first install, and
  about 18 ms is kind 1 across all of them.

## The cut this designs (not built)

**Keep the declarations' notes with the country, and with the compiled modules, across processes.**

- `CountryCache.keep` writes, beside the saved campaign:
  - for each action, rule and observation of the country's module, by its position, the notes its check made (as
    indices into one table of notes);
  - the rule it was checked under (joined, the capabilities' identity by name).
- `CountryCache.read` gives them back to CheckedActions for the restored declarations (`CheckedActions.restore`).
- The first install then asks each note once, through the pack, and checks whole only where an answer changed (who
  comes naming something). The oracle (`CheckedActions.oracle`) and check-packs hold it as they hold the in-process
  scheme.
- The shared rules' notes go the same way, beside their parse in the store: about 6 ms.

**The payoff:**
- At most the first install's 59–63 ms, less the notes asked (a pack of some 20–40 thousand notes, one answer each from
  a cache: some 5–10 ms by the in-process pack's rate). About **50 ms of a kept-country start** (1455 ms on CI, 1911
  ms locally), and about a sixth of "modules loaded and compiled" (277 ms on CI).
- The page's worker gains the same: each page load is a new process.
- A cold start gains nothing: the country is drawn and checked for the first time.

**The cost:**
- About 1576 note lists written with each kept country: some hundreds of KB beside its 13 MB.
- A second identity that has to stay in step with the save. A declaration's position in the restored module must be
  the position it had when kept, and SemanticRecords' round trip keeps the order; a spec would hold that.

## The call

This is worth building, but as its own small round, behind the oracle, not tonight.
- The dependence is narrow: a declaration's verdict depends only on its notes, and the in-process scheme already proves
  that.
- The waste is not the shared rules at each install. It is the country's own declarations, once per process.
- The prize is about 50 ms of a 1.5–1.9 s kept start, about 3%. The kept start's larger stages come first: who comes
  installed (668 ms on CI, of which projecting everyone is 146), its drawing taken up (257), the first frame (244).

So OR-5411 is reframed: the shared rules are validated once per process already. What remains is a restored country
re-validated whole at its first install, filed as a requirement of its own (OR-8386) with this cut as its How.
