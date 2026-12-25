import { describe, expect, it } from 'bun:test';
import { Atlas, type Kind, type Where } from '../support/atlas';
import { Glanced } from '../support/glanced';
import { Threads } from '../../src/frame/threads';
import { Fold } from '../../src/presentation/fold';
import { TalkFocus } from '../../src/presentation/talk-focus';
import type { Choice } from '../../src/presentation/choice-list';
import type { Frame } from '../../src/creation/protocol';

// The Atlas's threads over one frame (Threads; the owner, 30 November: "the indicator threads should never lie or be
// broken"), on a fragment: over the atlas's hamlet, each kind of opportunity at each place, with and without its aim,
// no thread is broken; a thread broken by hand is said by its kind; and the three causes the walks found, held at
// their cause (thread-1130): every view reads one fold, an act that cannot be done bears no colour, and a talk's few
// put what bears a colour before what bears none. The walks hold the same at every turn (test/thread-census).
describe('the Atlas threads', () => {
  for (const kind of ['companion', 'danger', 'payoff', 'knowledge', 'sign'] as Kind[]) {
    for (const at of ['green', 'lane'] as Where[]) {
      it(`hold with ${kind} at the ${at}, with and without its aim`, async () => {
        for (const aim of [false, true]) {
          const t = await Atlas.start(kind, at, { aim });
          expect(Threads.of(Glanced.of(t.session).frame())).toEqual([]);
        }
      });
    }
  }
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
  it('put what bears a colour among a talk\'s few before what bears none', () => {
    const topic = (n: number): Choice => ({ id: `t${n}`, label: `Ask about ${n}`, tone: 'person', command: `t${n}` });
    const all = [1, 2, 3, 4, 5].map(topic);
    expect(TalkFocus.of(all, { asked: [] }).salient.map(c => c.id)).toEqual(['t1', 't2', 't3']);
    expect(TalkFocus.of(all, { asked: [], coloured: ['t5'] }).salient.map(c => c.id)).toEqual(['t5', 't1', 't2']);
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
