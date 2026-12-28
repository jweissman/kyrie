import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { MenuTree } from '../../src/frame/menu-tree';

// The roll of who is here is said apart by the narrator (Leaf.roll), and the page, which shows them by their
// likenesses, leaves out that line and no other (the engine's telling, SceneTold, OR-2413: what every client draws):
// it had known the roll by its words, "… is here." or "Here are …", and so dropped an author's own line that ended so
// (AR-05: text inference in the page).
const yard = `
  Place yard "the mill yard" is room outdoors.
  Company party "You" of 1 at yard.
  Person bask "Bask" at yard { Role "a corn-factor". Ancestry human. Peaceable. Pronouns he. }
  Topic bask_corn with bask "Ask Bask about the corn" when at(actor, yard) once { Says "'Dear,' says Bask.". }
  Thing cart "the miller's cart" at yard { State waiting "The miller's cart is here.". }
  Goal false.`;

describe('the roll of who is here', () => {
  it('is said apart, and the page leaves out only it', async () => {
    const t = await Tiny.start(yard, { horizon: ['probing'] }), leaf = t.leaf;
    expect(leaf.roll).toBe('Bask, a corn-factor, is here.');
    expect(leaf.presence).toEqual(expect.arrayContaining([leaf.roll, 'The miller’s cart is here.']));
    const told = MenuTree.question({ screen: t.screen, leaf }, { kind: 'place' }).told ?? [];
    const page = told.flatMap(p => p.kind === 'setting' ? p.presence : []).join(' ');
    expect(page).not.toContain('Bask, a corn-factor');
    expect(page).toContain('The miller’s cart is here.');
  });
});
