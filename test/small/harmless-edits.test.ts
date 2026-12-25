import { describe, expect, it } from 'bun:test';
import { DeclaredLines, SceneLowering } from 'kyr-lang';
import { HarmlessEdits } from '../support/harmless-edits';

// Words changed in a script leave its acts who they were (OR-11259): a label changed, a page moved, a phrase added that
// nothing says, each made in memory to every script the game holds outside its adventures (theirs are
// test/harmless-edits-corpus's); and what cannot be left as it was is refused, with the name to write.
const lowered = (pages: string[], kyr: string[] = []) => DeclaredLines.text(SceneLowering.lower([{ file: 'mill.scene',
  text: ['---', 'id: mill', '---', '## Places', 'THE LOFT: The loft', 'THE YARD: The yard', '---', pages.join('---\n')].join('\n') }],
HarmlessEdits.phrases, undefined, kyr).modules[0]!.kyr);
const acts = (kyr: string) => [...kyr.matchAll(/^ {2}Action (\w+).*\n.*at\(actor, (\w+)\)/gm)].map(m => `${m[1]} at ${m[2]}`).sort();
const loft = 'SCENE THE LOFT at loft\n* Wait a while [1 minute]\n    *Dust.*\n* when at(party, loft):\n    *A board creaks.*\n';
const yard = 'SCENE THE YARD at yard\n* Wait a while [1 minute]\n    *Rain.*\n* Ring the bell [1 minute]\n    *It rings.*\n';
describe('an edit of a script that says nothing new of its play', () => {
  it('leaves every act, id and change as it was: a label changed, a page moved, a phrase added', () => {
    const folders = HarmlessEdits.folders(dir => !dir.startsWith('data/adventures/'));
    expect(folders.length).toBeGreaterThan(5);
    for (const f of folders) {
      expect([...HarmlessEdits.labels(f), ...HarmlessEdits.pages(f), ...HarmlessEdits.phrase(f)]).toEqual([]);
    }
  });
  it('refuses an act read by the name its words gave it, and says the name to write', () => {
    const bell = ['Rule rung when done(ring_the_bell) and begun() { Assert rung(yard). }'];
    expect(() => lowered([loft, yard], bell))
      .toThrow(/^mill\.scene:17:\d+: Ring the bell: done\(ring_the_bell\) reads .* name it, \[id ring_the_bell\]/);
    const own = yard.replace('Ring the bell [', 'Ring the bell [id ring_the_bell; ');
    expect(acts(lowered([loft, own], bell))).toContain('ring_the_bell at yard');
    expect(acts(lowered([loft, own.replace('Ring the bell', 'Sound the bell')], bell))).toContain('ring_the_bell at yard');
  });
  it('names an act said on two pages by its page as well, whichever comes first', () => {
    const named = ['ring_the_bell at yard', 'wait_a_while_loft at loft', 'wait_a_while_yard at yard'];
    expect(acts(lowered([loft, yard]))).toEqual(named);
    expect(acts(lowered([yard, loft]))).toEqual(named);
  });
  // OR-11274: the first had stood, and the other gone unread.
  it('refuses one difficulty, one easing or one harm said two ways', () => {
    const climb = (n: string) => `SCENE THE LOFT at loft\n* Climb down [athletics against the drop ${n}]\n    *Down.*\n`;
    const jump = (n: string) => `SCENE THE YARD at yard\n* Climb up [athletics against the drop ${n}]\n    *Up.*\n`;
    expect(() => lowered([climb('12'), jump('')])).not.toThrow();
    expect(() => lowered([climb('12'), jump('12')])).not.toThrow();
    expect(() => lowered([climb('12'), jump('15')])).toThrow(/^mill\.scene:\d+:\d+: \[athletics against the drop 15\]: said otherwise/);
    expect(() => lowered([climb('12, or 8 when begun()'), jump('12, or 6 when begun()')])).toThrow(/or 6 when begun\(\)\]: said otherwise/);
    const risk = (page: string, dice: string) => `SCENE THE ${page} at ${page.toLowerCase()}\n* Grope along the ${page.toLowerCase()} `
      + `[1 minute; whoever goes first risks a knock: ${dice} unless a dexterity save against 11]\n    *On.*\n`;
    expect(() => lowered([risk('LOFT', '1d4'), risk('YARD', '1d4')])).not.toThrow();
    expect(() => lowered([risk('LOFT', '1d4'), risk('YARD', '1d6')])).toThrow(/a knock is said elsewhere to do otherwise/);
  });
});
