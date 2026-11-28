import { useEffect, useState } from 'react';
import type { Held } from '../../../src/presentation/press';
import { Typography } from '../../../src/presentation/typography';
import { ChoiceRow } from '../stage/choice-row';
import { HeldPress } from '../held-press';

// The row that takes what is read (OR-1975): at the foot of the open card, its page in the book, the sign's entry, in
// the engine's words for it (Press.take: "Be born of this people") beside the name of what it takes. Held, as the
// choice's own row is, its fill drawn while it is held; or pressed twice, for one who cannot hold (an assistive
// technology's activation, a key pressed and let up): a first press arms it, and says so, and a second takes it.
// It is no control of the page's own: it is the engine's choice, taken as the engine says it is taken.
export class TakeRow {
  static View({ press, id, name, take }: { press: Held; id: string; name: string; take: (id: string) => void }) {
    const [armed, arm] = useState(false);
    useEffect(() => { arm(false); }, [id]);
    const pressed = HeldPress.use(press, { read: () => { if (armed) { take(id); } else { arm(true); } },
      take: () => take(id) }, true);
    return <ChoiceRow.Button className="take-row" data={{ action: 'take', take: id }} label={Typography.curl(press.take)}
      aside={armed ? 'Hold it, or press again' : Typography.curl(name)} plain="neutral"
      own={{ 'data-nav': true, ...pressed, ...armed ? { 'data-armed': true } : {} }} />;
  }
}
