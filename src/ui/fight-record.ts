// The fight's telling as it has been shown, kept for the fight (OR-10180; narration is durable: AGENTS.md): each frame
// draws its exchanges again from the battle's events, and an exchange once drawn is never drawn otherwise after it.
// Where the events, told again, would say an exchange already shown in other words (a later blow grouped into it, a
// name called otherwise), the words shown stand, and only what came after them is added: the history the player saw
// grows at its end and is never rewritten (impatient-presser-v3-1, P17-P18: the round's log had seemed to lose a
// bite it had told). rewritten counts each time it held, for the specs to hold at none. What was shown is held on the
// battle itself, by a key no copy carries (as EventDelta holds a delta), so that it lives and goes with the fight.
type Exchange = { n: number; text: string; detail: string };
type Shown = { [FightRecord.key]?: readonly Exchange[] };
export class FightRecord {
  static readonly key: unique symbol = Symbol('kyrie.fight-record');
  static rewritten = 0;
  static kept<T extends Exchange>(battle: object, now: T[]): T[] {
    const was = ((battle as Shown)[this.key] ?? []) as readonly T[];
    const held = was.findIndex((e, i) => now[i]?.text !== e.text || now[i]?.detail !== e.detail) >= 0;
    const out = held ? [...was, ...now.slice(was.length).map((e, k) => ({ ...e, n: was.length + k }))] : now;
    if (held) { this.rewritten++; }
    Object.defineProperty(battle, this.key, { value: out, configurable: true, writable: true });
    return out;
  }
}
