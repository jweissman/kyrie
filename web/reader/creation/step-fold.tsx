import type { ReactNode } from 'react';
import type { CreationStep } from '../../../src/creation/creation-flow';
import { Typography } from '../../../src/presentation/typography';
import type { PageParts } from '../page-frame';
import { EdgeMark } from './edge-mark';

// A step whose page is its question and its cards alone (CreationStep.fold: the owner, 28 December, of the man, the
// woman and neither: "basically just those three as large cards … even the menu action item could 'hide' beneath a
// little folding arrow so that we could present the screen as plainly as possible"; OR-13304). One small arrow under
// the cards unfolds the rest of the page, each part where it stands on every other step's, and folds it again: the
// making's stages over the question, what the choice is for and how it is made under it, and the ways out at the foot.
// Nothing moves as it does, their room being kept, and nothing is taken by it.
export class StepFold {
  static parts({ step, rail, stages, open, turn }: { step: CreationStep; rail: ReactNode; stages: ReactNode;
    open: boolean; turn: () => void }): Pick<PageParts, 'header' | 'narrative' | 'rail'> {
    const say = step.cards[0]?.say;
    return { header: <>{open && stages}<h1 className="ask">{Typography.curl(step.ask)}</h1></>,
      narrative: open && <div className="fold-told">{say && <p className="consider">{Typography.curl(say)}</p>}
        {step.how && <p className="composed-how" role="note">{Typography.curl(step.how)}</p>}</div>,
      rail: <>{open && rail}
        <EdgeMark.View id="fold" action="step-fold" label={step.fold ?? ''} open={open} go={turn} /></> };
  }
}
