import type { Battle } from '../battle';
import { Content } from '../content';
import type { Command, CompanyOrder } from '../model';
import { DreamBook } from './dream-book';
import { CombatModel } from './combat-model';
import { CombatTelling } from './combat-telling';
import { RehearsalRows, type RehearsalView } from '../presentation/rehearsal-view';

// A mirror bout owns all its creatures, equipment, clocks and random draws. The campaign only lends the opening cast.
export class CompanyRehearsal {
  private mode: 'paused' | 'playing' | 'orders' | 'direct' = 'paused';
  private revision = 0;
  private lines: string[] = [];
  constructor(private readonly battle: Battle, private readonly rights: Set<string>, private order: CompanyOrder,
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
  private choices() {
    return this.rights.has(this.battle.acting) && this.battle.playerControls(this.battle.acting)
      ? this.battle.legalCommands() : [];
  }
  private rows() {
    const r = RehearsalRows, b = this.battle;
    if (b.view.outcome) { return [r.row('again', 'Try this opponent again'), r.row('memories', 'Choose another opponent')]; }
    if (this.mode === 'orders') { return [...r.orders(), r.row('pause', 'Keep this order')]; }
    if (this.mode === 'direct') {
      const all = this.choices(), names = new Map(b.view.combatants.map(f => [f.id, f.name]));
      return [...all.map((c, i) => r.row(`act-${i}`, Content.ability(c.ability)?.name ?? c.ability.replaceAll('_', ' '),
        names.get(c.target))), r.row('next', 'Let them decide')];
    }
    return this.mode === 'playing' ? [r.row('pause', 'Pause the rehearsal'), r.row('orders', 'Company orders')]
      : [r.row('play', 'Watch them fight'), this.choices().length
        ? r.row('direct', `Direct ${b.view.combatants.find(f => f.id === b.acting)!.name}`)
        : r.row('next', 'Watch one action'), r.row('orders', 'Company orders')];
  }
  take(move: string, revision: number): RehearsalView {
    if (revision !== this.revision || !(move === 'pulse' && this.mode === 'playing'
      || this.rows().some(c => c.id === `trial:${move}`))) { return this.show(); }
    if (move === 'pulse' || move === 'next' || move.startsWith('act-')) {
      this.step(move.startsWith('act-') ? this.choices()[Number(move.slice(4))] : undefined);
      if (this.mode === 'direct') { this.mode = 'paused'; }
    } else if (move === 'strike' || move === 'hold') { this.order = move; this.mode = 'paused'; }
    else if (move === 'direct' || move === 'orders') { this.mode = move; }
    else { this.mode = move === 'play' ? 'playing' : 'paused'; }
    this.revision++;
    return this.show();
  }
  private step(command?: Command) {
    const b = this.battle, at = b.record.length;
    if (!b.acting) { return; }
    b.step(command ?? b.chosen(this.order));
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
      running: !outcome && this.mode === 'playing', ...outcome ? { outcome, costs: CombatModel.cost(this.battle.record, b) } : {},
      ...this.mode === 'direct' ? { list: rows.length - 1 } : {} };
  }
}
