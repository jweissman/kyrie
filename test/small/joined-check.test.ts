import { describe, expect, it } from 'bun:test';
import type { Module } from 'kyr-lang';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { ModuleBundle } from '../../src/campaign/module-bundle';
import { JoinedCheck } from '../../src/campaign/joined-check';
import { PlaySession } from '../../src/session/play-session';
import { Content } from '../../src/content';

// The joined whole checked for what joined it since it was last checked (OR-5320): a crossing's modules joined to a
// world checked already are checked for what they add, against the whole, and the whole check after finds what the
// incremental check found: nothing, for modules that are sound; the same refusal, for what is not.
// The fells with the outlaws' hold and folk joined as a crossing joins them (the fragment of
// test/small/install-batched).
const fixture = 'test/fixtures/fells/campaign.json';
async function crossed() {
  const fells = await PlaySession.start(fixture, 'joined-check', NodeBundleSource.shared);
  const outlaws = await ModuleBundle.campaign('test/fixtures/fells/outlaws.campaign.json', NodeBundleSource.shared,
    Content.vocabulary(), 'joined-check');
  const c = fells.campaign, before = { ...JoinedCheck.counts };
  await c.install(outlaws.modules.find(m => m.id === 'fellHold')!, NodeBundleSource.shared, false, false);
  await c.install(outlaws.modules.find(m => m.id === 'fellFolk')!, NodeBundleSource.shared);
  return { c, whole: JoinedCheck.counts.whole - before.whole, joined: JoinedCheck.counts.joined - before.joined,
    read: JoinedCheck.counts.read - before.read };
}
// What a whole check and the incremental check of a module joined to `base` say of it.
function both(base: Module, joined: Module, world: Parameters<typeof JoinedCheck.check>[1]) {
  const said = (f: () => void) => { try { f(); return 'passed'; } catch (e) { return (e as Error).message; } };
  JoinedCheck.joined(joined, base);
  return { joined: said(() => JoinedCheck.check(joined, world)), whole: said(() => JoinedCheck.whole(joined, world)) };
}
describe('the joined whole checked for what joined it', () => {
  it('checks a crossing\'s modules for what they add, and a whole check after finds nothing more', async () => {
    const { c, whole, joined, read } = await crossed();
    expect({ whole, joined }).toEqual({ whole: 0, joined: 1 });
    const size = c.module.initial.length + c.module.actions.length + c.module.rules!.length
      + c.module.observations!.length;
    expect(read).toBeLessThan(size / 2);
    expect(() => JoinedCheck.whole(c.module, c.world)).not.toThrow();
  }, 9000);
  it('refuses what joined unsound as the whole check refuses it', async () => {
    const { c } = await crossed(), m = c.module, rule = m.rules!.at(-1)!;
    const unknown = { ...m, rules: [...m.rules!, { ...rule, id: 'joined_check_unsound',
      when: { kind: 'call' as const, name: 'joinedCheckNoSuchRelation', args: ['party'] } }] };
    const said = both(m, unknown, c.world);
    expect(said.joined).toContain('joinedCheckNoSuchRelation');
    expect(said.joined).toBe(said.whole);
    const observation = m.observations![0]!;
    const twice = { ...m, observations: [...m.observations!, { ...observation }] };
    const again = both(m, twice, c.world);
    expect(again.joined).toContain(observation.id);
    expect(again.whole).toContain(observation.id);
    const sound = { ...m, rules: [...m.rules!, { ...rule, id: 'joined_check_sound' }] };
    expect(both(m, sound, c.world)).toEqual({ joined: 'passed', whole: 'passed' });
  }, 9000);
});
