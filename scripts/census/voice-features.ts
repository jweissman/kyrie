// Somebody's way of speaking, as numbers read from their sentences alone (scripts/census/voices.ts): sixteen measures
// of style and a profile of the commonest function words, each a rate, so that two speakers with different amounts of
// talk can be laid side by side. All of it is surface: no parser, no dictionary beyond the short lists here.
// - length: words a sentence, and their spread; commas a sentence;
// - kinds of sentence: questions, exclamations, fragments (three words or fewer), imperatives (a sentence, no
//   question, that opens on a bare verb of a short list), openers ("Well,", "Now,", "Aye,", "And");
// - per hundred words: contractions (n't, 'll, 're, 've, 'd, 'm, it's and its like), I and we, you, dialect and
//   archaism (aye, nay, 'tis, a dropped g, thee, ye, mebbe, nowt, afore), hedges (perhaps, I suppose, might, near
//   enough), dashes and trailings off;
// - the words: their mean length in letters, and the share of one syllable (vowel groups, a final e not counted).
export class VoiceFeatures {
  static readonly style = ['words a sentence', 'spread of sentence length', 'commas a sentence', 'questions',
    'exclamations', 'fragments', 'imperatives', 'openers', 'contractions /100w', 'I and we /100w', 'you /100w',
    'dialect and archaism /100w', 'hedges /100w', 'dashes and trailings /100w', 'letters a word',
    'words of one syllable'];
  static readonly functionWords = ['the', 'a', 'an', 'and', 'of', 'to', 'in', 'it', 'is', 'was', 'that', 'he', 'she',
    'they', 'not', 'no', 'but', 'for', 'on', 'with', 'at', 'by', 'from', 'as', 'this', 'there', 'what', 'if', 'or',
    'so', 'have', 'has', 'had', 'be', 'are', 'were', 'will', 'would', 'his', 'her', 'one', 'all', 'him', 'them',
    'when', 'then', 'now', 'never', 'up', 'out', 'do', 'who', 'which', 'than', 'can'];
  static readonly names = [...this.style, ...this.functionWords.map(w => `“${w}” /100w`)];

  private static readonly verbs = new Set(['take', 'go', 'come', 'mind', 'look', 'tell', 'ask', 'give', 'bring',
    'leave', 'keep', 'put', 'sit', 'stand', 'wait', 'listen', 'hold', 'let', 'get', 'say', 'try', 'see', 'watch',
    'don\'t', 'do', 'be', 'have', 'make', 'show', 'stop', 'stay', 'run', 'walk', 'pay', 'eat', 'drink', 'find',
    'follow', 'hear', 'send', 'turn', 'read', 'count', 'call', 'open', 'shut', 'speak', 'think', 'pray', 'forgive',
    'remember', 'forget', 'trust', 'pick', 'set', 'hush', 'hark', 'mark', 'fetch', 'carry', 'buy', 'sell', 'write',
    'sign', 'swear', 'name', 'touch', 'move', 'help', 'use', 'drop', 'lift', 'light', 'knock', 'ring', 'never']);
  private static readonly openers = new Set(['well', 'now', 'aye', 'ay', 'no', 'yes', 'oh', 'ah', 'and', 'but', 'so',
    'why', 'nay', 'there', 'here', 'then', 'still', 'only', 'besides', 'mind']);
  private static readonly first = new Set(['i', 'me', 'my', 'mine', 'myself', 'we', 'us', 'our', 'ours', 'i\'m',
    'i\'ve', 'i\'ll', 'i\'d', 'we\'re', 'we\'ve', 'we\'ll', 'we\'d']);
  private static readonly second = new Set(['you', 'your', 'yours', 'yourself', 'yourselves', 'you\'re', 'you\'ve',
    'you\'ll', 'you\'d', 'ye', 'thee', 'thou', 'thy']);
  private static readonly dialect = new Set(['aye', 'ay', 'nay', '\'tis', '\'twas', '\'twere', '\'twill', 'tis',
    'twas', 'thee', 'thou', 'thy', 'thine', 'ye', 'mebbe', 'nowt', 'owt', 'summat', 'nobbut', 'ain\'t', 'o\'', 'an\'',
    '\'em', '\'un', 'yon', 'yonder', 'afore', 'betwixt', 'ere', 'hath', 'doth', 'dost', 'wi\'', 't\'', 'mun', 'tha',
    'sithee', 'nivver', 'allus', 'prithee', 'verily', 'forsooth', 'methinks', 'whence', 'thence', 'hither',
    'thither', 'naught', 'aught', 'o\'er', 'e\'er', 'ne\'er', 'd\'you', 'd\'ye', 'tain\'t', 'bain\'t', 'baint',
    'hisself', 'theirselves', 'whilst', 'amongst', 'lest', 'wherefore', 'oft', 'anywise', 'leastways', 'happen']);
  private static readonly contraction = new RegExp(String.raw`(?:n't|'ll|'re|'ve|'d|'m)$|`
    + String.raw`^(?:it|that|there|he|she|what|who|here|where|let)'s$`);
  private static readonly hedge = new RegExp(String.raw`\b(?:perhaps|maybe|mebbe|probably|possibly|somewhat|`
    + String.raw`i (?:think|suppose|dare ?say|reckon|expect|fancy|believe|imagine|should say|shouldn't wonder)|`
    + String.raw`sort of|kind of|might|could be|it seems|seems to|near enough|more or less|as far as i|`
    + String.raw`i don't know that|if you like|in a manner of speaking|so to speak|as it were)\b`, 'g');

  static words(sentence: string): string[] {
    return (sentence.toLowerCase().replace(/[’‘]/g, '\'').match(/[\p{L}'][\p{L}'-]*/gu) ?? [])
      .map(w => w.replace(/^-+|-+$/g, '')).filter(w => /\p{L}/u.test(w));
  }

  static syllables(word: string): number {
    const bare = word.replace(/[^a-z]/g, '').replace(/(?<=[^aeiouy])e$/, '');
    return Math.max(1, (bare.match(/[aeiouy]+/g) ?? []).length);
  }

  private static mean(values: number[]): number {
    return values.reduce((a, b) => a + b, 0) / Math.max(1, values.length);
  }
  private static sd(values: number[]): number {
    const m = this.mean(values);
    return Math.sqrt(this.mean(values.map(v => (v - m) ** 2)));
  }

  private static stop(sentence: string): string { return sentence.replace(/[’'"”)\s]+$/, '').slice(-1); }
  private static bidden(sentence: string, words: string[]): boolean {
    return this.stop(sentence) !== '?' && this.verbs.has(words[0] ?? '') && !this.first.has(words[1] ?? '')
      && !['you', 'he', 'she', 'they', 'it'].includes(words[1] ?? '');
  }

  private static share(sentences: string[], words: string[][], test: (s: string, w: string[]) => boolean): number {
    return sentences.filter((s, i) => test(s, words[i]!)).length / Math.max(1, sentences.length);
  }

  // The shares of a speaker's sentences that are questions, exclamations, fragments, imperatives, and open on an
  // opener.
  private static kinds(sentences: string[], words: string[][]): number[] {
    return [this.share(sentences, words, s => this.stop(s) === '?'),
      this.share(sentences, words, s => this.stop(s) === '!'), this.share(sentences, words, (_, w) => w.length <= 3),
      this.share(sentences, words, (s, w) => this.bidden(s, w)),
      this.share(sentences, words, (_, w) => w.length > 1 && this.openers.has(w[0] ?? ''))];
  }

  private static rate(words: string[], test: (w: string) => boolean): number {
    return words.filter(test).length * 100 / Math.max(1, words.length);
  }

  // The sixteen measures of style, then the function words, in the order of `names`.
  static of(sentences: string[]): number[] {
    const words = sentences.map(s => this.words(s)), all = words.flat(), per = 100 / Math.max(1, all.length);
    const lengths = words.map(w => w.length), text = sentences.join(' ').toLowerCase().replace(/[’‘]/g, '\'');
    const counts = new Map<string, number>();
    for (const w of all) { counts.set(w, (counts.get(w) ?? 0) + 1); }
    return [this.mean(lengths), this.sd(lengths),
      (text.match(/,/g) ?? []).length / Math.max(1, sentences.length), ...this.kinds(sentences, words),
      this.rate(all, w => this.contraction.test(w)), this.rate(all, w => this.first.has(w)),
      this.rate(all, w => this.second.has(w)),
      this.rate(all, w => this.dialect.has(w) || /[a-z]in'$/.test(w) || /^a-[a-z]+ing$/.test(w)),
      (text.match(this.hedge) ?? []).length * per, (text.match(/—|–|\.\.\.|…| - /g) ?? []).length * per,
      this.mean(all.map(w => w.replace(/[^\p{L}]/gu, '').length)), this.rate(all, w => this.syllables(w) === 1) / 100,
      ...this.functionWords.map(w => (counts.get(w) ?? 0) * per)];
  }
}
