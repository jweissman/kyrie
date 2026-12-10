import { useEffect, useRef, useState } from 'react';
import type { Held } from '../../../src/presentation/press';
import { Typography } from '../../../src/presentation/typography';
import { ChoiceRow } from '../stage/choice-row';
import { HeldPress } from '../held-press';

// Setting out, the making's last row, held long (the engine's made press, OR-2228: the owner, 28 November, evening,
// "one final celebratory 'ultralong' press for 3-5 seconds or so to finalize our character"): the fill crosses the row
// over the whole hold, so that how far it has come is seen throughout; let go early, it runs back and nothing is made.
// Held to its end, the life is made: the row stays full and taken, the name over it comes forward (no light crosses it:
// the owner, 29 November, "No wavey lights/spotlights/etc"; OR-2510), and a moment after, the life sets out (SetOut.moment). A press arms it, and a second press while armed takes it, for
// one who cannot hold (as ReadTwice's second press). It is the engine's choice, taken as the engine says it is taken.
export class SetOut {
  // How long the made life is shown before it sets out, in milliseconds.
  static readonly moment = 900;
  static View({ name, made, go }: { name: string; made?: { press: Held; how: string }; go: () => void }) {
    const [armed, arm] = useState(false), [done, celebrate] = useState(false), timer = useRef(0);
    useEffect(() => () => window.clearTimeout(timer.current), []);
    const make = () => {
      if (done) { return; }
      celebrate(true);
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      timer.current = window.setTimeout(go, still ? 0 : SetOut.moment);
    };
    const pressed = HeldPress.use(made?.press, { read: () => { if (armed) { make(); } else { arm(true); } }, take: make });
    return <ChoiceRow.Button className="composed-row set-out" data={{ option: 'set-out' }} label={Typography.curl(name)}
        aside={armed && !done ? 'Hold it, or press again' : ''} number={1} plain={done ? 'chosen' : 'neutral'}
        own={{ 'data-nav': true, 'data-considered': true, ...pressed, ...done ? { 'data-made': true, 'aria-busy': true } : {} }} />;
  }
}
