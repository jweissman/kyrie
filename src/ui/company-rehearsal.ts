import type { Battle } from '../battle';
import type { CompanyOrder } from '../model';
import { DreamBook } from './dream-book';
import { CombatModel } from './combat-model';
import { CombatTelling } from './combat-telling';
import { RehearsalRows, type RehearsalView } from '../presentation/rehearsal-view';

// A mirror bout owns all its creatures, equipment, clocks and random draws. The campaign only lends the opening cast.
// Its order is chosen before it, and no command is given in it (OR-11600): it is watched, stopped or begun again.
export class CompanyRehearsal {
  private playing = false;
  private revision = 0;
  private lines: string[] = [];
  constructor(private readonly battle: Battle, private readonly order: CompanyOrder,
    private readonly opening: { bout: number; foe: { id: string; name: string }; rank: number }) {}
  get bout() { return this.opening.bout; }
  finish(learn: (id: string, battle: Battle) => boolean) {
    return !!this.battle.view.outcome && !this.withdrew && learn(this.opening.foe.id, this.battle);
  }
  get withdrew(): boolean {
    const end = this.battle.record.findLast(e => e.type === 'end');
    return end?.type === 'end' && end.outcome === 'escaped' && end.fled?.team !== 'goblins';
  }
  close() { this.battle.close(); }
  private rows() {
    const r = RehearsalRows;
    if (this.battle.view.outcome) {
      return [r.row('again', 'Try this opponent again'), r.row('memories', 'Choose another opponent')];
    }
    return this.playing ? [r.row('pause', 'Pause the rehearsal')]
      : [r.row('play', 'Watch them fight'), r.row('next', 'Watch one action'),
        r.row('again', 'Begin again', 'under either order')];
  }
  take(move: string, revision: number): RehearsalView {
    if (revision !== this.revision || !(move === 'pulse' && this.playing
      || this.rows().some(c => c.id === `trial:${move}`))) { return this.show(); }
    if (move === 'pulse' || move === 'next') { this.step(); } else { this.playing = move === 'play'; }
    this.revision++;
    return this.show();
  }
  private step() {
    const b = this.battle, at = b.record.length;
    if (!b.acting) { return; }
    b.step(b.chosen(this.order));
    this.lines = this.lines.concat(CombatTelling.since(b.events, at, b.view).map(t => t.text)).slice(-3);
  }
  show(): RehearsalView {
    const b = this.battle.view, clock = b.clock!, rows = this.rows();
    const fighters = b.combatants.map(f => {
      const meter = clock.fighters.find(m => m.id === f.id);
      return { id: f.id, name: f.name, ours: f.team === 'fighters', hp: f.hp, maxHp: f.maxHp,
        points: meter?.points ?? 0, role: meter?.role ?? '' };
    });
    const outcome = b.outcome === 'fighters' ? 'The company won.' : b.outcome === 'goblins' ? this.opening.foe.name + ' won.'
      : b.outcome ? 'The bout ended.' : undefined;
    const foresight = DreamBook.foresight(b, this.opening.rank);
    return { kind: 'bout', opponent: this.opening.foe.name, bout: this.bout, revision: this.revision, title: this.opening.foe.name,
      ...foresight ? { foresight } : {}, order: this.order,
      tick: clock.tick, full: clock.full, actor: b.actor, fighters, lines: this.lines.slice(), rows,
      running: !outcome && this.playing,
      ...outcome ? { outcome, costs: CombatModel.cost(this.battle.record, b) } : {} };
  }
}
