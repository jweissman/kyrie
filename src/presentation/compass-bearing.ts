// The compass's bearing, said as it opens the places lens (impatient-presser-v3-3, P110-P111: pressed twice at the ore
// bin, it had changed which rows stood and said nothing, and nothing said where to go; OR-10307): the way the aim goes
// on by, where one of the lens's ways is its next step (next: the act the aim continues by); else, an aim followed,
// that none of them is; else what it shows.
export class CompassBearing {
  static of(ways: readonly { choice: string; label: string }[], next: string | undefined, aimed?: boolean): string {
    const toward = ways.find(w => w.choice === next);
    if (toward) { return `The compass points your aim's way: ${toward.label}.`; }
    return aimed ? 'The compass shows the ways from here: none of them is your aim\'s next step.'
      : 'The compass shows the ways from here.';
  }
}
