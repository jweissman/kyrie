import { appendFileSync } from 'node:fs';

// The end of a night's reading (met-night, held-night, loop): its table, and under it what the lives came to less of
// than is kept, in the run's log and on its summary both. It was said on the error stream alone: the summary of a red
// night was a table of nineteen readings with no word of which was short, and its log ended in what no life had met
// (the met reading of 29 December: OR-11102).
export class Shortfall {
  static text(table: string, words: string, short: readonly string[]): string {
    return `${table}\n${short.length ? `**${words}:**\n\n${short.map(s => `- ${s}`).join('\n')}`
      : 'Every reading kept is held.'}\n`;
  }
  // The runner's exit: red where anything is short.
  static told(table: string, words: string, short: readonly string[]): number {
    const text = this.text(table, words, short);
    console.log(text);
    if (process.env.GITHUB_STEP_SUMMARY) { appendFileSync(process.env.GITHUB_STEP_SUMMARY, text); }
    return short.length ? 1 : 0;
  }
}
