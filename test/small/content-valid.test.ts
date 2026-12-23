import { describe, expect, it, spyOn } from 'bun:test';
import { Content } from '../../src/content';

// The setting's catalogs hold together, every effect of an ability or a rider one the rules know. Held here and by
// `kyrie validate`, and not asked again of the same built data as each life begins (OR-7850).
describe('the setting\'s content', () => {
  it('is valid whole', () => { expect(() => { Content.validate(); }).not.toThrow(); });
  it('is not checked again as a creature is made', () => {
    const asked = spyOn(Content, 'validate');
    try {
      new Content('valid').character('warrior', 'valid', 'fighters');
      expect(asked).not.toHaveBeenCalled();
    } finally { asked.mockRestore(); }
  });
});
