import { describe, expect, it } from 'bun:test';
import { Atlas } from '../support/atlas';
import { Glanced } from '../support/glanced';
import { Threads } from '../../src/frame/threads';
import { Fold } from '../../src/presentation/fold';
import { MenuTree } from '../../src/frame/menu-tree';
import type { Menu } from '../../src/frame/menu-model';
import { TalkFocus } from '../../src/presentation/talk-focus';
import { TalkHire } from '../../src/frame/talk-hire';
import { TalkPages } from '../../src/frame/talk-pages';
import type { Choice } from '../../src/presentation/choice-list';
import type { Frame } from '../../src/creation/protocol';

// The Atlas's threads over one frame (Threads; the owner, 30 November: "the indicator threads should never lie or be
// broken"): a thread broken by hand is said by its kind; and the three causes the walks found, held at their cause
// (thread-1130): every view reads one fold, an act that cannot be done bears no colour, and a talk's few put what bears
// a colour before what bears none. That none is broken over the atlas's hamlet, each kind of opportunity at each place,
// with and without its aim, is test/small/menu-tree's, of the frames it draws; and at every turn of the walks,
// test/thread-census's.
describe('the Atlas threads', () => {
  it('are said broken where a talk\'s row is drawn plain over a reply that teaches, and where two views differ',
    async () => {
      const t = await Atlas.start('knowledge', 'green'), frame = Glanced.of(t.session).frame(), q = frame.question!;
      const row = q.place!.rows.find(r => r.id === 't__osric#talk')!;
      expect(Threads.colours(q.place!.marks[row.id])).toContain('blue');
      const reply = Object.keys(q.marks!.replies).find(id => Threads.colours(q.marks!.replies[id]).includes('blue'))!;
      const place = { ...q.place!, marks: { ...q.place!.marks, [row.id]: [] } };
      const broken: Frame = { ...frame, question: { ...q, place,
        marks: { ...q.marks!, rows: { ...q.marks!.rows, [reply]: [] } } } };
      const found = Threads.of(broken);
      expect(found.filter(b => b.kind === 'fold').map(b => b.row)).toEqual(['t__osric#talk']);
      expect(found.filter(b => b.kind === 'views').map(b => b.row)).toContain(reply);
    });
  it('give an act that cannot be done now no colour, and one that teaches its blue wherever it is drawn', () => {
    const teaches: Choice = { id: 'osric/0:Ask', label: 'Ask Osric about the ford', tone: 'person',
      command: 'osric_ford', teaches: true };
    const aspects = (c: Choice) => Fold.paid(undefined, c, c.id, []).flatMap(l => l.witnesses.flatMap(w => w.aspects));
    expect(aspects(teaches)).toEqual(['knowledge']);
    expect(aspects({ ...teaches, disabled: 'It costs 50 coin, and you have 21.' })).toEqual([]);
    expect(aspects({ ...teaches, command: 'osric_ford_again', again: true })).toEqual([]);
  });
  // The brothers' letter, led out of the talk with whoever it is for: it pays, as the glance leads it, and teaches the
  // way, as its row does; its first page's row had been green alone (s0's order life, 29 December: OR-13491).
  it('draw what is led out of a talk by all its row bears, where the menu itself holds no such row', () => {
    const give: Choice = { id: 'osric/0:Give', label: 'Give Osric the letter', tone: 'person', command: 'give_letter',
      teaches: true };
    const menu = { choices: [], scene: { subjects: [{ id: 'osric', choices: [give] }], near: [], far: [], you: [] } };
    const act = { choice: give.id, command: give.command, label: give.label, aspects: ['payoff'] };
    const frame = { leaf: { glance: { acts: [act] } }, screen: { exits: [], party: [] } } as unknown as Frame;
    const marks = MenuTree.marks(frame, menu as unknown as Menu, menu.scene as unknown as Menu['scene']);
    expect(Threads.colours(marks.led[give.id])).toEqual(['green', 'blue']);
    expect(Threads.colours(marks.led[give.id])).toEqual(Threads.colours(marks.rows[give.id]));
  });
  it('put what bears a colour among a talk\'s few before what bears none', () => {
    const topic = (n: number): Choice => ({ id: `t${n}`, label: `Ask about ${n}`, tone: 'person', command: `t${n}` });
    const all = [1, 2, 3, 4, 5].map(topic);
    expect(TalkFocus.of(all, { asked: [] }).salient.map(c => c.id)).toEqual(['t1', 't2', 't3']);
    expect(TalkFocus.of(all, { asked: [], coloured: ['t5'] }).salient.map(c => c.id)).toEqual(['t5', 't1', 't2']);
  });
  // Carlin, for hire at the Stone Horn, with the aim's way on among his rows: the week and the share had both stood
  // before the one thing he knew, which was blue (OR-14163).
  it('keep one place of a hire\'s first page, for the first of their terms that can be met', () => {
    const term = (id: string, more: object = {}): Choice => ({ id, label: id, tone: 'person', command: id, ...more });
    const [week, share] = [term('week'), term('share')], road = term('road');
    const stood = (terms: Choice[]) => TalkPages.stood([...terms, road, term('news')], [], { room: 3, shop: false, sold: [],
      hues: c => c === road ? ['knowledge'] : [], kept: TalkPages.kept.bind(TalkPages, TalkHire.kept(terms), []) })
      .map(c => (c as Choice).id);
    expect(stood([week, share]).slice(0, 2)).toEqual(['week', 'road']);
    expect(stood([{ ...week, disabled: 'It costs 6 coin.' }, share]).slice(0, 2)).toEqual(['road', 'share']);
  });
  // Finnan asks what brings the company, three answers to it, and he would buy what it carries: his row is green for
  // the trade, which waits for the answer (s0's adversary, 24 December: Trade bears its deal's colour, DR-405).
  it('leave the page to the answers of a question put, and to nothing else that is plain', () => {
    const row = (id: string): Choice => ({ id, label: id, tone: 'person', command: id });
    const opened = (Threads as unknown as { opened(at: object): { kind: string }[] }).opened.bind(Threads);
    const at = { row: 'finnan#talk', drawn: ['green'], page: ['say_a', 'say_b', 'leave'].map(row), marks: {},
      all: ['green'] };
    expect(opened({ ...at, held: ['leave', 'say_a', 'say_b'] })).toEqual([]);
    expect(opened({ ...at, held: ['leave', 'say_a'] }).map(b => b.kind)).toEqual(['promotion']);
  });
});
