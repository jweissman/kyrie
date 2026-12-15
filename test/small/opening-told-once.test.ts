import { describe, expect, it } from 'bun:test';
import { SessionFocus } from '../../src/session/session-focus';
import { Prologue, type Told } from '../../src/presentation/prologue';
import type { Campaign } from '../../src/campaign/campaign';

// A new game's opening told apart is put up once (OR-8569): told again over a frame asked again (a frame told twice),
// the page it is at stays; gone on from into the first place, it is not put up again by a frame asked before the first
// act (every surface earned, the frame told again), which had put the whole opening back up over the first place
// (test/follow-offered-browser at 1280: "Coming home" over the causeway, after its last page was gone on from).
const told: Told = { title: 'Coming home', beats: ['Your father went out on the road with the cart.',
  'The causeway runs on into the fen.'], on: Prologue.onward };
const campaign = {} as Campaign;
describe('the opening told apart', () => {
  it('stays at its page told again, and once gone on from is not put up again', () => {
    const f = new SessionFocus();
    f.open(told);
    expect(f.focus).toMatchObject({ kind: 'opening', page: 0 });
    f.command('focus:opening:1', campaign);
    f.open(told);
    expect(f.focus).toMatchObject({ kind: 'opening', page: 1 });
    f.command('focus:place', campaign);
    expect(f.focus.kind).toBe('place');
    f.open(told);
    expect(f.focus.kind).toBe('place');
  });
  it('kept in its opening and taken up again, opens on its page, and is not put up again once gone on from', () => {
    const f = new SessionFocus({ focus: { kind: 'opening', told, page: 1 } });
    f.open(told);
    expect(f.focus).toMatchObject({ kind: 'opening', page: 1 });
    f.command('focus:place', campaign);
    f.open(told);
    expect(f.focus.kind).toBe('place');
  });
});
