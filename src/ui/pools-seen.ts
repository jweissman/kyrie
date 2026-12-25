import type { CombatEvent, Fighter } from '../model';
import { Pools, type Stands } from '../rules/pools';

type Kind = keyof Stands;
type Of = Pick<Fighter, 'id'> & Partial<Pick<Fighter, 'statuses'>>;
// What stood before anyone's hit points as a fight went (Pools), read from its events: what was laid, and what each
// blow spent. A guard is down again as its holder's turn comes round, so one who plays alone never chooses with theirs
// up: it is seen as the round is played (RoundBeats), or not at all.
export class PoolsSeen {
  static readonly kinds: readonly Kind[] = ['barrier', 'temporary'];
  private readonly now = new Map<string, Required<Stands>>();
  private read = 0;
  constructor(private readonly events: readonly CombatEvent[], fighters: readonly Of[]) {
    for (const f of fighters) { this.now.set(f.id, { barrier: 0, temporary: this.brought(f) }); }
  }
  // The temporary hit points one came into the fight with: what is left of them and all that was spent, where none were
  // laid in it before the first was.
  private brought(f: Of): number {
    let spent = 0;
    for (const e of this.events) {
      if (e.type === 'status' && e.target === f.id && e.laid?.temporary) { return spent; }
      if (e.type === 'damage' && e.target === f.id) { spent += e.modifiers?.kept?.temporary ?? 0; }
    }
    return spent + Pools.standing(f.statuses ?? [], 'temporary');
  }
  // How everyone stands once the events before this one have happened: those with something before their hit points.
  before(end: number): { stands?: Record<string, Stands> } {
    for (; this.read < end; this.read++) { this.take(this.events[this.read]!); }
    const up = [...this.now].flatMap(([id, s]) => {
      const some = PoolsSeen.kinds.filter(k => s[k] > 0).map(k => [k, s[k]]);
      return some.length ? [[id, Object.fromEntries(some) as Stands] as const] : [];
    });
    return up.length ? { stands: Object.fromEntries(up) } : {};
  }
  private take(e: CombatEvent) {
    // Whoever acts has their turn, and a guard they put up before it is down.
    const turn = e.type === 'action' ? e.command.actor : e.type === 'windup' || e.type === 'skip' ? e.actor : undefined;
    const theirs = turn && this.now.get(turn);
    if (theirs) { theirs.barrier = 0; }
    const on = 'target' in e ? this.now.get(e.target) : undefined;
    if (!on) { return; }
    for (const kind of PoolsSeen.kinds) {
      if (e.type === 'status') { on[kind] = Math.max(on[kind], e.laid?.[kind] ?? 0); }
      if (e.type === 'damage') { on[kind] = Math.max(0, on[kind] - (e.modifiers?.kept?.[kind] ?? 0)); }
    }
  }
}
