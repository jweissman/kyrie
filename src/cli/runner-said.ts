import type { Screen } from '../presentation/screen-types';
import type { Continuance } from '../presentation/aim-continuity';
import type { PlaySession } from '../session/play-session';
import { Obituary } from '../narrative/obituary';
import { Typography } from '../presentation/typography';
import type { Said } from './runner';

// What the runner says on a turn of the company and its aims, beside the offer (Runner.said): the aims held, how the
// one followed goes on, who goes with the one who plays, and the story's end.
export class RunnerSaid {
  // And what the company asked after, beside them (Undertakings): each with who told it, and followed by its id as an
  // aim is. An aim of what it was only told unasked is on neither page.
  static aims(screen: Screen): Pick<Said, 'aims' | 'askedAfter'> {
    const aims = screen.aims?.filter(a => !a.unasked) ?? [];
    return { ...aims.length ? { aims: aims.map(a => ({ id: a.id, text: Typography.plain(a.text),
      ...a.story ? { story: a.story.title } : {}, ...a.followed ? { followed: true as const } : {} })) } : {},
    ...screen.askedAfter
      ? { askedAfter: screen.askedAfter.map(a => ({ id: a.id, text: Typography.plain(a.told) })) } : {} };
  }
  static going(c: Continuance): NonNullable<Said['going']> {
    return { kind: c.kind, ...'witness' in c ? { act: c.witness } : {}, ...c.said ? { said: c.said } : {} };
  }
  static company(screen: Screen): Pick<Said, 'company' | 'you' | 'bonds'> {
    const [you, ...rest] = (screen.party ?? []).map(m => `${m.name}, ${m.line}, ${m.hp} of ${m.maxHp}`);
    return { ...you ? { you } : {}, ...rest.length ? { company: rest } : {},
      ...screen.bonds?.length ? { bonds: screen.bonds.map(b => b.line) } : {} };
  }
  // The place looked at again, as something else is turned to: all it says of the place left out.
  static turned(said: Said): Said {
    const place = new Set(said.scene.prose);
    return { ...said, moment: 'inspect', scene: { lines: said.scene.lines.filter(l => !place.has(l)), prose: [] } };
  }
  // The story's end as the page's last page tells it (AB-04: an agent had been left with an empty offer and no word of
  // how it came to it).
  static ended(c: PlaySession['campaign']): Pick<Said, 'end' | 'ending'> {
    const { title, lines } = Obituary.ending(c);
    return { end: true, ending: { title, lines } };
  }
}
