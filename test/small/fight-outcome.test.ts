import { describe, expect, it } from 'bun:test';
import { Narration, type Tidied } from '../../src/presentation/narration';

// A fight told by how it turned out (OR-8564): on the mage's first hour two wisps had come back as seven lines, each
// blow and each fall, on the screen that also began the next fight. Those alike who fell are counted. A fight the one
// who plays never had a turn in is still told whole: no page of it was seen (CL-51). Each line by its event.
const wisps = (): (Tidied & { kind: string })[] => [
  { kind: 'fight', text: 'Wenna Hale lights a torch. The corpse-lights come at you.' },
  { kind: 'fight', text: 'Wenna Hale hits the wisp.', from: 'attack', hit: 'the wisp' },
  { kind: 'fight', text: 'The wisp takes 2 slashing damage.', from: 'damage', hurt: 'the wisp' },
  { kind: 'fight', text: 'The wisp falls.', from: 'death', fell: 'the wisp', turning: true },
  { kind: 'fight', text: 'Aled Hale hits the wisp.', from: 'attack', hit: 'the wisp' },
  { kind: 'fight', text: 'The wisp takes 4 slashing damage.', from: 'damage', hurt: 'the wisp' },
  { kind: 'fight', text: 'The wisp falls.', from: 'death', fell: 'the wisp', turning: true },
  { kind: 'fight', text: 'The wisp gets away.', from: 'flee', turning: true },
  { kind: 'fight', text: 'The fight is won.', from: 'end', concluded: true, turning: true }];
const said = (lines: Tidied[]) => lines.map(l => l.text);
describe('a fight told by how it turned out', () => {
  it('after its own page, counts those alike who fell and tells none of its blows', () => {
    expect(said(Narration.tidied(wisps(), true))).toEqual(['Wenna Hale lights a torch. The corpse-lights come at you.',
      'Two wisps fall.', 'The wisp gets away.', 'The fight is won.']);
  });
  it('unseen, is told whole: no page of it was seen', () => {
    expect(said(Narration.tidied(wisps(), false))).toEqual(said(wisps()));
  });
});
