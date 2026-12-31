import { describe, expect, it } from 'bun:test';
import { Finery } from '../../src/paintings/finery';
import { Likeness, type Asked } from '../../src/paintings/likeness';
import { Sitters } from '../../src/paintings/sitters';

// OR-13768: Simkin, who came down into the founder's vault after a company and is dying there, had been painted as
// Francisco de los Cobos, in black velvet and an order. Nothing said of him gives him a trade or a standing, and he had
// been given any of the middling folk, among whom the bankers and the merchants hang.
class Plain {
  static readonly simkin: Asked = { name: 'Simkin', role: 'who came down after you', sex: 'man' };
  static drawn(who: Asked, n = 60): (string | undefined)[] {
    return Array.from({ length: n }, (_, i) => Likeness.of({ ...who, key: `w${i}`, near: true }));
  }
  static rich(id: string | undefined): boolean { return !!id && Finery.shown(id, Likeness.stations[id]); }
}
describe('whoever is neither rich nor of the court', () => {
  it('is painted in nobody\'s velvet, with a trade or with none', () => {
    const plain: Asked[] = [Plain.simkin, { role: 'the gardener', sex: 'man' }, { role: 'a candlemaker', sex: 'woman' },
      { role: 'the herbalist', sex: 'woman' }, { role: 'bookseller', profession: 'merchant', sex: 'man' }];
    expect(plain.map(who => [who.role, Plain.drawn(who).filter(id => !id || Plain.rich(id))])).toEqual(
      plain.map(who => [who.role, []]));
  });
  it('is one of the country, of those who sat for the talk page, where nothing says a trade', () => {
    const sat = Array.from({ length: 30 }, (_, i) => Sitters.of({ ...Plain.simkin, folk: 'human', key: `w${i}` }));
    expect(sat.filter(id => !id || !['labouring', 'middling'].includes(Likeness.sitter(id)!.station ?? ''))).toEqual([]);
  });
});
describe('the clothes of the rich', () => {
  it('are for whoever is said to be rich, or of the court', () => {
    expect(Plain.drawn({ role: 'a merchant', sex: 'man' }, 1)).toEqual(['merchant']);
    expect(Plain.drawn({ role: 'the ambassador', sex: 'man' }).every(Plain.rich)).toBe(true);
    expect(Likeness.plain({ name: 'Lady Imogen Halyard' })).toBe(false);
    expect([...Finery.worn].filter(id => !Likeness.sitter(id))).toEqual([]);
  });
});
describe('a game begun before', () => {
  it('keeps the faces it had', () => {
    const kept = Plain.drawn({ ...Plain.simkin, before: true });
    expect(kept.some(Plain.rich)).toBe(true);
    expect(Sitters.of({ ...Plain.simkin, before: true, folk: 'human', key: 'w1' })).toBeUndefined();
  });
});
