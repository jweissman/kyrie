# Rendering instruments

CPU-only measurements of the renderer, run through `scripts/machine/heavy.sh`. Compare the same fixtures on the same
machine before and after. They are not frame times, FPS or GPU costs, and they establish no atmosphere budget; those
need the browser's own measurements.

## Effects

`scripts/machine/heavy.sh bun scripts/performance/effects.ts` records batch preparation times, distinct uniform arrays
and submitted boxes.

## Great places

`scripts/machine/heavy.sh bun scripts/performance/monuments.ts --wood=1,2 --monument=2,6` measures repeated great trees
and a many-storeyed structure: geometry, compressed file size, light cells, and culling from overhead and own eyes.
Use `--json=<file>` to keep its readings. Larger defaults belong to On demand or the nightly. Leaf cards are counted
separately from solid faces; it says nothing of GPU overdraw or rendering passes.

## Solids

`scripts/machine/heavy.sh bun scripts/performance/rendering.ts` measures, over a recording GL context and DOM:

- solid-light selection;
- solid uniform and sampler calls, shader-readiness queries and warm-up resource retention;
- ten simulated minutes of hidden frame telemetry;
- own-eyes culling of 512 boxes, and stationary loose-solid bookkeeping across four floors and three display passes.

It proves call counts and retained objects, not pixels. Compare the light-value checksums, and the complete `visible`
block lists and `placements` (taken outside the timed loops), not only counts.

## What the solid path must keep

- Programs keep value snapshots, so a mutable uniform array is still uploaded when it changes; texture bindings are
  established at every use.
- Unchanged loose rows and their rounded shadow signature are retained. The signature includes shape identity, so
  breakage at the same pose still redraws shadows.
- Warm-up releases its temporaries, textures among them, even when a draw fails.
- Cached program readiness still reports a lost context.
