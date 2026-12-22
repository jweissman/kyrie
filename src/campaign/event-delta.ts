import { Delta, WorldChange, type WorldDelta } from 'kyr-lang';

// What one event of the history changed in the world (CampaignEvent.changes, an NPC's decision's), as values
// (OR-9505). The record keeps the changes as the history's durable text (Delta.lines), written once where the change
// is made (written), with the delta it was written from held beside it: every reader within the engine and the player
// reads the delta (of), never the text. Only a history restored (a game kept and taken up again, a checkpoint put
// back) has text with no delta beside it, read back once (WorldChange.delta), at that boundary, and held thereafter.
// The delta is held on the text itself, by a key no copy, save or JSON carries (as a journey's leg is marked:
// JourneyLeg), so that no memo outside the caches' registry holds it (test/small/memo-census).
type Held = readonly string[] & { [EventDelta.key]?: WorldDelta };
export class EventDelta {
  static readonly key: unique symbol = Symbol('kyrie.event-delta');
  // How many histories' changes were read back from their text: the persistence boundary's work, which a command
  // played live never does (test/small/event-delta).
  static restored = 0;
  // The durable text of a delta, with the delta held beside it.
  static written(delta: WorldDelta): string[] {
    const lines = Delta.lines(delta);
    if (lines.length) { this.hold(lines, delta); }
    return lines;
  }
  static of(event: { readonly changes?: readonly string[]; readonly installed?: readonly string[] }): WorldDelta {
    const facts = this.facts(event.changes), { installed } = event;
    return installed?.length ? { ...facts, installed } : facts;
  }
  private static facts(lines?: readonly string[]): WorldDelta {
    if (!lines?.length) { return Delta.none; }
    let delta = (lines as Held)[this.key];
    if (!delta) { delta = WorldChange.delta(lines); this.hold(lines, delta); this.restored++; }
    return delta;
  }
  // A copy of an event to keep (the record's own: CommandRecord.append), its delta and its NPCs'
  // decisions' carried with it: a copy within the engine is not a history restored.
  static copied<T extends { changes: string[]; npc?: { changes?: string[] }[] }>(event: T): T {
    const copy = structuredClone(event);
    this.carry(event.changes, copy.changes);
    event.npc?.forEach((d, i) => { this.carry(d.changes, copy.npc?.[i]?.changes); });
    return copy;
  }
  private static carry(from: readonly string[] | undefined, to: readonly string[] | undefined) {
    const delta = from && (from as Held)[this.key];
    if (delta && to) { this.hold(to, delta); }
  }
  private static hold(lines: readonly string[], delta: WorldDelta) {
    if (Object.isExtensible(lines)) { Object.defineProperty(lines, this.key, { value: delta, configurable: true }); }
  }
  // The changes of one command made in parts (its act, what was learned by it, its flight from a fight), one after
  // another, as one record.
  static joined(...parts: readonly WorldDelta[]): string[] { return this.written(Delta.joined(...parts)); }
}
