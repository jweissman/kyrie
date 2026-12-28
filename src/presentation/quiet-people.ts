import { Counted } from '../counted';
import { Attending } from './attending';
import type { Choice } from './choice-list';
import { NamedIn } from './named-in';
import { SceneModel } from './scene';
import type { Screen } from './screen-types';
import { Typography } from './typography';
import { Words } from './words';

// People of the place whom no row of it reaches: nothing can be done with them, and nothing said to them but goodbye,
// so that talking to them is not offered (Attending.opener; the owner, 9 November). A page had said each of them "is
// here" all the same, one in four of all it told of so, and blind players went from page to page after a row that
// was on none (DR-500). They are told of in words that promise no talk; and while the company is at an occasion of its
// own (a hand of cards), when nobody but those in it can be spoken to, they are not told of at all.
export class QuietPeople {
  // spent: what the company has done here with nothing new to give for now (Spent.here), whose row is on no page.
  // said: what the page tells, beside what is seen. Whoever speaks in it is not said to have nothing to say: "When my
  // leg mends, I go down with you", said Nicol Rook under "Nicol Rook has nothing to say to you now." (OR-12976).
  static of(screen: Screen, spent: ReadonlySet<string> = new Set(), said: readonly { text: string }[] = []):
    ReadonlySet<string> {
    const scene = Attending.place(SceneModel.build(screen));
    const rows = Attending.all([...scene.subjects.flatMap(s => s.choices), ...scene.near, ...scene.far, ...scene.you])
      .filter(r => !!r.command && this.left(r, spent)).map(r => Typography.curl(r.label));
    return new Set(scene.subjects.filter(s => s.kind === 'person' && !s.state && !s.choices.some(c => this.left(c, spent))
      && !rows.some(r => NamedIn.of(this.counted(s.name)).test(r))
      && ![...said, ...screen.observed].some(l => this.speaks(s.name, l.text))).map(s => s.id));
  }
  // Several called by how many they are, as a row names them: "Stand up to the robbers" is a word with "the two
  // robbers", of whom a life's first page had said that they had nothing to say to the company now.
  private static counted(name: string): string {
    const [, first, rest] = /^the ([a-z]+) (.+)$/i.exec(name) ?? [];
    return first && rest && Counted.words.indexOf(first.toLowerCase()) > 1 ? `the ${rest}` : name;
  }
  private static speaks(name: string, line: string): boolean {
    const who = name.split(', ')[0]!, at = line.indexOf(who);
    return at >= 0 && (/\b(?:says|asks|calls|answers) $/.test(line.slice(0, at))
      || /^ (?:says|asks|calls|answers)\b/.test(line.slice(at + who.length)));
  }
  private static left(c: Choice, spent: ReadonlySet<string>): boolean {
    return !spent.has(c.id) && !(c.command && spent.has(c.command));
  }
  // Several by their names, one alone with what they are.
  static said(mute: readonly { who: string; short: string; many: boolean }[], screen: Pick<Screen, 'engaged' | 'warned'>):
    string | undefined {
    const [one] = mute, more = mute.length > 1;
    if (!one || (screen.engaged && !screen.warned)) { return undefined; }
    const who = more ? Words.listed(mute.map(m => m.short)) : `${one.who}${one.who.includes(', ') ? ',' : ''}`;
    return `${Words.upper(who)} ${more || one.many ? 'have' : 'has'} nothing to say to you now.`;
  }
}
