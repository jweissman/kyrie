// The compass's bearing, said as it opens the places lens only where the aim goes on by one of its ways (next: the act
// the aim continues by): pressed twice at the ore bin, it had changed which rows stood and said nothing of where to go
// (impatient-presser-v3-3, P110-P111; OR-10307). Otherwise nothing: the ways beneath say themselves, and "The compass
// shows the ways from here" was a label read out as if it were told, underground too (the owner, 28 December).
export class CompassBearing {
  static of(ways: readonly { choice: string; label: string }[], next: string | undefined): string | undefined {
    const toward = ways.find(w => w.choice === next);
    return toward && `The compass points your aim's way: ${toward.label}.`;
  }
}
