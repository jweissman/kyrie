import type { EventLine } from './module';
import type { SceneWhere } from './scene-acts';
import type { Beat, SceneAct } from './scene-types';
import { SceneVoice } from './scene-voice';

// What a run of beats tells, as one passage of the engine's (a Says, a Result, a Greets): narration as written, and
// each line said in the prose's own convention (SceneVoice, OR-5634): `'It rings,' says Ysmay.`, `'Rabin,' she says.`
// where she is in view, untagged where the talk runs on. The player's lines are "you say". A parenthetical is how it
// is said (`says Rabin, low`). A direction that brings on a cast member
// by name in capitals and moves them to a place the sets know is that move (`*DIEGO … lumbers down the street.*`);
// what is only heard (O.S., V.O.), a name the engine does not hold, and a direction that moves someone to no place it
// knows are seams.
export interface Told { text: string; acts: SceneAct[]; moves: string[] }
const going = new RegExp(String.raw`\b(lumbers|walks|comes|goes|runs|steps|strides|wanders|climbs|arrives|enters|limps|`
  + String.raw`hurries|heads|crosses|moves)\b(?:\s+(?:down|up|into|to|onto|across|along|through|towards?|over|out to|`
  + String.raw`back to|in to))?\s+(?:the\s+)?([a-z][\w-]*(?:\s+[a-z][\w-]*)?)`);
const leaving = /\b(leaves|exits|goes out|walks out|walks off|is gone)\b/;
export class SceneTold {
  static told(beats: readonly Beat[], at: SceneWhere, parts: EventLine[] = []): Told {
    const acts: SceneAct[] = [], moves: string[] = [], voice = new SceneVoice(at.names, at.with);
    for (const b of beats) {
      if (b.kind === 'speech') {
        const said = this.said(b.speaker, b.parentheticals, b.words, { at, voice, line: b.line });
        parts.push(said);
        for (const d of b.directions) { parts.push({ text: this.direction(d, at, b.line, moves) }); voice.narrated(d); }
        acts.push(...b.acts);
      } else if (b.kind === 'narration') {
        parts.push({ text: this.direction(b.text, at, b.line, moves) }); acts.push(...b.acts); voice.narrated(b.text);
      } else if (b.kind === 'plain') {
        this.bracketed(b.text, `${at.file}:${b.line}`);
        parts.push({ text: this.names(b.text, at, b.line) }); voice.narrated(b.text);
      } else if (b.kind === 'acts') {
        acts.push(...b.acts);
      }
    }
    return { text: parts.map(p => p.text).filter(Boolean).join(' '), acts, moves };
  }
  static sentences(words: string): string[] { return SceneVoice.sentences(words); }
  private static said(speaker: string, parentheticals: readonly string[], words: string,
    by: { at: SceneWhere; voice: SceneVoice; line: number }): EventLine {
    const { at, voice, line } = by, you = /^(PROTAGONIST|YOU)$/.test(speaker);
    const who = you ? { id: 'you', tag: 'you' } : at.names.speaker(speaker, true, [at.own, ...voice.likely]);
    if (!who) {
      const cast = at.names.cast.map(c => c.id).join(', ') || 'none';
      throw new Error(`${at.file}:${line}: ${speaker} is no one the cast names (cast: ${cast})`);
    }
    let continued = false, written: string | undefined;
    const how = parentheticals.flatMap(p => {
      if (SceneVoice.continued.test(p)) { continued = true; return []; }
      if (SceneVoice.tagged.test(p)) { written = p; return []; }
      if (/^(O\.S\.|V\.O\.|O\.C\.)$/.test(p)) {
        at.seams.push({ file: at.file, line, kind: 'heard', text: `${speaker} (${p})`,
          wants: 'a said line\'s sense (heard, not seen): the narratology of 1 December' });
        return [p === 'V.O.' ? 'in voice-over' : 'out of sight'];
      }
      return [p];
    });
    const tag = continued ? undefined : written ?? voice.tag(who);
    voice.spoke(who.id);
    this.aside(speaker, words, `${at.file}:${line}`);
    return { text: SceneVoice.said(this.names(words, at, line), tag, how), by: you ? at.who : who.id };
  }
  // A bracket among the words said would be told with them, and a trailing one after a line: refused, with where it
  // goes (OR-12292). A brace's own call (`{copperIn()}`) is none.
  private static aside(speaker: string, words: string, where: string): void {
    const aside = words.replace(/\{[^{}]*\}/g, '').match(/\((?!beat\))[^()]*\)/i)?.[0];
    if (aside) {
      throw new Error(`${where}: ${aside} would be read out among ${speaker}'s words. How a line is said stands before `
        + `it, ${speaker} ${aside}. …; (beat) breaks one; an act goes after its last words`);
    }
  }
  // Nor is a line begun as a told one and not closed as one: it was printed with its mark (a guard broken over two
  // lines, its `]` and the whole line's asterisks told in the Long Man's low field).
  private static bracketed(text: string, where: string): void {
    if (/^(?:\*\S|\])/.test(text)) {
      throw new Error(`${where}: this would be read out with its marks: a told line opens and closes with an asterisk, `
        + 'and each of its guards is whole on its line');
    }
    const bracket = /\S\s*(\[[^[\]]+\])$/.exec(text)?.[1];
    if (bracket) { throw new Error(`${where}: ${bracket} would be read out after its line: a guard stands before it, `
      + 'and what a line teaches is an act after it, (learn the_fact)'); }
  }
  // A direction told as written; one that brings on someone by name and moves them is also that move.
  private static direction(text: string, at: SceneWhere, line: number, moves: string[]): string {
    const who = at.names.introduced(text);
    if (who) {
      const to = going.exec(text), off = leaving.test(text);
      const place = to ? at.names.place(to[2]!.split(/\s+/)[0]!) ?? at.names.place(to[2]!) : undefined;
      if (place && at.names.sets.some(s => s.id === place)) {
        moves.push(`Assert at(${who}, ${place}).`);
      } else if (off && at.here) {
        moves.push(`Retract at(${who}, ${at.here}).`);
      } else if (to || off) {
        at.seams.push({ file: at.file, line, kind: 'direction', text: `*${text}*`,
          wants: `a place the sets know for ${who} to go to (told only)` });
      }
    }
    const caps = /^([A-Z][A-Z' -]*[A-Z])\b/.exec(text)?.[1];
    const tag = caps && who ? at.names.speaker(caps, false)?.tag : undefined;
    return this.names(tag ? `${tag}${text.slice(caps!.length)}` : text, at, line);
  }
  // The protagonist named as the engine names the company; a member of theirs it does not yet hold (a nickname), and
  // the sidekick, whom it does not yet bind, are seams (the names and members are PartyNames', bound by the lint).
  private static names(text: string, at: SceneWhere, line: number): string {
    const party = /\{\{\s*(Protagonist|Sidekick)(?:\.(\w+))?\s*\}\}/gi;
    return this.yours(text).replace(party, (all, who: string, part?: string) => {
      const sidekick = who.toLowerCase() === 'sidekick';
      if (sidekick || (part && part !== 'name')) {
        at.seams.push({ file: at.file, line, kind: 'name', text: all,
          wants: sidekick ? 'the sidekick bound by the engine: it names the company, not its members'
            : `the protagonist's ${part}: the engine names the company, not a ${part}` });
      }
      return sidekick ? 'your companion' : '{party}';
    });
  }
  // The company's pronoun as the life chose it (`{them you}`: "her" of a woman, OR-9930), never one the script fixes:
  // Wenna's "since you threw him" had been said of a life made a woman.
  static yours(text: string): string { return text.replace(/\{(they|them|their|They|Them|Their) you\}/g, '{$1 party}'); }
}
