import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Glanced } from '../support/glanced';
import { MenuTree } from '../../src/frame/menu-tree';

// A row the aim is on is never dimmed as done with (OR-12980): a house been to twice with nothing new in it was grey,
// and the light passed over it, though the one the company had an errand for was inside. In eight led lives 25 rows had
// stood so, gold and grey at once.
const loft = `
  Place loft "the loft" is room indoors.
  Place yard "the yard" is room outdoors.
  Passage ladder "the ladder" is door between loft and yard taking 1 minutes.
  Relation swept(place).
  Action sweep "Sweep the yard" at yard { Requires not swept(yard). Time 1. On success { Assert swept(yard). } }
  Company party "You" of 1 at loft.
  Objective tidy when not swept(yard) toward yard "Sweep the yard.".
  Goal false.`;
describe('the way to the yard, with nothing new there', () => {
  for (const followed of [true, false]) {
    it(followed ? 'is not dimmed while the aim is on it' : 'is dimmed when nothing leads to it', async () => {
      const t = await Tiny.start(loft, { pages: true, horizon: ['probing'] });
      t.follow(followed ? 'tidy' : undefined);
      const g = Glanced.of(t.journey.session), frame = g.frame();
      const way = () => MenuTree.question(frame, { kind: 'place' }).place!.rows.find(r => /yard/.test(r.label))!;
      const to = way().id.replace(/^(?:exit|travel):/, '');
      frame.leaf.glance!.idle = [to];
      expect(!!way().spent).toBe(!followed);
    });
  }
});
