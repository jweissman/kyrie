import { ModuleLine } from 'kyr-lang';
import { describe, expect, it, spyOn } from 'bun:test';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { ModuleBundle } from '../../src/campaign/module-bundle';
import { PlaySession } from '../../src/session/play-session';
import { Content } from '../../src/content';
import { FallAwaited } from '../../src/campaign/fall-awaited';

// Whether a module waits on a band's fall, read of a module joined from one already read, is that one's with what the
// join appended (OR-127): the same bands named and routed as read whole, and the module not walked whole again. The
// fells with the outlaws' hold and folk joined (install-batched's fragment), as declared-joined reads them.
const fixture = 'test/fixtures/fells/campaign.json';
type Read = { named: Set<string>; routed: Set<string> };
const kept = (FallAwaited as unknown as { kept: WeakMap<object, Read> }).kept;
describe('the bands a module joined waits on the fall of', () => {
  it('are those of the module it was joined from with what the join added, as read whole', async () => {
    const fells = await PlaySession.start(fixture, 'fall-awaited-joined', NodeBundleSource.shared);
    const outlaws = await ModuleBundle.campaign('test/fixtures/fells/outlaws.campaign.json', NodeBundleSource.shared,
      Content.vocabulary(), 'fall-awaited-joined');
    const c = fells.campaign, modules = [c.module];
    FallAwaited.of(c.module, 'nobody');
    const whole = spyOn(FallAwaited, 'whole');
    try {
      for (const id of ['fellHold', 'fellFolk']) {
        await c.install(outlaws.modules.find(m => m.id === id)!, NodeBundleSource.shared, false, true);
        modules.push(c.module); FallAwaited.of(c.module, 'nobody');
      }
      expect(ModuleLine.descends(modules.at(-1)!, ModuleLine.mark(modules[0]!))).toBe(true);
      expect(whole.mock.calls.length).toBe(0);
      whole.mockRestore();
      const named = new Set<string>();
      for (const m of modules) {
        const carried = kept.get(m)!, afresh = FallAwaited.whole(m);
        expect([[...carried.named].sort(), [...carried.routed].sort()])
          .toEqual([[...afresh.named].sort(), [...afresh.routed].sort()]);
        for (const band of carried.named) { named.add(band); }
      }
      // The joins named bands of their own, so that what was carried was read.
      expect(named.size).toBeGreaterThan(kept.get(modules[0]!)!.named.size);
    } finally { whole.mockRestore(); }
  }, 20000);
});
