import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Glanced } from '../support/glanced';
import { AtlasSurfaces } from '../../scripts/atlas-surfaces';
import { RunnerFidelity } from '../../src/cli/runner-fidelity';
import { Attest } from '../../src/presentation/attest';
import { Fold } from '../../src/presentation/fold';
import { PlaySession } from '../../src/session/play-session';

// A mark says where a press keeps it (OR-10741, DR-369): now, by the act of its row; inside, by an act the row opens
// onto; toward, somewhere the way goes, some legs off. Its witness names it as it is issued, a row that holds others
// says inside of what they bear, and every surface that draws a mark is judged by it.
// within: the places in a town, whose ways are walks about it; or none, each a way of the open country.
const lanes = (within: string) => `
  Place town "Weir" is settlement at 0, 0.
  Place yard "the yard" is room ${within} at 0, 0 outdoors.
  Place lane "the lane" is room ${within} at 1, 0 outdoors.
  Place mill "the mill" is room ${within} at 2, 0 outdoors.
  Passage gate "the gate" is path between yard and lane.
  Passage weir "the weir" is path between lane and mill.
  Company party "You" of 1 at yard.
  Entity mill_haunted: fact "The mill is haunted".
  Person wat "Wat" at yard { Role "a miller". Ancestry human. Peaceable. Pronouns he. }
  Topic ghost with wat "Ask Wat about the mill" when not knows(actor, mill_haunted) once {
    Says "'Haunted,' says Wat.". On discuss { Assert knows(actor, mill_haunted). }
  }
  Goal false.`;
const start = (within = 'within town') => Tiny.start(lanes(within), { horizon: ['services'],
  party: [{ name: 'Oswy', raceId: 'human', classId: 'warrior' }] });

describe('where a mark is kept', () => {
  it('is now for the act that does it, inside for the row that opens onto it, toward for a way', async () => {
    const t = await start(), g = t.glance, rows = AtlasSurfaces.of(Glanced.of(t.session).frame());
    const talk = g.acts.find(a => a.inside?.some(i => i.aspects.includes('knowledge')))!;
    expect(Attest.witness(g, talk.choice)?.reach.knowledge).toBe('inside');
    expect(Attest.witness(g, talk.inside![0]!.command)?.reach.knowledge).toBe('now');
    const way = Attest.witness(g, 'exit:t__lane')!;
    expect([way.reach.exploration, way.legs]).toEqual(['toward', 1]);
    // The mark a surface draws, by its own row: the likeness and the talk's row hold it, the question asked is it.
    const said = (surface: string, aspect: string) => [...new Set(rows.filter(r => r.surface === surface
      && r.aspect === aspect).map(r => r.reach))];
    expect(said('likeness', 'knowledge')).toEqual(['inside']);
    expect(said('within', 'knowledge')).toEqual(['now']);
    expect(said('way', 'exploration')).toEqual(['toward']);
    expect(said('map', 'exploration')).toEqual(['toward']);
  });
  it('is as many legs off as the way been along leads on, and kept by coming nearer', async () => {
    const t = await start('');
    await t.play('the lane', 'the yard');
    const act = t.glance.acts.find(a => a.whys?.includes('leads'))!, way = Attest.witness(t.glance, act.choice)!;
    expect([way.reach.exploration, way.legs]).toEqual(['toward', 2]);
    const save = t.campaign.save(), read = await RunnerFidelity.of({ ...t.glance, acts: [act] },
      () => PlaySession.fromSave(structuredClone(save)));
    expect([read.drawn, read.broken]).toEqual([['exploration'], []]);
  });
  it('is the nearest of its leaves, and a leaf of another row is inside this one', () => {
    const g = { acts: [{ choice: 'read(a)', command: 'read(a)', aspects: ['knowledge'] },
      { choice: 'exit:b', command: 'go(b)', to: 'b', aspects: ['knowledge', 'danger'] }] } as unknown as Parameters<typeof Attest.witness>[0];
    const leaves = ['read(a)', 'exit:b'].map(id => Fold.leaf({ id }, [Attest.witness(g, id)]));
    expect([Fold.reach('read(a)', leaves, 'knowledge'), Fold.reach('more', leaves, 'knowledge'),
      Fold.reach('more', leaves, 'danger'), Fold.reach('more', leaves, 'wonder')])
      .toEqual(['now', 'inside', 'toward', undefined]);
  });
});
