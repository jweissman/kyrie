import { describe, expect, it } from 'bun:test';
import { Drawn } from './support/drawn';
import { EngineHost } from '../web/engine/engine-host';
import { MenuModel } from '../src/frame/menu-model';
import { TalkLines, type TalkLine } from '../src/frame/talk-lines';
import type { Choice } from '../src/presentation/choice-list';
import type { Frame } from '../src/creation/protocol';
import { Sentences } from '../src/presentation/sentences';

// One conversation done well (OR-149, the owner's playtest of 20 November, night: talking to someone, not operating
// records): Owain on the green at the drove road's opening, as the page keeps it, through the engine's own frames.
// What you say is said ("You ask Owain…"); Owain answers in a sentence or two, and asks you something, and the answer
// you give is one of three; the green's notices and boats are not told over him; and he is there to be asked more.
class Talk {
  host = new EngineHost(() => undefined); frame!: Frame; lines: TalkLine[] = [];
  attention: ReturnType<typeof TalkLines.turn> & object = TalkLines.place;
  static async begin(): Promise<Talk> {
    const t = new Talk();
    t.frame = await t.host.handle({ kind: 'begin', campaign: 'world', seed: 'iscoed', origin: 'drove', opening: 'none',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] } as never) as Frame;
    return t;
  }
  menu() {
    return Drawn.of(this.frame, this.attention);
  }
  static all(cs: Choice[]): Choice[] { return cs.flatMap(c => [c, ...Talk.all(c.children ?? [])]); }
  replies(): string[] { const m = this.menu(); return (m.talk?.replies ?? []).map(c => MenuModel.said(m, c)); }
  async say(label: RegExp): Promise<TalkLine[]> {
    const m = this.menu(), c = Talk.all([...m.choices, ...m.talk?.replies ?? []])
      .find(x => label.test(x.label) || label.test(x.id) || label.test(MenuModel.said(m, x)));
    if (!c) { throw new Error(`not offered: ${label}`); }
    const before = this.frame, turned = TalkLines.turn(c);
    if (turned) { this.attention = turned; }
    this.frame = await this.host.handle({ kind: 'perform', command: c.command! }) as Frame;
    const added = TalkLines.lines(this.frame, c, MenuModel.said(m, c), this.lines);
    this.lines.push(...added);
    this.attention = TalkLines.holds(this.attention, before, this.frame);
    return added;
  }
}
describe('talking to Owain on the green', () => {
  it('is said as said, short, with his own question, and nothing of the green told over him', async () => {
    const t = await Talk.begin();
    // One press: his row among the four is titled "Ask Owain how many head came down", and asks it as his talk opens
    // (OR-2324), where it had opened the talk and offered the question again. The engine's lines of the talk, as every
    // client draws them: his greeting, what you asked, and his answer, in that order.
    await t.say(/^drove__owain#talk$/);
    const opened = t.frame.question!.talk!.lines;
    t.lines = [...opened];
    const greeted = opened.slice(0, opened.findIndex(l => l.kind === 'you'));
    expect(greeted.map(l => l.text).join(' ')).toContain('What do we do?');
    const asked = opened.slice(greeted.length).map(l => { const o = { ...l }; delete o.turn; return o; });
    expect(asked[0]).toEqual({ kind: 'you', text: 'You ask Owain how many head came down.' });
    const speech = asked.find(l => l.kind === 'speech')!;
    expect(speech.text).toContain('Will they hang him?');
    // What he says as they turn to him is his speech, as a talk opened by itself tells it (OR-10820); his answer is one.
    expect(greeted.filter(l => l.kind === 'speech').map(l => l.text)).toEqual(['‘What do we do?’ he asks.']);
    expect(asked.filter(l => l.kind === 'speech')).toHaveLength(1);
    for (const l of [...greeted, ...asked]) {
      expect(l.text).not.toMatch(/salter|notice is nailed|caulking|Gwil Pryce|Boats put in/);
    }
    // What it taught is the Book's, not said under his answer (the owner, 29 November: "you know now" optional).
    expect(asked.filter(l => l.kind === 'learned')).toEqual([]);
    expect(t.frame.leaf.exchange?.noted?.map(n => n.text)).toContain('Owain: thirty-six crossed; four went into the Black Rhyne');
    // His question, answered one way of three, and his answer to it plain.
    expect(t.replies()).toEqual(expect.arrayContaining(['Say nobody hangs for four cattle',
      'Say you will find the four', "Say you don't know"]));
    const answered = await t.say(/^Say nobody hangs/);
    expect(answered[0]!.text).toBe('You say nobody hangs for four cattle.');
    expect(t.replies().filter(r => /^Say /.test(r))).toEqual([]);
    // Still there, and more to be asked of him.
    expect(t.attention).toEqual({ kind: 'person', id: 'drove__owain' });
    const bran = await t.say(/^Ask Owain about Bran$/);
    expect(bran.find(l => l.kind === 'speech')!.text).toContain('He threw the stick to you, not to them.');
    // Each thing he says in three sentences at most (the owner: one or two, three plenty).
    for (const l of t.lines.filter(x => ['speech', 'telling'].includes(x.kind) && /Owain/.test(x.text))) {
      expect(Sentences.split(l.text).length).toBeLessThanOrEqual(3);
    }
  }, 120000);
});
