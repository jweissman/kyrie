import { describe, expect, it } from 'bun:test';
import { EngineGuard } from '../web/engine/engine-guard';
import { HealthWalk } from '../src/frame/health-walk';
import type { Frame, Request } from '../src/creation/protocol';

// The deployed site's health walk (health.html; pages.yml's smoke) played headlessly through the worker's own host
// (OR-7100), so that it cannot go red unseen until a deploy: every deploy since the card table's four (OR-6160) had
// said "nothing left to do after 5 acts", the walk come to Levan's store, whose ways were all journeys. A whole drawn
// world (about nine seconds); its rule on rows alone is test/small/health-walk.
describe('the health walk on s0', () => {
  it('plays its six acts on s0 through the worker\'s host, healthy', async () => {
    const host = new EngineGuard(() => undefined), ask = (r: Request) => host.handle(r) as Promise<Frame>;
    const walked = await HealthWalk.walk(ask, await ask(HealthWalk.begin));
    expect(walked.error).toBeUndefined();
    expect(walked.acts).toHaveLength(HealthWalk.steps);
    expect(Object.values(EngineGuard.health().counts).every(v => v === 0)).toBe(true);
  }, 60000);
});
