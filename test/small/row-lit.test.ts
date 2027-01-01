import { describe, expect, it } from 'bun:test';
import type { Choice } from '../../src/presentation/choice-list';
import type { PlaceAsked } from '../../src/frame/place-question';
import { RowLit } from '../../src/frame/row-lit';
import { MenuTree } from '../../src/frame/menu-tree';
import { TerminalPlace } from '../../src/cli/terminal-place';
import { ZxPlay } from '../../web/reader/spectrum/zx-play';
import type { Frame } from '../../src/creation/protocol';
import { Tiny } from '../support/tiny';

// The row lit as a page of the place comes, which is what Enter takes (RowLit, OR-12832), the engine's for every
// client: the light and the gold had pointed different ways, the light had come to rest on undoing what was just done,
// and on the act that could kill while a safe one stood under it (impatient-presser-v3-8, P21, P34, P38, P47, P112).
type Aspect = 'undertaking' | 'danger';
const row = (id: string, more: Partial<Choice> = {}): Choice => ({ id, label: id, tone: 'way', command: `go(${id})`, ...more });
const asked = (rows: Choice[], marks: Record<string, Aspect> = {}): PlaceAsked => ({ rows, promoted: rows.length,
  page: { at: 0, of: 1 }, controls: [], marks: Object.fromEntries(Object.entries(marks).map(([id, a]) =>
    [id, [{ witnesses: [{ aspects: [a] }] }]])) as unknown as PlaceAsked['marks'] });
const lit = (rows: Choice[], marks: Record<string, Aspect> = {}) => RowLit.on(asked(rows, marks))!.lit;
describe('the row lit as a page of the place comes', () => {
  it('is the gold, wherever on the page it stands, a page turned to for it last', () => {
    expect(lit([row('town'), row('stair'), row('place:back')], { 'place:back': 'undertaking' })).toBe('place:back');
    const more = row('more', { command: 'focus:page:1' });
    expect(lit([row('town'), more, row('stair')], { more: 'undertaking', stair: 'undertaking' })).toBe('stair');
    expect(lit([row('town'), more], { more: 'undertaking' })).toBe('more');
  });
  it('is no danger while a row that is none is there', () => {
    expect(lit([row('attack', { risk: true }), row('drop', { grave: 'There is no way back.' }), row('eels'), row('back')],
      { eels: 'danger' })).toBe('back');
    expect(lit([row('attack', { risk: true }), row('eels')], { eels: 'danger' })).toBe('attack');
  });
  it('is nothing spent or shut while another is open', () => {
    expect(lit([row('brother', { spent: true }), row('bell', { disabled: 'not now' }), row('mine')])).toBe('mine');
    expect(lit([row('brother', { spent: true })])).toBe('brother');
    expect(RowLit.on(asked([]))!.lit).toBeUndefined();
  });
  it('is the one the Spectrum lights and the terminal\'s cursor stands on', () => {
    const page = RowLit.on(asked([row('town'), row('stair')], { stair: 'undertaking' }))!;
    expect(ZxPlay.lit(page.rows, { focus: { kind: 'place' }, place: page })).toBe(1);
    expect(ZxPlay.lit(page.rows, { focus: { kind: 'place' }, place: page, armed: { command: 'go(town)' } as never })).toBe(0);
    expect(TerminalPlace.lit(page, page.rows.map(r => ({ id: r.command!, name: r.label, time: 0 })) as never)).toBe('go(stair)');
  });
});

// Putting a thing back as it was is done with once the company has itself put it so (Spent.undoes).
const race = `
  Place race "the mill-race" is room outdoors.
  Place bank "the bank" is room outdoors.
  Passage path "the path" is path between race and bank.
  Thing gate "the sluice-gate" at race {
    State down "The gate is down.". State up "The gate is up.".
    Change raise "Swing the sluice-gate up" from down to up.
    Change lower "Swing the sluice-gate back" from up to down.
  }
  Observe rung at bank as fixture when true "Reeds.".
  Company party "You" of 1 at race.
  Goal false.`;
describe('undoing what was just done', () => {
  const frame = (t: Tiny) => MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame, t.session.focus);
  it('is drawn spent, and neither led nor lit', async () => {
    const t = await Tiny.start(race, { horizon: ['probing'], unread: true });
    await t.play('Swing the sluice-gate up');
    expect(t.glance.acts.map(a => a.label)).toEqual(['To the bank']);
    expect(t.glance.spent).toContain('change_thing(t__gate_lower)');
    const place = frame(t).question.place!;
    expect(place.rows.find(r => r.id === place.lit)?.label).toBe('To the bank');
  });
});
