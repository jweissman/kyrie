// What the player was told of each committed command, as told (OR-2501; narration is durable), by the command's turn
// in the campaign's history: each line of its exchange as the first frame told after it said it, a speech by whom, a
// speaker's turn at a time, and each turn of theirs asked for after it added in order to the command whose words it is
// the rest of. Kept once (a frame told again adds nothing, and a game taken up again tells nothing twice), never worked
// out again from the command's response. The session's own, kept in its save beside the focus and the conversation,
// and never the world's: a replay tells no frame, and reaches the same world.
export type Said = { kind: string; text: string; by?: string }[];
export class SaidRecord {
  private readonly by: Map<number, Said>;
  constructor(kept: readonly [number, Said][] = []) { this.by = new Map(structuredClone(kept)); }
  keep(turn: number, said: Said, more = false): void {
    if (turn < 0 || !said.length || (!more && this.by.has(turn))) { return; }
    this.by.set(turn, [...more ? this.by.get(turn) ?? [] : [], ...structuredClone(said)]);
  }
  at(turn: number): Said | undefined { return structuredClone(this.by.get(turn)); }
  // As a save keeps it; none where nothing was told.
  get kept(): [number, Said][] { return structuredClone([...this.by]); }
  // Taken back to a history of n commands: what was told of those undone goes with them.
  trim(n: number): void { for (const turn of [...this.by.keys()]) { if (turn >= n) { this.by.delete(turn); } } }
}
