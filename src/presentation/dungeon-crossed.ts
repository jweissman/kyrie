import { Delta, type Module, type WorldDelta } from 'kyr-lang';
import type { CampaignEvent } from '../record';
import { Depth } from '../topology/depth';
import type { Toast } from './toasts';

// That the company has crossed into the dungeon proper, from one of its levels to another, or out of it, said where an
// act's other results are (OR-11134; the owner, 28 December: "it's not obvious where you really are, if you've found
// the dungeon proper"). Read from where the act, or a journey's first leg, set out and where it came to, by the
// record's own changes: once for a journey, whatever it went through.
export class DungeonCrossed {
  static of(module: Module, legs: readonly CampaignEvent[], changed: (e: CampaignEvent) => WorldDelta): Toast[] {
    const came = legs.flatMap(e => e.consequences ?? []).flatMap(c => c.kind === 'moved' ? [c.to] : []), to = came.at(-1);
    if (!to) { return []; }
    // Whoever came to the first of the places is the company; where it set out from is where they were.
    const went = legs.flatMap(e => [...Delta.named(changed(e), 'at')]);
    const who = went.find(c => c.sign === '+' && c.args[1] === came[0])?.args[0];
    const from = went.find(c => c.sign === '-' && c.args[0] === who)?.args[1];
    const text = from ? this.said(Depth.level(module, from), Depth.level(module, to)) : undefined;
    return text ? [{ id: 'ground', kind: 'ground', text, of: [] }] : [];
  }
  static said(from: number | undefined, to: number | undefined): string | undefined {
    return from === to ? undefined : !to ? 'Out of the dungeon' : !from ? `Into the dungeon, level ${to}`
      : `${to > from ? 'Down' : 'Up'} to level ${to}`;
  }
}
