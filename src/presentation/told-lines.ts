import type { ExchangeLine } from './narrator';
import { Sentences } from './sentences';

// What of an act's telling a client says, and when (the first blind playtest, 14 November: "1 on the die, needing 11"
// beside a success the prose had already made plain; BP-03). The outcome is told in prose; the dice behind it (a
// check's or a save's roll) are kept for a deliberate look, never said with the outcome. One rule for both clients.
// And no more than three sentences of it at once (the owner, 17 November: "new descriptions/narrations should never
// cost more than 2-3 sentences in any case"; an act's telling had run to five and scrolled): what came of it (an event,
// a change, a revelation: the key taken, the aim seen through) is always said, and counts first; what is said and
// described around it fills what room is left, its first line whole at least, the rest whole in the Book's Story. A
// fight's blows are told by its own page and fold (see Moments), and count for nothing here.
export class ToldLines {
  static readonly sentences = 3;
  // Said whole: what came of it, what someone says (a warning to a lone mage, OR-64, is no description to cut), and a
  // fight's blows. What the budget trims is description: the telling, an opening's lines.
  static readonly kept: readonly ExchangeLine['kind'][] = ['event', 'change', 'revelation', 'fight', 'speech'];
  // An engine update (ExchangeLine.update) is never said, looked at or not: the log keeps it (the owner, 29 November).
  static said(all: readonly ExchangeLine[], looked = false, room = ToldLines.sentences): ExchangeLine[] {
    const lines = all.filter(l => !l.update);
    if (looked) { return lines; }
    const shown = lines.filter(l => l.kind !== 'roll');
    const counted = shown.filter(l => l.kind !== 'fight' && l.kind !== 'speech' && ToldLines.kept.includes(l.kind))
      .reduce((n, l) => n + Sentences.split(l.text).length, 0);
    // The act's own words, where they follow how it was done (a skill's feat), have a sentence kept for them: a glyph
    // unsaid with eels at hand was "They hold together", and not that it was made safe (OR-13054).
    const outcome = shown.findIndex(l => !ToldLines.kept.includes(l.kind) && !!l.source?.startsWith('act:'));
    let left = Math.max(1, room - counted), first = true;
    return shown.flatMap((l, i) => {
      if (ToldLines.kept.includes(l.kind)) { return [l]; }
      // A line that is the word of something the act did (its consequences) is said, and said whole.
      const owed = !!l.consequences?.length, before = i < outcome && l.kind === 'telling';
      if (left <= 0 && !owed && i !== outcome) { return []; }
      // The first line of it whole, however little room: a gauge's reading after a gate wound up is the line's second
      // sentence (Low Water on a phone had lost it).
      const parts = Sentences.split(l.text);
      const kept = owed || first && !before ? parts : parts.slice(0, Math.max(1, before ? left - 1 : left));
      left -= kept.length; first = false;
      return [kept.length === parts.length ? l : { ...l, text: kept.join(' ') }];
    });
  }
  // The lines as they are drawn, a paragraph each: those beside one another that tell one thing (Typed's run) are one,
  // as an installation's lines of its place are where the company arrives. "Two bats get away." and "The fight is won:
  // two bats have fallen." had been two of a screen's four lines, and "Your insight makes it out." one by itself
  // (OR-12581). Drawn so by every client; the lines themselves stay each their own, with what each was made from
  // (SceneTold.drawn). Of two fights in one telling, each is its own: a fight's end ends its paragraph.
  // And what whoever calls the company over has to say is said with the call (data/rules/bonds.kyr's brings_up, and
  // brings_up_near): "Aiden calls you over." had stood by itself, and his words under it read as said by one who was
  // not there.
  static readonly calls: ReadonlySet<string | undefined> = new Set(['rule:brings_up', 'rule:brings_up_near',
    'rule:brings_up_again', 'rule:brings_up_again_near']);
  static paragraphs<L extends Pick<ExchangeLine, 'text' | 'run' | 'concluded' | 'source'>>(lines: readonly L[]): L[] {
    const out: L[] = [];
    let prior: L | undefined;
    for (const line of lines) {
      const last = out.at(-1);
      if (last && ((prior?.run && prior.run === line.run && !prior.concluded) || ToldLines.calls.has(prior?.source))) {
        out[out.length - 1] = { ...last, text: `${last.text} ${line.text}` };
      } else { out.push(line); }
      prior = line;
    }
    return out;
  }
  // Whether a deliberate look would tell more than is said: the dice, or what the budget held back.
  static more(lines: readonly ExchangeLine[], room = ToldLines.sentences): boolean {
    const said = ToldLines.said(lines, false, room), all = lines.filter(l => !l.update);
    return said.length !== all.length || said.some((l, i) => l.text !== all[i]!.text);
  }
}
