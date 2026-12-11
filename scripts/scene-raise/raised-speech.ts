import { MercyPhrases, SceneNames, SceneTold, SceneVoice, type Beat } from 'kyr-lang';

// A passage of the engine's prose raised to a script's lines (scripts/scene-raise.ts): each saying a speaker's line
// (`'It rings,' says Ysmay. 'Where …'` is `YSMAY. It rings. Where …`; `'Rabin,' she says.` is Ysmay's where she is in
// view), and what is between them narration. Its tags are read by the convention the script lowers by (SceneVoice,
// OR-5634): a line whose tag is the one the convention gives is written bare; one the convention would tag otherwise
// carries its tag as written (`(says the man on the bollard)`), or `(CONT'D)` where it went untagged; a tag in the
// middle of a sentence is a `(beat)`. A passage is raised only where its lines lower to it again word for word
// (SceneTold); any other is kept whole as narration, its sayings within it.
interface Part { quote: boolean; text: string }
interface Tag {
  said: string; described?: boolean; name?: string; pronoun?: string; how?: string; rest?: string; split: boolean;
}
interface Raised { beat: Beat; line: string }
interface Reading { names: SceneNames; voice: SceneVoice; parts: Part[]; out: Raised[] }
export class RaisedSpeech {
  static lines(text: string, names: SceneNames, withWho?: string): { lines: string[]; spoken: boolean } {
    const beats = this.beats(text, names, withWho);
    if (beats && this.told(beats.map(b => b.beat), names, withWho) === text.trim()) {
      return { lines: beats.map(b => b.line), spoken: beats.some(b => b.beat.kind === 'speech') };
    }
    return { lines: [`*${text.trim()}*`], spoken: false };
  }
  private static told(beats: Beat[], names: SceneNames, withWho?: string): string | undefined {
    try {
      return SceneTold.told(beats, { file: 'raise', names, phrases: MercyPhrases.library('', 'none'), seams: [],
        declared: new Map(), who: 'party', page: 'raise', with: withWho }).text;
    } catch { return undefined; }
  }
  // The passage cut at its sayings: a quote opens after a space (or at the start) and closes on its stop.
  private static parts(text: string): Part[] {
    const out: Part[] = [], quote = /(^|[\s(—])'(.+?[.,!?;:—…])'(?=\s|$)/g;
    let from = 0;
    for (const m of text.matchAll(quote)) {
      const at = m.index + m[1]!.length;
      if (at > from) { out.push({ quote: false, text: text.slice(from, at).trim() }); }
      // A quote with a quote inside it (`'Further', and 'Now.'`) is two sayings in narration, not one: no saying.
      if (/'\s|\s'/.test(m[2]!)) { continue; }
      out.push({ quote: true, text: m[2]! }); from = at + m[2]!.length + 2;
    }
    if (from < text.length && text.slice(from).trim()) { out.push({ quote: false, text: text.slice(from).trim() }); }
    return out.filter(p => p.text);
  }
  // The words after a saying, where they are its tag: `says Ysmay`, `she says`, `Ysmay says`, `you say`, how it is
  // said after a comma, and either a stop (and narration after it) or a comma (the saying goes on: a beat).
  private static tag(part: Part | undefined, names: SceneNames): Tag | undefined {
    if (!part || part.quote) { return undefined; }
    const m = /^(says ([^.,]+?)|(he|she|they|it|you) says?|([A-Z][\w' ]*?) says)(?:, ([^.]+?))?(?:\.\s*(.*)|(,))$/
      .exec(part.text);
    if (!m) { return undefined; }
    const name = m[2] ?? m[4];
    // `says {steward}`: a name the world fills in as it tells, not one a cue can write (it would be told as {STEWARD}).
    if (name && /[{}]/.test(name)) { return undefined; }
    const described = name && this.isDescribed(name, names);
    const known = name && !described && names.speaker(name.toUpperCase());
    // `says the man on the bollard`: whoever is in view, described; `Then he says` is narration, not a tag.
    if (name && !known && !m[2]) { return undefined; }
    return { said: m[1]!, described: !!name && !known, name: known ? name : undefined, pronoun: m[3], how: m[5],
      rest: m[6] || undefined, split: !!m[7] };
  }
  private static isDescribed(name: string, names: SceneNames): boolean {
    if (!/^(?:the|a|an)\s/i.test(name)) { return false; }
    const bare = SceneNames.ident(name);
    return !names.cast.some(n => [n.name, ...n.also].some(x => SceneNames.ident(x) === bare));
  }
  private static beats(text: string, names: SceneNames, withWho?: string): Raised[] | undefined {
    const r: Reading = { names, voice: new SceneVoice(names, withWho), parts: this.parts(text), out: [] };
    for (let i = 0; i < r.parts.length; i++) {
      const p = r.parts[i]!;
      if (!p.quote) {
        if (/^[a-z]/.test(p.text)) { return undefined; }
        this.narration(r, p.text); continue;
      }
      const next = this.saying(r, i);
      if (next === undefined) { return undefined; }
      i = next;
    }
    return r.out;
  }
  // The saying at i, with its tag and what it runs on into; the index of the last part it took.
  private static saying(r: Reading, i: number): number | undefined {
    const p = r.parts[i]!, tag = this.tag(r.parts[i + 1], r.names);
    if (!tag && /[,—]$/.test(p.text)) { return undefined; }
    const id = tag?.name ? r.names.speaker(tag.name.toUpperCase())?.id : tag?.pronoun ? r.voice.inView(tag.pronoun)
      : tag?.described ? r.voice.about : r.voice.unnamed;
    const cue = id && this.cue(id, r.names, tag?.name);
    if (!id || !cue) { return undefined; }
    let words = p.text, last = i + (tag ? 1 : 0);
    if (tag?.split) {
      const on = r.parts[last + 1];
      if (!on?.quote) { return undefined; }
      words = `${p.text} (beat) ${on.text}`; last++;
    } else if (tag) { words = p.text.replace(/,$/, '.'); }
    const on = r.parts[last + 1];
    if (tag && !tag.rest && on?.quote && !this.tag(r.parts[last + 2], r.names) && /[.?!…]$/.test(on.text)) {
      words += ` ${on.text}`; last++;
    }
    const want = r.voice.tag({ id, tag: id === 'you' ? 'you' : r.names.speaker(cue)!.tag });
    const marks = !tag ? want ? ["CONT'D"] : [] : [...want === tag.said ? [] : [tag.said], ...tag.how ? [tag.how] : []];
    r.voice.spoke(id);
    r.out.push({ beat: { kind: 'speech', speaker: cue, parentheticals: marks, words, acts: [], directions: [], guards: [], line: 0 },
      line: `${cue}${marks.map(m => ` (${m})`).join('')}. ${words}` });
    if (tag?.rest) { this.narration(r, tag.rest); }
    return last;
  }
  // How the script names a speaker: as the prose did, or by the first part of their name that is no title with a stop
  // (Mr. Ambrose Quarle is AMBROSE: `MR.` would end the cue at its stop).
  private static cue(id: string, names: SceneNames, written?: string): string | undefined {
    if (id === 'you') { return 'YOU'; }
    const parts = names.cast.find(c => c.id === id)?.name.split(/[\s,]+/) ?? [];
    const cue = (written ?? parts.find(p => !p.endsWith('.') && !/^(the|a|an)$/i.test(p)) ?? '').toUpperCase();
    return names.speaker(cue)?.id === id ? cue : undefined;
  }
  private static narration(r: Reading, text: string): void {
    r.voice.narrated(text);
    r.out.push({ beat: { kind: 'narration', text, guards: [], acts: [], line: 0 }, line: `*${text}*` });
  }
}
