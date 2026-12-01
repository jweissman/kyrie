import { afterEach, describe, expect, it, spyOn } from 'bun:test';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { CreatureFacts } from '../../src/campaign/creature-facts';
import { ModuleBundle } from '../../src/campaign/module-bundle';
import { Projection } from '../../src/campaign/projection';
import { Redeclared } from '../../src/campaign/redeclared';
import { PlaySession } from '../../src/session/play-session';
import { Content } from '../../src/content';

// A module joined to the world (an installation) projects again only the actors whose projection reads what it
// declares or writes (Redeclared; OR-5060, OR-4970), not everyone, for a module changed had been taken as everything
// changed. The fells with their hobs, then the outlaws' hold and the outlaws joined after: the outlaws are projected,
// and the company (the kinds they bring are things it could wield), not the hobs, who find nothing changed. Under the
// oracle (Projection.oracle) each install is held to every actor projected again, fact for fact and in order (it
// throws otherwise), and the facts at the end are everyone's afresh. The fragment of test/projection-joined (every
// start and two crossings) and test/projection-joined-walk (the golden walk's digests).
describe('a module joined, projected for what it declares', () => {
  afterEach(() => { Projection.oracle = false; });
  it('projects the newcomers and the company, not those who were there, as everyone projected again', async () => {
    const fells = await PlaySession.start('test/fixtures/fells/campaign.json', 'projection-joined',
      NodeBundleSource.shared);
    const outlaws = await ModuleBundle.campaign('test/fixtures/fells/outlaws.campaign.json', NodeBundleSource.shared,
      Content.vocabulary(), 'projection-joined');
    const c = fells.campaign, had = new Set(c.actors.map(a => a.id)), projected: string[] = [];
    const project = CreatureFacts.project.bind(CreatureFacts), between = Redeclared.between.bind(Redeclared);
    const joined: boolean[] = [], declared = spyOn(Redeclared, 'between').mockImplementation((...a) => {
      const r = between(...a); joined.push(r.all); return r;
    });
    const spy = spyOn(CreatureFacts, 'project').mockImplementation((w, actors, ...rest) => {
      if (actors.length < c.actors.length) { projected.push(...actors.map(a => a.id)); }
      return project(w, actors, ...rest);
    });
    Projection.oracle = true;
    try {
      for (const id of ['fellHold', 'fellFolk']) {
        await c.install(outlaws.modules.find(m => m.id === id)!, NodeBundleSource.shared);
      }
    } finally { spy.mockRestore(); declared.mockRestore(); }
    expect(joined).toEqual([false, false]);
    const come = c.actors.filter(a => !had.has(a.id)).map(a => a.id);
    expect(come.length).toBeGreaterThan(1);
    expect([...new Set(projected)].sort()).toEqual([c.playerActor!, ...come].sort());
    const { definition, creatures } = c.tickState;
    expect(CreatureFacts.saved(c.world, definition.actors, creatures)).toBe('same');
  }, 20000);
});
