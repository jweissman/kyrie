import { describe, expect, it } from 'bun:test';
import { SessionAttention } from '../../src/session/session-attention';
import { TerminalPicker, type Menu } from '../../src/cli/terminal-picker';

// What the player attends to is the session's, for every client to draw (OR-7613): the terminal's picker tells it
// each row its cursor comes to, and a picker opened again (a lens put away, the map shut) comes back to what it says;
// a row taken lets it go, and an offer recomposed keeps it where what is attended is still offered.
const rows = ['a', 'b', 'c'].map(id => ({ id, label: `Row ${id}` }));
const picker = (attention: SessionAttention, menu: Partial<Menu> = {}) => new TerminalPicker({ title: 'Here', rows,
  ...attention.attended ? { focus: attention.attended } : {}, attend: id => { attention.send({ kind: 'attend', id }); },
  ...menu });
describe('the attention the session holds', () => {
  it('is the terminal\'s cursor: moved by its keys, come back to, and let go when a row is taken', () => {
    const attention = new SessionAttention();
    attention.offered(rows.map(r => r.id));
    expect(attention.attended).toBeUndefined();
    const first = picker(attention);
    expect(first.focused?.id).toBe('a');
    first.press({ name: 'down' }); first.press({ name: 'down' }); first.press({ name: 'up' });
    expect([first.focused?.id, attention.attended, attention.state.phase]).toEqual(['b', 'b', 'attended']);
    // Put away (a lens opened, and closed again): the picker drawn again comes back to the row attended.
    expect(picker(attention).focused?.id).toBe('b');
    // The offer recomposed with it still there: kept; without it: let go.
    attention.offered(['c', 'b']);
    expect(attention.attended).toBe('b');
    attention.offered(['c']);
    expect(attention.attended).toBeUndefined();
    // A row taken lets it go, whatever is offered after.
    attention.offered(rows.map(r => r.id));
    picker(attention).press({ name: 'down' });
    attention.taken('b');
    expect([attention.attended, attention.state.phase]).toEqual([undefined, 'consequence-presented']);
    expect(picker(attention).focused?.id).toBe('a');
  });
  // A fight's move is sent by a request of its own (OR-11882).
  it('is let go by a fight\'s move as by any row taken', () => {
    const attention = new SessionAttention();
    for (const taken of [{ kind: 'perform', command: 'b' }, { kind: 'fight', choice: 'b' }]) {
      attention.offered(rows.map(r => r.id)); attention.send({ kind: 'attend', id: 'b' });
      expect(attention.attended).toBe('b');
      expect(SessionAttention.hosted(attention, taken)).toBeUndefined();
      expect(attention.attended).toBeUndefined();
    }
    attention.send({ kind: 'attend', id: 'b' });
    SessionAttention.hosted(attention, { kind: 'fight' });
    expect(attention.attended).toBe('b');
  });
});
