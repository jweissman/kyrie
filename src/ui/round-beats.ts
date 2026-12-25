import type { CombatantRow, CombatScreen } from '../presentation/screen-types';
import { Words } from '../presentation/words';

// How each fighter stood, and how many exchanges had been told, when the company last chose.
export interface FightSeen { seen: number; hp: Readonly<Record<string, number>> }
type Exchange = CombatScreen['exchanges'][number];
// One beat of a round: an exchange, and how everyone stands once it has fallen.
export interface Beat extends Pick<Exchange, 'n' | 'actor' | 'struck' | 'missed' | 'stands'> {
  hp: Readonly<Record<string, number>>;
}

// A round seen blow by blow (the owner, 24 December: "it just needs a lot more energy"; OR-11158, DR-401): what came
// since the company last chose, one exchange at a time, and the fight's screen as it stood when each had fallen. The
// whole round had been drawn at once, every bar at its end and every line told, and a fight was a page that changed.
// Light, and without a clock, for every client: how long a beat lasts and how a blow looks are the client's.
export class RoundBeats {
  // The beats since: none for the first drawing of a fight (nothing was chosen yet), nor for a line nobody acted in.
  static of(combat: Pick<CombatScreen, 'exchanges' | 'foes' | 'allies'>, since?: FightSeen): Beat[] {
    if (!since) { return []; }
    const hp: Record<string, number> = Object.fromEntries([...combat.foes, ...combat.allies]
      .map(f => [f.id, since.hp[f.id] ?? f.hp]));
    return combat.exchanges.filter(e => e.n >= since.seen && (e.actor ?? e.struck?.length ?? e.missed?.length))
      .map(({ n, actor, struck, missed, stands }) => {
        for (const s of struck ?? []) { hp[s.id] = s.felled ? 0 : Math.max(1, (hp[s.id] ?? 0) - s.amount); }
        return { n, ...actor ? { actor } : {}, ...struck ? { struck } : {}, ...missed ? { missed } : {},
          ...stands ? { stands } : {}, hp: { ...hp } };
      });
  }
  // The fight's screen as it stood at a beat: told so far and no further, each bar where the blow left it, what stood
  // before it then (a guard up, and what is left of it), the one who acted acting; how it ended, what is coming and
  // whose turn follows are not said before their time.
  static at(combat: CombatScreen, beat: Beat): CombatScreen {
    const row = RoundBeats.row.bind(RoundBeats, beat);
    return { ...RoundBeats.without(combat, ['after', 'cost', 'coming', 'grind', 'halted']), outcome: null,
      ours: false, whose: RoundBeats.whose(combat, beat), foes: combat.foes.map(row),
      allies: combat.allies.map(row), exchanges: combat.exchanges.filter(e => e.n <= beat.n) };
  }
  private static row(beat: Beat, f: CombatantRow): CombatantRow {
    const hp = beat.hp[f.id] ?? f.hp;
    return { ...RoundBeats.without(f, ['yielded', 'intent', 'harm', 'barrier', 'temporary']), ...beat.stands?.[f.id],
      hp, down: hp <= 0, acting: f.id === beat.actor };
  }
  // What is not said yet, left out.
  private static without<T extends object, K extends keyof T>(from: T, names: readonly K[]): Omit<T, K> {
    const out = { ...from };
    for (const name of names) { delete out[name]; }
    return out;
  }
  private static whose(combat: CombatScreen, { actor }: Beat): string {
    const f = [...combat.foes, ...combat.allies].find(x => x.id === actor);
    return !f ? '' : f.id === combat.you ? 'You act' : `${Words.upper(f.name)} acts`;
  }
  // What a beat did to one: struck by how much and how hard, missed, or nothing.
  static on(beat: Beat, id: string): { amount: number; heavy?: boolean } | 'missed' | undefined {
    const hits = (beat.struck ?? []).filter(s => s.id === id);
    if (!hits.length) { return beat.missed?.includes(id) ? 'missed' : undefined; }
    return { amount: hits.reduce((n, s) => n + s.amount, 0), ...hits.some(s => s.heavy) ? { heavy: true } : {} };
  }
}
