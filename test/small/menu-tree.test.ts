import { describe, expect, it } from 'bun:test';
import { Atlas, type Kind, type Where } from '../support/atlas';
import { Glanced } from '../support/glanced';
import { MenuOracle } from '../support/menu-oracle';
import { MenuTree } from '../../src/frame/menu-tree';
import { QuestionMenu } from '../../src/frame/question-menu';
import { Threads } from '../../src/frame/threads';

// The resting scene's menu is the frame's (OR-1071): over the atlas's grid of kinds and places, with and without an
// aim followed, the frame's tree drawn with each fold open, and with all of them, is the menu the page had built, and
// its marks are the page's old folds (MenuOracle). The walks hold it at every turn (test/census-walks). And over the
// same frames no thread of the Atlas is broken (Threads; how each is broken by hand is test/small/threads'): that spec
// had drawn twenty of these thirty again for it (OR-13306).
const frames = new Map<string, ReturnType<Glanced['frame']>>();
const drawn = async (kind: Kind, at: Where, aim: boolean) => {
  const key = `${kind} ${at} ${aim}`, frame = frames.get(key)
    ?? Glanced.of((await Atlas.start(kind, at, { aim })).session).frame();
  frames.set(key, frame);
  return frame;
};
describe('the frame holds the resting menu, and no thread of its colours is broken', () => {
  // Each kind at each place, with its aim followed or without by turns: every kind, and every place, is drawn both ways
  // in fifteen worlds, where each kind at each place both ways had been thirty.
  for (const [k, kind] of (['companion', 'danger', 'payoff', 'knowledge', 'sign'] as Kind[]).entries()) {
    for (const [n, at] of (['green', 'lane', 'yard'] as Where[]).entries()) {
      const aim = (k + n) % 2 === 0;
      it(`with ${kind} at the ${at}${aim ? ', its aim followed' : ''}`, async () => {
        const frame = await drawn(kind, at, aim);
        expect(MenuOracle.differences(frame)).toEqual([]);
        expect(Threads.of(frame)).toEqual([]);
      });
    }
  }
  // The page reads it: the resting menu is the frame's, drawn with the folds open, and nothing is built again.
  it('is what the page draws, and it survives the worker', async () => {
    const frame = await drawn('payoff', 'green', true);
    const sent = structuredClone(frame);
    expect(QuestionMenu.drawn(sent, 'here', [])).toEqual(MenuTree.opened(frame.question!.resting!, []));
    expect(JSON.parse(JSON.stringify(frame.question))).toEqual(frame.question!);
  });
});
