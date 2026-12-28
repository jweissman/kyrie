import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Wounded } from '../support/wounded';
import { MenuTree } from '../../src/frame/menu-tree';
import { RowDepth } from '../../src/frame/row-depth';

// Whose wounds a row binds is in the words it is drawn by, however narrow (OR-13160). With two of the company down,
// "Tend Hilary Ellery: bind the wounds, by Naivara" was drawn "Bind the wounds, by Naivara" and "Tend yourself: bind
// the wounds" as "Bind the wounds": two rows, and nothing to tell whose (impatient-presser-v3-10, P101).
const wood = 'Place wood "the wood" is room outdoors. Company party "You" of 3 at wood. Goal false.';
const party = ['Ysolde', 'Hilary Ellery', 'Naivara'].map(name => ({ name, raceId: 'human' as const,
  classId: name === 'Ysolde' ? 'cleric' as const : 'warrior' as const }));
const rows = async (...down: string[]): Promise<string[]> => {
  const t = await Tiny.start(wood, { party, horizon: ['care', 'needs'] });
  Wounded.company(t.campaign, c => (down.includes(c.name) ? 0 : c.base.maxHp));
  t.look();
  return (MenuTree.question({ screen: t.screen, leaf: t.leaf }, { kind: 'place' }).place?.rows ?? [])
    .map(r => r.label).filter(l => /\bwounds\b/.test(l)).sort();
};
describe('a row that binds the wounds of one who has fallen', () => {
  it('says whose they are where another of the company does it, and where whoever plays does', async () => {
    expect(await rows('Ysolde', 'Hilary Ellery')).toEqual(["Bind Hilary Ellery's wounds, by Naivara",
      'Let Naivara bind your wounds']);
    expect(await rows('Hilary Ellery')).toEqual(["Bind Hilary Ellery's wounds"]);
  });
  it('says so still where there is room only for its short words', async () => {
    const short = (await rows('Ysolde', 'Hilary Ellery')).map(l => RowDepth.of(l).intent);
    expect(short[1]).toContain('your');
    expect(short[0]).toContain('Hilary');
    expect(short.every(s => s.length <= RowDepth.width)).toBe(true);
  });
});
