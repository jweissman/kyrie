import type { ExchangeLine } from './narrator';
import type { Screen } from './screen-types';
import { Counted } from '../counted';

type Warned = { by: string; left: number; id?: string };
// How long whoever warns the company off will wait (Patience), in words: told with the warning, which says that they
// watch and leaves the time to this. The two had each said it ("The robbers' captain stands and watches you, and will
// not wait long." over "The robbers' captain will give you a few minutes, no more.").
export class WarningWait {
  // The lines with the wait told: in the line of the warning just given, as one thing said ("They watch you, and
  // will not have you past. Stay, and in 7 minutes they will be on you."); where none was given now, in a line of its
  // own.
  static told(screen: Pick<Screen, 'people' | 'warned'>, lines: readonly ExchangeLine[]): ExchangeLine[] {
    const wait = this.said(screen.warned!, screen, lines), warning = lines.findLast(l => l.halts);
    return warning ? lines.map(l => l === warning ? { ...l, text: `${l.text} ${wait}` } : l)
      : [...lines, { text: wait, kind: 'event' }];
  }
  // A beast does not bargain: it comes on when the time is up (round 10, S: "will give you N minutes, no more" of every
  // monster). That it watches is its warning's to say, once ("The eels stand their ground and watch you" had stood over
  // "The eels are watching you": careful-reader-v3-11, P112). Whoever can speak gives the company its minutes.
  // after: the lines it follows, which have named them.
  static said(w: Warned, screen?: Pick<Screen, 'people'>, after: readonly { text: string }[] = []): string {
    const time = w.left <= 5 ? 'a few minutes' : `${w.left} minutes`, who = screen?.people.find(p => p.id === w.id);
    const by = w.by.replace(/^(a|an|the) /i, 'the '), named = after.some(l => l.text.toLowerCase()
      .includes(by.toLowerCase()));
    // A device does not watch, it goes off (OR-1863: a blasting charge that "will be on you").
    if (who?.device) { return `Stay, and in ${time} ${by} will go off.`; }
    if (who?.kind === 'creature' || who?.kind === 'animal') {
      // One left of several is still told of by the name of them all, which this stands for (OR-12526).
      // It is how long it bears them there, not how far off it is ("In 7 minutes the dead cat of the bone-house will be
      // on you", across one room: careful-reader-v3-16, P78; OR-13464).
      return `Stay, and in ${time} ${!named ? by : who.many || Counted.several(by) ? 'they' : 'it'} will be on you.`;
    }
    return named ? `You have ${time}, no more.`
      : `${w.by.charAt(0).toUpperCase()}${w.by.slice(1)} will give you ${time}, no more.`;
  }
}
