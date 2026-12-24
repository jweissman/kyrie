import { describe, expect, it } from 'bun:test';
import { MenuTree } from '../../src/frame/menu-tree';
import { QuestionAsked } from '../../src/frame/question-asked';
import { ZxPlay } from '../../web/reader/spectrum/zx-play';
import { MillAlone } from '../support/mill-alone';
import type { Tiny } from '../support/tiny';

// How much a page of the mill asks to be read (the lead, 28 December: the first page under sixty words, and no page a
// player rests on over ninety; DR-390, DR-017), along the two ways through it that tell the most.
const page = (t: Tiny) => {
  const { told = [], talk } = QuestionAsked.settle(t.session, MenuTree.framed({ screen: t.screen, leaf: t.leaf }));
  // In a talk, what was last said in it.
  const now = t.campaign.history.length - 1, said = t.session.conversation?.lines ?? [];
  return (talk ? said.filter(l => l.turn === undefined || l.turn >= now) : told.flatMap(p => ZxPlay.part(p)))
    .map(l => l.text).join(' ');
};
const words = (told: string) => told.split(/\s+/).filter(w => /\w/.test(w)).length;
describe('the words of the mill, page by page', () => {
  it.each([
    ['refusing him and penning him', ['Say nothing', 'Tell him to find it himself', 'Ask Wenna how to get out',
      'Bank the fire', 'Take Kell', 'Ask Kell what Morrow pays', 'To the wheel cellar', 'Cut Aled',
      'Up to the grinding floor', 'To the mill yard', 'Tell Morrow Kell has gone down', 'To the road below the mill']],
    ['on his word, to the silver', ['Say you paid', 'Take his word', 'To the wheel cellar', 'Cut Aled',
      'Up to the grinding floor', 'To the sack loft', 'To the sluice bank', 'Wind the sluice shut', 'To the wheel-pit']],
  ])('is under ninety a page, %s', async (_way, steps) => {
    const t = await MillAlone.start(), pages = [page(t)];
    t.journey.roll('pass');
    for (const step of ['Turn your back', 'Strike a match', ...steps]) {
      await t.play(step);
      pages.push(page(t));
    }
    expect(words(pages[0]!)).toBeGreaterThan(0);
    expect(words(pages[0]!)).toBeLessThan(60);
    expect(pages.filter(p => words(p) > 90)).toEqual([]);
  });
});
