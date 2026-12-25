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
  it('won with every one of the other side fallen, says it once; not where one yielded or got away', () => {
    const won = (over: number, unhurt?: true) => ({ over, ...unhurt ? { unhurt } : {} });
    const end = (lines: ReturnType<typeof wisps>, w: ReturnType<typeof won>) =>
      [...lines.slice(0, -1), { ...lines.at(-1)!, won: w }];
    const all = wisps().filter(l => l.from !== 'flee');
    expect(said(Narration.tidied(end(all, won(2, true)), true)).slice(1))
      .toEqual(['The fight is won without a wound: two wisps have fallen.']);
    expect(said(Narration.tidied(end(wisps(), won(3)), true)).slice(1))
      .toEqual(['Two wisps fall.', 'The wisp gets away.', 'The fight is won.']);
    // One of the company who fell is told apart: theirs is no foe's fall.
    const ours = { kind: 'fight', text: 'Aled Hale falls.', from: 'death' as const, fell: 'Aled Hale', ours: true as const, turning: true as const };
    expect(said(Narration.tidied(end([ours, ...all], won(2)), true)))
      .toEqual(['Aled Hale falls.', 'Wenna Hale lights a torch. The corpse-lights come at you.', 'The fight is won: two wisps have fallen.']);
  });
  it('counts those alike who got away, as it counts the fallen', () => {
    const away = { kind: 'fight', text: 'The wisp gets away.', from: 'flee' as const, fled: 'the wisp', turning: true as const };
    const lines = [...wisps().filter(l => l.from !== 'flee').slice(0, -1), away, { ...away }, wisps().at(-1)!];
    expect(said(Narration.tidied(lines, true)).slice(1)).toEqual(['Two wisps fall.', 'Two wisps get away.', 'The fight is won.']);
    expect(said(Narration.tidied(lines.filter((_, i) => i !== lines.length - 2), true)).slice(1))
      .toEqual(['Two wisps fall.', 'The wisp gets away.', 'The fight is won.']);
  });
  it('unseen, is told whole: no page of it was seen', () => {
    expect(said(Narration.tidied(wisps(), false))).toEqual(said(wisps()));
  });
});
