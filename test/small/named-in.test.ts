import { describe, expect, it } from 'bun:test';
import { NamedIn } from '../../src/presentation/named-in';
import { Typography } from '../../src/presentation/typography';
import { Words } from '../../src/presentation/words';

// A name found in a text by its letters and what stands either side of it (NamedIn), as one pattern of any case with
// the letters of every script either side had found it (the pattern here, held beside it: OR-13111).
const pattern = (name: string) => new RegExp(`(?<![\\p{L}’-])${Words.bare(Typography.curl(name))
  .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}-]|’\\p{L})`, 'iu');
const names = ['Aiden', 'the miller', 'A cart', 'Oswy Hart', 'Hart', 'Éowyn', 'eowyn', 'Þóra', 'Ülf', 'Æthel', 'an old man',
  'the two robbers', "Aiden's house", 'O’Dell', "O'Dell", 'St. Ann (the elder)', 'half-elf', 'elf', 'Ян', '李', '𐐀b', 'x+y'];
const texts = ['', 'Aiden', 'To Aiden’s house', 'to aiden, and Aidens all', 'AIDEN! The Miller; a CART.', 'Oswy Hart-is here',
  'Oswy Hart is here, by Hart', 'éowyn and Éowyn and Eowyn', 'þóra, ülf, æthel', 'The old man, an old mandrake, old man',
  'the two robbers’ fire; two robbers', 'O’Dell and o’dell’s', 'St. Ann (the elder), St Ann', 'a half-elf, an elf, elf-',
  '«Ян», Яна, ян', '李 李李', 'a𐐀b 𐐀b 𐐨b', 'x+y, xxy', 'Aiden ’Aiden -Aiden Aiden’ Aiden’s Aiden'];
describe('a name found in a text', () => {
  it('stands where the pattern of it matched', () => {
    for (const text of texts) {
      const page = new NamedIn(text);
      expect(names.map(n => [n, page.at(n)])).toEqual(names.map(n => [n, text.search(pattern(n))]));
    }
  });
  it('is one of the text only where it is whole, and not in the name of what is theirs', () => {
    const page = new NamedIn('To Aiden’s house, past the miller');
    expect(['Aiden', 'the Miller', 'mill'].map(n => page.says(n))).toEqual([false, true, false]);
  });
});
