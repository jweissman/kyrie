import { SceneTold, type Beat, type SceneNames } from 'kyr-lang';
import { MercyPhrases } from 'kyr-lang';

// A passage of the engine's prose raised to a script's lines (scripts/scene-raise.ts): each saying tagged in the
// prose's own convention (`'It rings,' says Ysmay. 'Where …'`) a speaker's line (`YSMAY. It rings. Where …`), and
// what is between them narration (`*She is quiet for a moment.*`). A passage is raised only where its lines lower to
// it again word for word (SceneTold); any other is kept whole as narration, its sayings within it.
interface Part { quote: boolean; text: string }
export class RaisedSpeech {
  static lines(text: string, names: SceneNames): { lines: string[]; spoken: boolean } {
    const beats = this.beats(text, names);
    if (beats && this.told(beats.map(b => b.beat), names) === text.trim()) {
      return { lines: beats.map(b => b.line), spoken: beats.some(b => b.beat.kind === 'speech') };
    }
    return { lines: [`*${text.trim()}*`], spoken: false };
  }
  private static told(beats: Beat[], names: SceneNames): string | undefined {
    try {
      return SceneTold.told(beats, { file: 'raise', names, phrases: MercyPhrases.library('', 'none'), seams: [],
        declared: new Map(), who: 'party', page: 'raise' }).text;
    } catch { return undefined; }
  }
  // The passage cut at its sayings: a quote opens after a space (or at the start) and closes on its stop.
  private static parts(text: string): Part[] {
    const out: Part[] = [], quote = /(^|[\s(—])'(.+?[.,!?;:—…])'(?=\s|$)/g;
    let from = 0;
    for (const m of text.matchAll(quote)) {
      const at = m.index + m[1]!.length;
      if (at > from) { out.push({ quote: false, text: text.slice(from, at).trim() }); }
      out.push({ quote: true, text: m[2]! }); from = at + m[2]!.length + 2;
    }
    if (from < text.length && text.slice(from).trim()) { out.push({ quote: false, text: text.slice(from).trim() }); }
    return out.filter(p => p.text);
  }
  private static tag(part: Part | undefined): RegExpExecArray | null {
    return part && !part.quote ? /^(?:says ([^.,]+?)|(you) say)(?:, ([^.]+))?\.\s*(.*)$/.exec(part.text) : null;
  }
  // Each saying given to whoever the words after it name (`'…,' says Ysmay.`), or, untagged and whole, to whoever
  // spoke last; one whose speaker the passage does not name plainly (`she says`), or narration that is a fragment of a
  // sentence, leaves the passage as it is.
  private static beats(text: string, names: SceneNames): { beat: Beat; line: string }[] | undefined {
    const parts = this.parts(text), out: { beat: Beat; line: string }[] = [];
    let last: string | undefined;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i]!, tag = p.quote ? this.tag(parts[i + 1]) : null;
      if (!p.quote) {
        if (/^[a-z]/.test(p.text)) { return undefined; }
        out.push(this.narration(p.text)); continue;
      }
      if (!tag && (/[,—]$/.test(p.text) || !last)) { return undefined; }
      const speaker = tag ? (tag[2] ? 'YOU' : tag[1]!.toUpperCase()) : last!;
      if (!names.speaker(speaker) && speaker !== 'YOU') { return undefined; }
      let words = tag ? p.text.replace(/,$/, '.') : p.text;
      if (tag) {
        i++;
        const next = parts[i + 1];
        if (!tag[4] && next?.quote && !this.tag(parts[i + 2]) && /[.?!…]$/.test(next.text)) { words += ` ${next.text}`; i++; }
      }
      out.push({ beat: { kind: 'speech', speaker, parentheticals: tag?.[3] ? [tag[3]] : [], words, acts: [],
        directions: [], line: 0 }, line: `${speaker}${tag?.[3] ? ` (${tag[3]})` : ''}. ${words}` });
      if (tag?.[4]) { out.push(this.narration(tag[4])); }
      last = speaker;
    }
    return out;
  }
  private static narration(text: string): { beat: Beat; line: string } {
    return { beat: { kind: 'narration', text, guards: [], acts: [], line: 0 }, line: `*${text}*` };
  }
}
