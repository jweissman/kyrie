import type { Arena, Messenger } from './arena-types';

// The same arenas as the king's messenger walks them (DR-689): from before the throne, with nothing on them that would
// hurt, no letters but the five, and the one gate shut that it ends at.
export class ArenaMessenger {
  // What the page is opened with for it, where the kind of an arena would be.
  static readonly kind = 'the-kings-messenger';
  static readonly named = 'The king\'s messenger';
  static of(arenas: readonly Arena[], game: Messenger): Arena[] {
    return arenas.map(arena => {
      const { errands = [], spawns = [] } = arena, lives = new Set(errands.filter(e => e.within).map(e => e.id));
      return { ...arena, ...this.begins(arena, game), rats: 0, errands: errands.filter(e => lives.has(e.id)),
        spawns: spawns.map(way => game.ends.place === arena.kind && game.ends.way === way.id
          ? { id: way.id, at: way.at, facing: way.facing, shut: 'barred', told: { title: game.ends.title, says: game.ends.says } }
          : way) };
    });
  }
  // Before whoever has the first letter, and facing them.
  private static begins({ kind, people = [] }: Arena, { begins }: Messenger): Partial<Arena> {
    const before = begins.place === kind && people.find(p => p.id === begins.before);
    if (!before) { return {}; }
    const { at: [x, y], facing } = before, turn = facing * Math.PI / 2;
    return { start: { at: [x + 2.6 * Math.cos(turn), y + 2.6 * Math.sin(turn)], facing: (facing + 2) % 4 } };
  }
}
