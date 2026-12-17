# Haystack provider adoption experiment

Date: 11 December 2026  
Needlestack first trial: `v0.3.1`, commit `5df7901`
Current candidate: `v0.3.10`, commit `cf42885`
Kyrie experiment: `experiment/haystack-v037`

## Current decision: approve the passive shadow (17 December 2026)

Needlestack v0.3.10 clears Kyrie's bar for a **non-required, informational CI shadow**. The shadow may observe and
report; it may not decide a required check, execute support tasks, or participate in landing.

The final acceptance pass used the published Linux binary. It identified as `hs 0.3.10 (cf42885)`, its SHA-256
matched the release, provider validation held, and intrinsic verification passed. The focused identity-loss check
confirmed all three reviewed mutations. Full parity then ran all twelve required cases with zero disagreements and
reported `agreement: true` and `established: true`.

The three identity-loss cases are intentionally stricter than Kyrie's prior oracle:

- a removed buglist row is caught by the register identity census;
- a removed authored scenario id is caught while its behavioral proof may still pass;
- a removed feature-map capability is caught while the remaining map may still be represented.

Each transfer is declared with its source locator and reason in `.haystack`; none is inferred silently. The
capability mutation removes the complete JSON object, leaving valid structured input. All mutations run only in a
throwaway worktree.

One local shadow observation also held: hs passed, the native oracle passed, the provider held, and the snapshot was
accepted. Read-side queries and provider integrity therefore report `trial-ready`. The required quasi-static gate
correctly remains blocked until five compatible revisions have been observed. Active landing remains blocked and no
support task is declared.

### Evidence

- provider: 3,467 items, 200 authored pins, 322 capabilities;
- mutation check: 3/3 effective and counted, `confirmed: true`;
- parity: 12/12 run, zero disagreements, `established: true`;
- warm local readings from the preceding v0.3.7 pass: show 0.38 s, next 0.31 s, verify 0.65 s;
- offboarding names exactly the workflow, `.haystack`, the provider census and adapter; Kyrie's Markdown and tests
  remain;
- the workflow has `contents: read`, a ten-minute timeout, exact source pin `cf428859…`, job-level
  `continue-on-error`, and no write permission;
- parity runs only on pushes to `main`; pull requests perform the cheaper provider/shadow observation;
- Haystack state is cached outside the working tree and bound by tool/config/provider/oracle identities.

### Boundary after merge

The five-revision window is evidence collection, not an automatic promotion. Reaching five does not alter branch
protection or edit Kyrie's native gate. Any later required-check proposal is a separate reviewed change. Likewise,
this trial grants no landing, queue, git-write, remote-write, MCP mutation, or support-task authority.

This supersedes the v0.3.1 and v0.3.3 decisions below; those sections remain as the audit trail for why the shadow
was delayed.

## BLUF

Needlestack v0.3.1 is ready for a **passive provider-backed trial** in Kyrie. It is not yet ready to replace
Kyrie's native gate or become a required CI check.

The provider contract, deterministic replay, clean-worktree execution, intrinsic verification, cold/warm state,
failure handling, and unchanged-source comparison all held. `hs adopt parity` found no disagreement with
`bun scripts/haystack.ts verify --json`. The rebased experiment projects 3,467 register items and all 322 feature-map
capabilities without creating a second source of truth.

Two pieces of evidence are still missing before promotion:

1. Gate readiness has observed one revision; Needlestack requires five.
2. The missing-item, missing-pin, and missing-capability mutations did not run. A green parity summary therefore
   means “no observed disagreement,” not “all identity-loss cases were proved.”

There is also a Kyrie data-model gap: only 200 of 1,359 met scenarios have an authored stable scenario id. The
provider deliberately exports only those 200 as pins. Inventing identities from prose, test names, paths, or line
numbers would make the census appear stronger while making it unstable.

The recommended path is to merge this only as an informational shadow, observe five real revisions, make the three
identity mutations executable, and then reconsider promotion. Keep Kyrie's native gate during that window.

## BLUF after the v0.3.3 retry (14 December 2026)

`v0.3.3` is a meaningful improvement and is suitable for the passive provider shadow in this PR. It is not yet a
replacement for Kyrie's native gate or landing procedure. The provider contract remains compatible, `hs verify`
holds, and parity still reports zero disagreements. The same three required source-removal cases remain unexecuted,
however, so parity is not established and `hs` still refuses promotion. That refusal is the correct result.

The release also answers much of the lead builder's interactive feedback: reads now detect changed inputs; warm
verification and planning queries have been substantially shortened upstream; `hs next` reads Kyrie's supported
slice and active-queue declarations; and the landing documentation now maps Kyrie's existing scripts rather than
assuming a blank-slate repository. These changes make `hs` more useful beside Kyrie's tools, but do not transfer
authority to it.

### Retry evidence

- The release binary identified itself as `hs 0.3.3 (95e6f6f)` and matched its published SHA-256 digest.
- `hs provider check --name native --no-worktree --json` held all executed rules: 3,467 items, 200 pins and 322
  capabilities. Its two provider runs took 2.8 s and 1.6 s in this checkout.
- `hs verify --json` passed in 4.1 s. The large cold result is still dominated by Kyrie's 1.9 MB provider snapshot;
  it is not evidence for the much faster warm-read measurements reported upstream.
- `hs adopt parity --json` found zero disagreements. Cold, warm, provider-failure, malformed-output,
  truncated-output, changed-input, linked-worktree and recovery cases behaved correctly.
- Parity exited nonzero with `established: false`: missing item, missing pin and missing capability were all `not run`.
  The attempted automatic pin mutation again removed a proof line rather than the authoritative feature declaration,
  so the provider correctly continued to emit the pin.
- The first local `verify` and parity attempts were blocked by this agent sandbox's read-only linked-worktree Git
  metadata. Repeating them with permission to write only that experiment metadata passed/reached the substantive
  result above. This is execution-environment friction, not a Needlestack failure.

### What v0.3.3 closes

| Earlier friction | v0.3.3 result | Kyrie call |
| --- | --- | --- |
| Register reads could silently use a stale accepted snapshot | Reads check declared inputs and refresh after edits | Addressed; useful in the inner loop |
| `hs next` ignored the supported slice and active queue | It now reads `planning.json` and respects those declarations | Addressed enough to trial, with native views still authoritative |
| Landing was described abstractly | Upstream replayed a Kyrie-shaped landing day and mapped all 18 landing/machine scripts | Addressed as evaluation material |
| Gate worktrees could lack dependencies or accidentally read the source checkout | `[land] link`/`setup` now prepares the integration worktree | Addressed upstream |
| Partial landing failures were vague or immediately retried | Failure names the requirement/test; a rejected lane remains failed at its SHA | Addressed upstream |
| Slow history, verify and general reports discouraged use | Upstream reports large warm-path reductions on the Kyrie trial tree | Promising; measure again in ordinary lead-builder use |

### What remains before responsibility moves

1. **Establish provider parity.** Author `[adopt.mutations]` operations against the actual item, pin declaration and
   capability sources. All twelve required cases must run and agree. This is still the blocker for an active gate.
2. **Build the observation window.** The passive job must agree with the native oracle on five ordinary revisions,
   with no provider failure or nondeterminism. A new release does not substitute for this evidence.
3. **Keep landing external and read-only.** The new external queue adapter is a good next experiment, but it should
   only display Kyrie's queue. Do not let it enqueue, gate, push or tidy Kyrie yet.
4. **Close landing-semantic gaps before replacement.** Needlestack's own mapping still calls out CI watch/resume,
   per-entry full-CI prerequisites, Kyrie's reverts guard, JSON merge drivers, cache seeding, and ratchet conflicts
   where both sides changed a key. Kyrie's procedure remains the authority while any of these matter.
5. **Measure locally, do not inherit upstream numbers.** Compare repeated warm `show`, `similar`, `history`, `next`
   and `verify` calls in the lead builder's real checkout, including immediately after an uncommitted register edit.

### Recommended next experiment for the lead builder

Merge only the passive/provider portion when required CI is green. Then use `hs` for read-side work for several
days: duplicate search, row context/history, change-aware status and planning suggestions. In parallel, add the three
explicit parity mutations. A separate, disposable branch may point `[landing.external]` at a checked-in Kyrie-owned
adapter and compare its view with `scripts/landing/queue.sh`; it must not run `hs landing ... --apply`.

Promotion is mechanical: when the parity report is established, five revision observations agree, identity gaps are
understood, and one narrow responsibility has an offboarding proof, propose that responsibility explicitly. Until
then, the native scripts decide and `hs` explains.

## What the experiment changes

- `.haystack` declares Kyrie's native readers as one provider, the feature map as its atlas, and a committed census
  of stable identities.
- `scripts/haystack-provider.ts` adapts existing Kyrie readers; it does not parse a parallel register.
- `.github/workflows/haystack-shadow.yml` installs the exact Needlestack commit and runs informationally with
  `continue-on-error: true`.
- `ratchets/haystack-census.json` makes disappearance explicit for the identities currently exported.

It does **not** add `hs verify` to `check:fast`, change a branch protection rule, replace
`scripts/haystack.ts`, or alter Kyrie's landing queue and support commands.

## Evidence

### Release and installation

- The annotated `v0.3.1` tag and GitHub release resolve to `5df7901cdb8e6a0637ba4259fe695bcd3e2ae083`.
- Source and release-binary installations both reported `hs 0.3.1 (5df7901)`.
- The release checksum held.
- Forty-two focused upstream adoption/provider tests passed, with no failures; targeted type checks passed.

### Provider contract

`hs provider check --name native --json` passed every rule:

- process, stdout, schema, revision, lists, ids, summary, and references;
- item and proof validity;
- deterministic content and ordering; and
- execution from a clean linked worktree.

The provider reports 3,467 items, 200 pins, and 322 capabilities. Its JSON is about 1.9 MB. Warm local provider
runs were about 2.0–2.5 seconds in the final contract check. The whole check took about 29 seconds because it runs
the provider repeatedly and prepares a clean worktree.

### Native and intrinsic gates

`hs verify` passed in 3.4 seconds. `hs adopt parity --json` reported zero disagreements and
`established: true` for the cases it could execute:

- unchanged, cold, and warm states;
- provider failure, malformed output, and truncated output, all of which failed closed;
- changed input, linked-worktree execution, and recovery.

The native oracle passed unchanged. Needlestack accepted the first snapshot instead of treating pre-adoption state
as regression.

### Local Kyrie checks

- `bun run typecheck:fast`: passed.
- focused ESLint on the provider: passed.
- The generated focused adoption spec was exercised repeatedly (4.4–6.3 seconds) and then removed. The dedicated
  shadow workflow owns the same provider-contract check without adding a second test-lane obligation.
- `bun run test:small`: passed all three shards under Kyrie's machine guard.
- `bun run check:fast`: Haystack, both typechecks, and ultrafast checks passed. Repository-wide ESLint exhausted
  Node's 2 GB heap after 88.6 seconds, so the aggregate command did not complete; its changed-file lint was rerun
  separately and passed. This is machine-capacity evidence, not a green `check:fast` result.
- GitHub's passive `haystack-shadow` job passed repeatedly on clean runners. CI lint/types, player contracts, images,
  and page boot passed. The full 16-shard suite remained red across attempts in broad, unrelated world/corpus tests,
  despite the final diff containing no runtime, data, test, or timing change. Current `main` was green. This PR must
  not land while that required check is red; its failures need independent triage or a demonstrably green rerun.

## Blockers to active gating

### 1. The observation window is too short

`hs shadow report --gate-readiness` says one of five required revisions has been observed. It reports no
disagreements, no provider failures, no nondeterminism, and no unaccepted snapshot, but it correctly refuses
promotion. Passive CI must retain its cache and collect evidence across ordinary changes before any required-check
handoff.

Mitigation: run the shadow workflow on pull requests and `main`; do not add an active gate yet. After at least five
representative revisions, inspect the report rather than promoting from elapsed time alone.

### 2. Three identity-loss cases were not exercised

The parity report marked missing item and missing capability “not run” because no mutation command was declared.
Its automatic missing-pin mutation deleted a named test line, but the provider still emitted the pin; the case was
therefore also “not run.” This matters more than the zero-disagreement headline. Census protection is a central
reason to adopt hs, and each identity kind must be proved to disappear when its true source disappears.

Mitigation in Kyrie:

- add explicit `[adopt.mutations]` commands that remove one register row and one feature-map capability from their
  authoritative sources in the disposable worktree;
- give the pin mutation a feature-scenario source operation, not merely deletion of a proof-test line; and
- require the next parity report to show `agree` rather than `not run` for all three.

Mitigation in Needlestack:

- make `established` distinguish complete parity from “all executed cases agree”; or add `complete` and counts of
  executed, skipped, and disagreed cases;
- make `--gate-readiness` consume that completeness explicitly (it already blocks promotion, which is correct);
- allow a provider to identify an authoritative source location separately from a proof location, so automatic pin
  mutation removes the declaration that creates the identity; and
- have generated adoption tests assert completeness when run in promotion mode.

### 3. Most met Kyrie scenarios have no stable authored identity

Kyrie has 1,359 met feature scenarios, but only 200 carry authored ids. The remaining 1,159 cannot safely enter an
identity census. The current provider prints the gap to stderr and excludes them.

Mitigation in Kyrie: introduce ids incrementally in the feature files, beginning with the supported slice and
feature pins. Treat id assignment as a source migration with duplicate checks, not a provider-side derivation.

Mitigation in Needlestack: add an adoption identity census that reports declarations lacking authored ids and can
produce a reviewable migration plan. It may suggest ids, but it must never silently derive durable identity from
mutable text or locations.

### 4. Clean worktrees require generated Kyrie artifacts

The first committed clean-worktree check failed because `data/catalog/orsino/abilities.json` is generated and
git-ignored. v0.3.1 diagnosed the missing file and suggested the correct setup declaration. Adding
`setup = "bash scripts/bootstrap-artifacts.sh"` made the next clean-worktree check pass.

This is resolved for the prototype, but setup dominates some operations. Provider validation took about 29 seconds;
the full parity matrix took about 75 seconds.

Mitigation: keep bootstrap explicit and cached where safe. Needlestack should report setup and provider time
separately, so users can tell repository preparation from hs evaluation and choose an appropriate CI lane.

### 5. The generated focused test assumed a smaller provider

The generated provider-contract test initially hit Bun's default five-second timeout and then attempted to parse
empty stdout, hiding the timeout behind a JSON error. A revised spec set a ten-second ceiling and asserted the child
exit code with stderr before parsing; it passed locally. The experiment ultimately removed the spec and kept the
contract check in its dedicated shadow job, avoiding a redundant push-lane obligation.

Mitigation in Needlestack: generated tests should check subprocess exit status before parsing, and the generator
should accept or infer a repository-compliant timeout and test location. It should show which lane a generated test
would join before writing it. Parity itself is intentionally opt-in; at roughly 75 seconds it belongs in passive CI,
not Kyrie's push suite.

## Evolutionary pathways

### A. Make adoption easier for Kyrie

1. Complete the three source mutations and the five-revision shadow window.
2. Migrate stable scenario ids for the supported slice, then expand outward.
3. Keep one provider over Kyrie's existing bronze readers; do not teach hs a second Markdown interpretation.
4. Add a compact or streaming provider transport if the 1.9 MB manifest becomes material. The current size is
   acceptable for passive CI but wasteful for frequent interactive use.
5. Add a promotion receipt that names exactly which native responsibility is being replaced. Initially that should
   be census/provider integrity only, not every semantic check in `scripts/haystack.ts`.

### B. Give Kyrie substantially more value

After the passive gate is trusted, the most valuable hs work is not another dashboard. It is one operator surface
over Kyrie's existing instruments:

- assess a change against feature capabilities, proof pins, lanes, timings, and ratchets;
- report the supported slice, active queue capacity, P0/P1 defects, and stale evidence without collapsing them into
  one health score;
- expose coarse, curated support tasks such as native verification, `check:fast`, and `test:small`, with effects and
  receipts;
- model Kyrie's landing queue as durable, resumable state with the same red-main stop rules as
  `scripts/landing/queue.sh`; and
- produce an MCP/operator briefing from the same warm facts, citing the source and last successful receipt for every
  recommendation.

Do not infer or execute git-changing support tasks as read-only. Do not decompose Kyrie's ordered gates until hs can
preserve fail-fast semantics, resource locking, and exact exit status. Existing Needlestack issues #7–#10 cover
much of this surface and should remain the coordination point.

## Promotion checklist

- [ ] Passive workflow is green and cached across at least five representative revisions.
- [ ] Kyrie's required CI is green on the candidate revision.
- [ ] Missing item, pin, and capability cases each run and agree.
- [ ] Provider contract continues to hold in a clean sparse worktree.
- [ ] Supported-slice scenarios have authored stable ids, with the remaining identity debt reported explicitly.
- [ ] `hs verify` failure output is actionable on a deliberately broken branch.
- [ ] The first promoted responsibility is named, narrow, and still shadowed by the native oracle for a transition.
- [ ] The lead reviews the required-check patch and branch-protection change separately.
- [ ] Offboarding is tested: removing hs restores the prior native gate without losing Kyrie's source data.

## Recommendation to the lead builder

Review this branch as a passive instrumentation PR. If its CI shadow is green, merge it without making the check
required. Let ordinary work provide the remaining revision evidence. In parallel, close the three mutation gaps and
start stable-id migration in the supported slice. Revisit active gating only when `hs shadow report
--gate-readiness` says ready and the report contains no unexecuted identity-loss case.
