import { Delta, type Changed, type WorldDelta } from './world-delta';

// One line of a world's changes (World.changes: WorldDiff's lines, the event's record), read as what it is: a fact
// or a measure come (+) or gone (-), its relation's name, its arguments and, for a measure, its value
// ("+ knows(party, adit__seam__wonder)", "- carried(region__member_party_1) = 12"). The lines are kept as written,
// durable with the history (the story keeps what was so); this is the one reading of them, so that no reader parses
// them with a pattern of its own (OR-5201: a stringified change read back by its words). An argument with ", " in it
// would be two, as WorldDiff says of its own lines: ids hold none. Since OR-9505 a command carries its changes as
// values (WorldDelta), and these lines are read back only at the boundaries: a history restored, and the diagnostics.
export interface ChangeLine { sign: '+' | '-'; name: string; args: string[]; value?: string }
export class WorldChange {
  private static readonly line = /^([+-]) ([A-Za-z_][\w]*)\((.*)\)(?: = (.*))?$/;
  static read(line: string): ChangeLine | undefined {
    const m = WorldChange.line.exec(line);
    if (!m) { return undefined; }
    return { sign: m[1] as '+' | '-', name: m[2]!, args: m[3] ? m[3].split(', ') : [],
      ...m[4] !== undefined ? { value: m[4] } : {} };
  }
  // The facts of one relation come (or gone) among the lines, each by its arguments.
  static of(lines: readonly string[], name: string, sign: '+' | '-' = '+'): string[][] {
    return lines.flatMap(l => {
      const c = l.startsWith(`${sign} ${name}(`) ? WorldChange.read(l) : undefined;
      return c && c.name === name ? [c.args] : [];
    });
  }
  // A history's changes read back from its words, where a history is restored (a game kept and taken up again):
  // the persistence boundary's one reading (EventDelta), never a reader's within the engine (OR-9505).
  static delta(lines: readonly string[]): WorldDelta {
    return Delta.made(lines.flatMap(line => {
      const c = WorldChange.read(line);
      return c ? [{ sign: c.sign, name: c.name, args: c.args,
        ...c.value === undefined ? {} : { value: Number(c.value) } } satisfies Changed] : [];
    }));
  }
}
