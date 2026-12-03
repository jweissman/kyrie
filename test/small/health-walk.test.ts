import { describe, expect, it } from 'bun:test';
import { HealthWalk } from '../../src/frame/health-walk';
import { MenuModel } from '../../src/frame/menu-model';
import type { Frame } from '../../src/creation/protocol';

// The deployed site's health walk (health.html; pages.yml's smoke), played headlessly through the worker's own host
// (OR-7100): every deploy since the card table's four (OR-6160) had said "nothing left to do after 5 acts", the walk
// having come to Levan's store, whose ways were all journeys (travel:), which it passed over. Its rule, on rows alone:
// a journey is an act, asked as the page asks it (MenuModel.request). The walk itself on s0 is test/health-walk.
const rows = (...commands: string[]) => ({ question: { place: { rows: commands.map(command =>
  ({ id: command, label: command, command })) } } }) as unknown as Frame;

describe('the health walk', () => {
  it('takes a journey for an act, as the page does, and no view, turn of the focus (a talk begun) or aim', () => {
    const shop = rows('travel:region__s1_shrine', 'travel:region__s1_taproom', 'focus:page:1', 'view:character');
    expect(HealthWalk.acts(shop)).toEqual(['travel:region__s1_shrine', 'travel:region__s1_taproom']);
    expect(HealthWalk.acts(rows('focus:page:1', 'follow:t1', 'view:map', 'talk_to(region__s1_traveller)'))).toEqual([]);
  });
  it('asks the engine for a row as the page asks it', () => {
    expect(MenuModel.request('travel:x')).toEqual({ kind: 'travel', destination: 'x' });
    expect(MenuModel.request(MenuModel.unbind)).toEqual({ kind: 'unbind' });
    expect(MenuModel.request('go(a,b)', { again: true })).toEqual({ kind: 'perform', command: 'go(a,b)', hand: true,
      again: true });
  });
});
