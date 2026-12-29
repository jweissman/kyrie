// The game's prose as sentences to be said aloud: every string of the corpus's sources that is a sentence or more
// (SpeechCorpus.read: a label or a name ends on no stop and is none), parted into what is told and what is said by its
// marks (SpeechTurns.spans), a template's slot read as a name. And any other English, from a plain file, read the same
// way, to hear the game against.
import { readFileSync } from 'node:fs';
import { SpeechCorpus } from '../../src/cli/speech-corpus';
import { Sentences } from '../../src/presentation/sentences';
import { SpeechTurns } from '../../src/presentation/speech-turns';
import { Typography } from '../../src/presentation/typography';
import { Scansion, type Sounded } from './scansion';

// kind: told by the narration, or said by somebody between marks. telling: which string of the corpus it is of, in
// order, so that sentences that follow one another in one telling are known to.
export interface Heard { file: string; line: number; telling: number; kind: 'told' | 'said'; sentence: string;
  sounded: Sounded }
type Part = Pick<Heard, 'kind' | 'sentence' | 'sounded'>;
export class HeardProse {
  // A slot of a template: a pronoun's is read as itself ({their}), any other as a name of two syllables with its beat
  // first, as most are. A voice table's choice of forms ([sniff|sniffs]) is read as its first.
  private static readonly slot = /\{([^{}]*)\}|\b\w+_\w+\b/g;
  private static readonly pronouns = /^(they|them|their|theirs|themself|he|she|him|her|his|hers|it|its)$/i;
  // Who says it, put between two halves of what is said or after it ("says Orla Pennick,"): no sentence of its own.
  private static readonly tag = /\b(says?|said|asks?|asked|calls?|answers?|adds?|mutters?|whispers?)\b/i;
  static corpus(firstHour = true): Heard[] {
    return SpeechCorpus.files(firstHour).flatMap(f => SpeechCorpus.read(f))
      .filter(l => /[.!?][’”'"]?$/.test(l.text.trim()) && l.text.split(/\s+/).length > 5)
      .flatMap((l, telling) => this.parted(l.text).map(p => ({ file: l.file, line: l.line, telling, ...p })));
  }
  static plain(text: string): string {
    return Typography.curl(text).replace(/\[([^\]|]*)\|[^\]]*\]/g, '$1')
      .replace(this.slot, (_, name: string | undefined) => name && this.pronouns.test(name) ? name : 'Robin');
  }
  // A telling's sentences in the order they are read. Words said in two halves about their speaker are one sentence.
  static parted(text: string): Part[] {
    const line = this.plain(text), out: Part[] = [];
    let held = '';
    for (const s of SpeechTurns.spans(line)) {
      const words = line.slice(s.quoted ? s.from + 1 : s.from, s.to).replace(/^[\s’”,]+|[‘“\s]+$/g, '');
      if (s.quoted) {
        // Two sentences about their speaker ("'Three times,' she says. 'The dais has letters…'") stay two.
        const before = /^[A-Z]/.test(words) && !/^I\b/.test(words) ? held.replace(/[,;:—–]$/, '.') : held;
        const whole = `${before} ${words}`.trim();
        held = /[,;:—–]$/.test(words) ? whole : '';
        if (!held) { out.push(...this.sentences(whole, 'said')); }
      } else if (!(this.tag.test(words) && words.split(/\s+/).length <= 6)) {
        out.push(...this.sentences(words, 'told'));
      }
    }
    return held ? [...out, ...this.sentences(held, 'said')] : out;
  }
  private static sentences(words: string, kind: Heard['kind']): Part[] {
    return Sentences.split(words).map(s => s.trim()).filter(s => /[A-Za-z]/.test(s))
      .map(sentence => ({ kind, sentence, sounded: Scansion.of(sentence) }));
  }
  // A book in plain text, its lines run together, as sentences: all of it told (its speech is not parted off).
  static book(file: string): Heard[] {
    const text = readFileSync(file, 'utf8').replace(/\r/g, '').replace(/_/g, '');
    const body = text.slice(Math.floor(text.length * 0.08), Math.floor(text.length * 0.92)).replace(/\s+/g, ' ');
    return body.split(/(?<=[.!?])["'’”]*\s+(?=["'‘“]?[A-Z])/).filter(s => /[a-z]/.test(s))
      .map(sentence => ({ file, line: 0, telling: 0, kind: 'told' as const, sentence,
        sounded: Scansion.of(sentence) }));
  }
}
