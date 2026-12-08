import { describe, expect, it, spyOn } from 'bun:test';
import { World } from 'kyr-lang';
import { ModuleBundle } from '../../src/campaign/module-bundle';
import { ModuleInstallations } from '../../src/campaign/module-installations';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { Content } from '../../src/content';
import { PlaySession } from '../../src/session/play-session';

// An installation checks the goals and outcomes it brings, not the world's every one again (OR-1363: a world's every
// goal and outcome had been tested at each of its forty installs). The fells, and the outlaws' hold and folk joined
// (the fragment of test/small/joined-check): what populate tests of goals and outcomes is what each brings.
const source = NodeBundleSource.shared;
type Predicate = Parameters<World['test']>[0];
describe('the people an installation brings', () => {
  it('have their goals and the outcomes it brings checked, and no one else\'s again', async () => {
    const c = (await PlaySession.start('test/fixtures/fells/campaign.json', 'populate-newcomers', source)).campaign;
    const outlaws = await ModuleBundle.campaign('test/fixtures/fells/outlaws.campaign.json', source,
      Content.vocabulary(), 'populate-newcomers');
    const said: { tested: Set<Predicate>; fresh: Predicate[]; old: Predicate[] }[] = [];
    const populate = ModuleInstallations.populate.bind(ModuleInstallations);
    const asked = (o: { predicate: Predicate }[], g: { when: Predicate; target: Predicate }[]) =>
      [...o.map(x => x.predicate), ...g.flatMap(x => [x.when, x.target])];
    const spy = spyOn(ModuleInstallations, 'populate').mockImplementation((next, ...rest) => {
      const test = spyOn(World.prototype, 'test'), prior = rest[2]!.prior!;
      try { return populate(next, ...rest); } finally {
        const tested = new Set(test.mock.calls.map(call => call[0])); test.mockRestore();
        const goals = new Set(prior.actors.flatMap(a => a.goals)), outcomes = new Set(prior.outcomes);
        const all = next.campaign!.actors.flatMap(a => a.goals);
        said.push({ tested, fresh: asked(next.campaign!.outcomes.filter(o => !outcomes.has(o)),
          all.filter(g => !goals.has(g))), old: asked(prior.outcomes, prior.actors.flatMap(a => a.goals)) });
      }
    });
    try {
      await c.install(outlaws.modules.find(m => m.id === 'fellHold')!, source, false, false);
      await c.install(outlaws.modules.find(m => m.id === 'fellFolk')!, source);
      expect(said.map(s => s.fresh.every(p => s.tested.has(p)))).toEqual([true, true]);
      expect(said.some(s => s.fresh.length > 0)).toBe(true);
      expect(said.map(s => s.old.filter(p => s.tested.has(p)).length)).toEqual([0, 0]);
      expect(said.every(s => s.old.length > 0)).toBe(true);
    } finally { spy.mockRestore(); }
  }, 9000);
});
