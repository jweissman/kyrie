import { Attention, type AttentionEvent, type AttentionState } from '../presentation/attention';

// What the player attends to among what the session offers, held by the session for every client (OR-7613): the one
// machine of attention (Attention) stepped by the clients' events, never a client's own. A client that draws a row lit
// draws what this says (the terminal's picker: its cursor kept across a lens opened and put away, where it had kept
// its own), and tells it each move it makes. The menu's rows alone, no instrument: a soft commitment rests where it is.
export class SessionAttention {
  private s: AttentionState = Attention.start([]);
  private static readonly kind = { instrument: false };
  get state(): AttentionState { return this.s; }
  get attended(): string | undefined { return this.s.attended; }
  // What is offered now, by the rows' ids: what is still offered keeps the attention on it (Attention's recompose).
  offered(available: readonly string[]): void {
    if (available.length === this.s.available.length && available.every((id, i) => id === this.s.available[i])) {
      return;
    }
    this.s = Attention.step(this.s, { kind: 'recompose', available }, SessionAttention.kind);
  }
  send(e: AttentionEvent): void { this.s = Attention.step(this.s, e, SessionAttention.kind); }
  // A client's cursor come to a row (bound for a client to tell: the terminal's picker, Menu.attend).
  attend(id: string): void { this.send({ kind: 'attend', id }); }
  // A row taken: committed, and answered by whatever is offered next; one the offer does not hold (a command typed)
  // lets the attention go all the same, as an act done does.
  taken(id: string): void {
    this.send({ kind: 'commit', id });
    this.s = this.s.phase === 'committed' ? Attention.step(this.s, { kind: 'answered', available: this.s.available },
      SessionAttention.kind) : Attention.start(this.s.available);
  }
}
