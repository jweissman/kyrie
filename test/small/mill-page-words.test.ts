import { describe, expect, it } from 'bun:test';
import type { Frame } from '../../src/creation/protocol';
import { EngineHost } from '../../web/engine/engine-host';
import { ZxPlay } from '../../web/reader/spectrum/zx-play';
import { MillAlone } from '../support/mill-alone';
import type { Tiny } from '../support/tiny';

// How much a page of the mill asks to be read (the lead, 28 December: the first page under sixty words, and no page a
// player rests on over ninety; DR-390, DR-017), along the ways through it that tell the most. Each act is done by the
// page's own engine, so that what it told is counted with the place it leaves the company in.
const words = (t: Tiny, frame: Frame) => {
  const { told = [], talk } = frame.question!;
  // In a talk, what was last said in it.
  const now = t.campaign.history.length - 1, said = t.session.conversation?.lines ?? [];
  const page = talk ? said.filter(l => l.turn === undefined || l.turn >= now) : told.flatMap(p => ZxPlay.part(p));
  return page.map(l => l.text).join(' ').split(/\s+/).filter(w => /\w/.test(w)).length;
};
const lit = ['Turn your back', 'Strike a match'], hours = Array<string>(5).fill('Wait an hour');
const kell = [...lit, 'Say nothing', 'Tell him to find it himself', 'Ask Wenna how to get out', 'Bank the fire',
  'Take Kell'];
describe('the words of the mill, page by page', () => {
  it.each([
    ['refusing him and penning him', [...kell, 'Ask Kell what Morrow pays', 'To the wheel cellar', 'Cut Aled',
      'Up to the grinding floor', 'To the mill yard', 'Tell Morrow Kell has gone down', 'To the road below the mill']],
    ['on his word, to the silver', [...lit, 'Say you paid', 'Take his word', 'To the wheel cellar', 'Cut Aled',
      'Up to the grinding floor', 'To the sack loft', 'To the sluice bank', 'Wind the sluice shut', 'To the wheel-pit']],
    ['at noon, on his word', [...lit, 'Say nothing', 'Take his word', ...hours]],
  ])('is under ninety a page, %s', async (_way, steps) => {
    const t = await MillAlone.start(), host = new EngineHost(() => undefined);
    expect(words(t, host.adopt(t.session))).toBeWithin(1, 60);
    t.journey.roll('pass');
    const pages: [string, number][] = [];
    for (const step of steps) {
      const frame = await host.handle({ kind: 'perform', command: t.journey.find(step)!.command }) as Frame;
      pages.push([step, words(t, frame)]);
    }
    expect(pages.filter(([, n]) => n < 1 || n > 90)).toEqual([]);
    await host.letGo();
  });
});
