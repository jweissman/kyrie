import type { Talk } from '../presentation/attending';
import type { Frame } from '../creation/protocol';
import { Fold, type Leaf } from '../presentation/fold';
import { Attest } from '../presentation/attest';

// The gold through a talk (OR-7914; the trust contract, "the gold stays continuous to its destination"): where nothing
// said in it is the followed aim's next step, its way goes on outside, so taking leave is the step toward it, gold. In
// the oubliette's pit, a swear failed with Wenna's topics open, the talk had held no gold row at all, and the gold
// broke there. A talk whose rows bear the aim keeps them; nothing is gilded where the glance follows no aim.
export class TalkGold {
  static of(g: Frame['leaf']['glance'], talk: Talk, marks: Record<string, Leaf[]>): Record<string, Leaf[]> {
    const gold = g?.acts.find(a => a.continues), leave = talk.leave.id;
    const aimed = Object.values(marks).some(ls => ls.some(l => l.witnesses.some(w => w.aspects.includes('undertaking'))));
    if (!gold || aimed || !(leave in marks) || gold.subject === talk.subject.id) { return marks; }
    return { ...marks, [leave]: [Fold.step(leave, [Attest.toward(gold.choice, ['undertaking'])])] };
  }
}
