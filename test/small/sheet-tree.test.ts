import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { EngineHost } from '../../web/engine/engine-host';
import { QuestionMenu } from '../../src/frame/question-menu';
import { SheetTree } from '../../src/frame/sheet-tree';
import type { Choice, Section } from '../../src/presentation/choice-list';
import type { Frame } from '../../src/creation/protocol';
import type { PlaySession } from '../../src/session/play-session';
import type { Battle } from '../../src/battle';
import { SheetMenu } from '../../src/frame/sheet-menu';

// The fight's hand, the pack and each of the company's own page are nodes of the engine's frame (OR-2062): every row
// and what it is inside, worked out once by the engine, a client choosing only which folds are open (SheetTree.opened)
// and composing none (no web/ file builds them: test/small/client-decisions, kind sheets). Setting-independent: a
// node of hand-made sections, and a cellar of rats on a Kyr fragment for the frame.
const row = (id: string, children?: Choice[]): Choice => ({ id, label: id, tone: 'ability', ...children ? { children }
  : { command: id } });
const sections: Section[] = [
  { id: 'strike', title: 'Strike', tone: 'ability', glyph: '·', choices: [row('blow', [row('blow:a'), row('blow:b')])] },
  { id: 'prepare', title: 'Prepared today', tone: 'spell', glyph: '✦', choices: [row('sleep', [row('in:light')])] },
  { id: 'other', title: 'Other', tone: 'ability', glyph: '·', choices: [row('flee'), row('more', [row('x', [row('x:1')])])] }];
// Ilse's rolls are given (OR-10654): by the SRD's modifier a mage of the rolls drawn here had three hit
// points, and one rat's bite ended the fight before its first frame.
const cellar = `
  Place cellar "the cellar" is room at 0, 0 indoors.
  Person rats "the rats" at cellar { Role "rats, fat and bold". Species rat. Numbers 4. Level 1. Lair cellar. }
  Company party "You" of 1 at cellar.`;

describe('the sheets as nodes of the frame', () => {
  it('holds every row and what it is inside, a client opening only folds', () => {
    const node = SheetTree.of(sections), ids = (open: string[]) => SheetTree.opened(node, open).choices.map(c => c.id);
    // What can be prepared in place of a spell is drawn under it, open, never folded.
    expect(ids([])).toEqual(['blow', 'in:light', 'flee', 'more']);
    expect(ids(['blow'])).toEqual(['blow', 'blow:a', 'blow:b', 'in:light', 'flee', 'more']);
    // A row inside two folds is drawn only where both are open.
    expect(ids(['x'])).not.toContain('x:1');
    expect(ids(['more', 'x'])).toEqual(['blow', 'in:light', 'flee', 'more', 'x', 'x:1']);
    expect(SheetTree.opened(undefined, []).choices).toEqual([]);
  });
  it('is the frame\'s: the fight\'s hand asked with the question, the pack and the character with the menu', async () => {
    const t = await Tiny.start(cellar, { horizon: ['inhabitants', 'canon'],
      party: [{ name: 'Ilse', raceId: 'human', classId: 'mage',
        rolled: { strength: 8, dexterity: 13, constitution: 14, intelligence: 16, wisdom: 12, charisma: 10 } }] });
    const posts: Frame[] = [], host = new EngineHost(m => { if (m.kind === 'frame') { posts.push(m.frame); } });
    (host as unknown as { session: PlaySession }).session = t.session;
    void host.handle({ kind: 'perform', command: 'attack(t__rats)' });
    const turn = () => (host as unknown as { turn?: { battle: Battle } }).turn;
    for (let i = 0; i < 200 && !turn(); i++) { await new Promise(r => setTimeout(r, 0)); }
    const fight = posts.at(-1)!;
    expect(fight.combat).toBeDefined();
    const hand = fight.question?.fight;
    expect(hand?.choices.length).toBeGreaterThan(1);
    // The page's menu is the node as it stands, its folds shut: nothing of the page's own.
    expect(QuestionMenu.drawn(fight, 'here', []).choices).toEqual(SheetTree.opened(hand, []).choices);
    const books = fight.question!.books!, ilse = fight.screen.party[0]!.id;
    expect(Object.keys(books.company)).toEqual(fight.screen.party.map(m => m.id));
    expect(books.company[ilse]!.sections.map(s => s.id)).toContain('acts');
    expect(books.pack.sections.length).toBeGreaterThan(0);
    const after = { ...fight, combat: undefined } as Frame;
    expect(QuestionMenu.drawn(after, 'pack', []).sections).toBe(books.pack.sections);
    // The character is read, its rows the pages of its own menu (SheetMenu, OR-8545), over the same sections.
    const page = SheetMenu.character(after.screen, books.company[ilse]!.sections, { member: ilse }, books.notes);
    expect(QuestionMenu.drawn(after, 'company', [], { member: ilse }).page).toEqual(page!);
    // A member the frame has no page for is shown as the first of the company.
    expect(QuestionMenu.drawn(after, 'company', [], { member: 'nobody' }).page).toEqual(page!);
  });
});
