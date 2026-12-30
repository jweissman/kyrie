import { ActionIdentities, type ActionIdentity } from 'kyr-lang';
import type { CampaignEvent } from '../../src/record/command-event';

// An act as it was taken: which (by its identity, whatever name its installation stores it by), as the record says it,
// and what each of its parameters was.
export interface TakenAct { identity: ActionIdentity; said: string; given: Readonly<Record<string, string>> }

// What a life came to, read off its record: the places it stood in, each act it took of what, each fact it learnt, and
// whatever its acts were done to.
export class PlayedLife {
  readonly places = new Set<string>();
  readonly learnt = new Set<string>();
  readonly touched = new Set<string>();
  readonly acts = new Map<string, TakenAct>();
  constructor(history: readonly CampaignEvent[], readonly player: string, start: string) {
    this.places.add(start);
    for (const e of history) { this.act(e); for (const c of e.changes) { this.change(c); } }
  }
  // Something the engine did of itself (a thing taken up between two acts) is no act, and has no identity.
  private act({ act, action, resolution }: CampaignEvent): void {
    if (!act) { return; }
    const given = resolution?.bindings ?? {};
    this.acts.set(`${ActionIdentities.key(act)} ${action}`, { identity: act, said: action, given });
    for (const thing of Object.values(given)) { this.touched.add(thing); }
  }
  private change(said: string): void {
    const [, name, who, what] = /^\+ (at|knows|state)\(([^,]+), ([^)]+)\)$/.exec(said) ?? [];
    if (name === 'state') { this.touched.add(who!); }
    if (who !== this.player) { return; }
    if (name === 'at') { this.places.add(what!); } else if (name === 'knows') { this.learnt.add(what!); }
  }
}
