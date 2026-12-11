// The lifecycle of attention and commitment (the owner, 2 December, the grammar of the interface §3,
// after the sky "begins zooming toward an object and then immediately returns to the full view"; OR-7180): one state
// machine for every way a player meets the possibilities offered, the menu's rows and an instrument's figures alike, so
// that a hover, a soft commitment and a commitment are the same semantic operations whichever way they come (§2:
// "Hovering over, selecting or committing to an object in the instrument must correspond to the same semantic operation
// as doing so through the menu").
//
// What it holds is semantic: what is offered (the engine's rows, by id), what the player attends to (the last
// meaningful object of attention, which the encyclopedia's note follows), what is softly committed (read), what an
// instrument shows in its focused representation (the sky drawn up to a sign), and what is committed. A client owns
// only how far an animation has gone, and tells the machine when it has arrived; it never changes what is attended.
// The rules, each a sentence of the owner's:
// - an animation finishing never changes what is attended (arrived moves transitioning to focused, for that id alone);
// - a note appearing, a resize, an interrupted animation, the pointer leaving, a narration: no change at all;
// - an update to the actions keeps a focus that is still offered (recompose drops only what is gone);
// - a narration never cuts off the consequence being presented (only the player, or its settling, ends it);
// - focus is let go only deliberately (return), by a commitment's answer, or because its object is no longer offered;
//   a page's own event may move focus only to follow the player's attention (dwell), never away from it.
// Knows no setting, no page and no time: the page sends its events, and draws what the state says.
export type Phase = 'available' | 'attended' | 'soft-committed' | 'transitioning' | 'focused' | 'sustained'
  | 'committed' | 'consequence-presented' | 'next-available';
export interface AttentionState {
  phase: Phase;
  // The engine's offer, by id: the rows of the page and the figures of its instrument are the same ids.
  available: readonly string[];
  attended?: string;
  soft?: string;
  // The object an instrument shows focused (drawn up), from the moment it begins to go there.
  focus?: string;
  committed?: string;
}
// The player's own events: a hover, the keys' focus or a touch going down (attend); a press that reads (soft-commit);
// a press or hold that takes (commit); All twelve, Escape or a touch on the open sky (return); the pointer gone from
// the rows or the instrument (leave).
export type PlayerEvent = { kind: 'attend'; id: string } | { kind: 'soft-commit'; id: string }
  | { kind: 'commit'; id: string } | { kind: 'return' } | { kind: 'leave' };
// The page's own: attention rested on a row long enough to draw its object up (dwell); an animation to a focus done
// (arrived); a focus held a while (held); an animation interrupted, the window resized, a note drawn; and the
// consequence presented long enough (settled). And the engine's: its offer recomposed, its answer to a commitment
// (answered, with the next offer), a commitment let go unanswered (released), a narration told.
export type PageEvent = { kind: 'dwell'; id: string } | { kind: 'arrived'; id: string } | { kind: 'held'; id: string }
  | { kind: 'interrupted' } | { kind: 'resize' } | { kind: 'note' } | { kind: 'settled' }
  | { kind: 'recompose'; available: readonly string[] } | { kind: 'answered'; available: readonly string[] }
  | { kind: 'released' } | { kind: 'narration' };
export type AttentionEvent = PlayerEvent | PageEvent;
// instrument: whether attention goes on into a focused representation (the sky's lens); without one (the menu's rows
// alone) a soft commitment rests at soft-committed and a dwell is nothing.
export interface AttentionKind { instrument: boolean }
export class Attention {
  static readonly player = new Set<AttentionEvent['kind']>(['attend', 'soft-commit', 'commit', 'return', 'leave']);
  // The phases in which an instrument shows its focus.
  static readonly focusing = new Set<Phase>(['transitioning', 'focused', 'sustained']);
  // A page as it comes: what is offered, and what is lit as it comes (the choice already made, or the first), which is
  // the note's subject but no attention the player has paid.
  static start(available: readonly string[], lit?: string): AttentionState {
    return { phase: 'available', available: [...available], ...lit && available.includes(lit) ? { attended: lit } : {} };
  }
  static isPlayer(e: AttentionEvent): e is PlayerEvent { return Attention.player.has(e.kind); }
  // What the instrument shows drawn up now, if anything.
  static shown(s: AttentionState): string | undefined {
    return Attention.focusing.has(s.phase) || (s.phase === 'committed' && s.focus) ? s.focus : undefined;
  }
  static step(s: AttentionState, e: AttentionEvent, kind: AttentionKind): AttentionState {
    if (e.kind === 'recompose') { return Attention.recompose(s, e.available); }
    if (s.phase === 'committed') { return Attention.awaiting(s, e); }
    switch (e.kind) {
      case 'attend': return Attention.attend(s, e.id);
      case 'soft-commit': return Attention.soft(s, e.id, kind);
      case 'commit': return s.available.includes(e.id) ? { ...s, phase: 'committed', attended: e.id, committed: e.id } : s;
      case 'return': return Attention.returned(s);
      case 'dwell': return Attention.dwell(s, e.id, kind);
      case 'arrived': return s.phase === 'transitioning' && s.focus === e.id ? { ...s, phase: 'focused' } : s;
      case 'held': return s.phase === 'focused' && s.focus === e.id ? { ...s, phase: 'sustained' } : s;
      case 'settled': return s.phase === 'consequence-presented' ? { ...s, phase: 'next-available' } : s;
      default: return s;
    }
  }
  // Attention moved to another of what is offered. Where an instrument is focused, it stays on what it shows until the
  // attention rests (dwell) or is pressed (soft-commit): passing over the rows does not swing the sky.
  private static attend(s: AttentionState, id: string): AttentionState {
    if (!s.available.includes(id)) { return s; }
    if (Attention.focusing.has(s.phase)) { return s.attended === id ? s : Attention.without({ ...s, attended: id }, 'soft'); }
    const kept = s.soft === id ? s : Attention.without(s, 'soft');
    return s.phase === 'attended' && s.attended === id ? s : { ...kept, phase: 'attended', attended: id };
  }
  private static soft(s: AttentionState, id: string, kind: AttentionKind): AttentionState {
    if (!s.available.includes(id)) { return s; }
    if (!kind.instrument) { return { ...s, phase: 'soft-committed', attended: id, soft: id }; }
    if (s.focus === id && Attention.focusing.has(s.phase)) { return { ...s, attended: id, soft: id }; }
    return { ...s, phase: 'transitioning', attended: id, soft: id, focus: id };
  }
  // Attention rested on what it attends: the instrument goes there, and only there.
  private static dwell(s: AttentionState, id: string, kind: AttentionKind): AttentionState {
    if (!kind.instrument || s.attended !== id) { return s; }
    if (!['attended', 'soft-committed', 'transitioning', 'focused', 'sustained'].includes(s.phase)) { return s; }
    if (s.focus === id && Attention.focusing.has(s.phase)) { return s; }
    return { ...s, phase: 'transitioning', focus: id };
  }
  // Back to the overview, deliberately: the attention (and its note) kept, the focus let go.
  private static returned(s: AttentionState): AttentionState {
    if (!Attention.focusing.has(s.phase) && s.phase !== 'soft-committed') { return s; }
    const out = Attention.without(Attention.without(s, 'focus'), 'soft');
    return { ...out, phase: out.attended ? 'attended' : 'available' };
  }
  // Committed: nothing else is taken until the engine answers (or the page lets the commitment go unanswered).
  private static awaiting(s: AttentionState, e: AttentionEvent): AttentionState {
    if (e.kind === 'answered') { return { phase: 'consequence-presented', available: [...e.available] }; }
    if (e.kind !== 'released') { return s; }
    const out = Attention.without(s, 'committed');
    return { ...out, phase: Attention.shown(s) ? 'focused' : out.attended ? 'attended' : 'available' };
  }
  // The offer changed: what is still offered is kept, attention, focus and all; what is gone is let go.
  private static recompose(s: AttentionState, available: readonly string[]): AttentionState {
    let out: AttentionState = { ...s, available: [...available] };
    for (const k of ['attended', 'soft', 'focus'] as const) {
      if (out[k] !== undefined && !available.includes(out[k])) { out = Attention.without(out, k); }
    }
    if (Attention.focusing.has(out.phase) && !out.focus) { out = { ...out, phase: out.attended ? 'attended' : 'available' }; }
    if (out.phase === 'soft-committed' && !out.soft) { out = { ...out, phase: out.attended ? 'attended' : 'available' }; }
    if (out.phase === 'attended' && !out.attended) { out = { ...out, phase: 'available' }; }
    return out;
  }
  private static without(s: AttentionState, k: 'attended' | 'soft' | 'focus' | 'committed'): AttentionState {
    if (s[k] === undefined) { return s; }
    const out = { ...s };
    delete out[k];
    return out;
  }
}
