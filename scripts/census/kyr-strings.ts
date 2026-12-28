// The strings of a Kyr source (.kyr, .kyrt) with the statement each belongs to, read line by line with no compiler:
// the keyword that introduces a string (Says, Result, Observe, Discovery; or the lowercase word just before it:
// says, described, opening, again), and the block it stands in (a Topic and the person it is with, an Action and its
// Speaker, a Person and their Manner). Beside them, every fact the source teaches the company (`Assert knows(actor,
// X)`, `teaches X`) with the same block. The exposition and voice censuses read both (scripts/census/exposition.ts,
// scripts/census/voices.ts). A reading by regex, good for counting: a string that runs over several lines is not
// read, and a keyword is any capitalised word of the code before the string.
import { readFileSync } from 'node:fs';

export interface KyrBlock { head: string; id: string; who?: string; speaker?: string; manner?: string; line: number }
export interface KyrString { file: string; line: number; keyword: string; text: string; block?: KyrBlock }
export interface KyrTaught { file: string; line: number; fact: string; how: 'assert' | 'teaches' | 'initially';
  keyword: string; block?: KyrBlock }
export interface KyrRead { strings: KyrString[]; taught: KyrTaught[]; blocks: KyrBlock[] }
interface Cursor { stack: KyrBlock[]; carried: string; out: KyrRead }

export class KyrStrings {
  // A block that only groups effects or conditions is its enclosing declaration's.
  private static readonly inner = /^(On|If|Otherwise|During|Else|When|Unless|Initially|Assert|Retract)$/;
  private static readonly lead = /\b(says|described|opening|shut|again|then|otherwise)\s*$/;
  private static readonly string = /"((?:[^"\\\n]|\\.)*)"/g;

  static read(file: string): KyrRead {
    const cursor: Cursor = { stack: [], carried: '', out: { strings: [], taught: [], blocks: [] } };
    readFileSync(file, 'utf8').split('\n').forEach((row, i) => {
      if (/^\s*(\/\/|#|>>)/.test(row)) { return; }
      if (/^\s*---/.test(row)) { cursor.stack = []; return; }
      this.row(file, i + 1, row, cursor);
    });
    return cursor.out;
  }

  // The code of a row with its strings blanked (so that no brace or keyword is read inside one), its trailing
  // comment cut and a template's holes ({t}, {!told}) filled, which are no blocks.
  static code(row: string): string {
    const blank = row.replace(this.string, m => `"${' '.repeat(m.length - 2)}"`);
    const cut = blank.search(/\/\/(?!\/)/);
    return (cut < 0 ? blank : blank.slice(0, cut)).replace(/\{[!?]?[\w.]*\}/g, m => 'h'.repeat(m.length));
  }

  private static row(file: string, line: number, row: string, c: Cursor) {
    const code = this.code(row), first = /^\s*([A-Z][a-z]+)\b/.exec(code)?.[1];
    const own = first && code.includes('{') && !this.inner.test(first) ? this.block(first, row, line) : undefined;
    const block = own ?? c.stack.at(-1);
    if (own) { c.out.blocks.push(own); }
    this.traits(code, row, block);
    for (const m of row.matchAll(this.string)) {
      if (m.index >= code.length || code.charAt(m.index) !== '"') { continue; }
      const keyword = this.keyword(code.slice(0, m.index)) ?? c.carried;
      c.out.strings.push({ file, line, keyword, text: m[1]!.replace(/\\(.)/g, '$1'), block });
    }
    this.teaches({ file, line, row }, code, c, block);
    c.carried = [...code.matchAll(/\b([A-Z][a-z]+)\b/g)].at(-1)?.[1] ?? c.carried;
    this.depth(code, c, block);
  }

  private static block(head: string, row: string, line: number): KyrBlock {
    const id = new RegExp(String.raw`${head}\s+([{}\w?!]+)`).exec(row)?.[1] ?? '';
    const who = /^\s*Topic\s+\S+\s+with\s+([{}\w?!]+)/.exec(row)?.[1];
    return { head, id: this.bare(id), ...who ? { who: this.bare(who) } : {}, line };
  }

  // An id as its module says it: a template's own prefix ({t}_keeper) is no part of a person's name.
  static bare(id: string): string { return id.replace(/^\{\w+\}_?/, '').replace(/[{}?!]/g, ''); }

  private static traits(code: string, row: string, block?: KyrBlock) {
    if (!block) { return; }
    const speaker = /\bSpeaker\s+([{}\w?!]+)/.exec(code) ? /\bSpeaker\s+([{}\w?!]+)/.exec(row)?.[1] : undefined;
    const manner = /\bManner\s+([a-z]+)/.exec(code)?.[1];
    if (speaker) { block.speaker = this.bare(speaker); }
    if (manner) { block.manner = manner; }
  }

  private static keyword(before: string): string | undefined {
    const lead = this.lead.exec(before)?.[1];
    return lead ?? [...before.matchAll(/\b([A-Z][a-z]+)\b/g)].at(-1)?.[1];
  }

  private static teaches(at: { file: string; line: number; row: string }, code: string, c: Cursor, block?: KyrBlock) {
    const keyword = /^\s*([A-Z][a-z]+)\b/.exec(code)?.[1] ?? c.carried, { file, line, row } = at;
    for (const m of code.matchAll(/\bAssert\s+knows\(\s*(actor|party)\s*,\s*/g)) {
      const fact = /^[{}\w?!]+/.exec(row.slice(m.index + m[0].length))?.[0] ?? '';
      const how = /\bInitially\s*$/.test(code.slice(0, m.index)) ? 'initially' as const : 'assert' as const;
      c.out.taught.push({ file, line, fact: this.bare(fact), how, keyword, block });
    }
    for (const m of code.matchAll(/\bteach(?:es|ing)\s+/g)) {
      const fact = /^[{}\w?!]+/.exec(row.slice(m.index + m[0].length))?.[0] ?? '';
      c.out.taught.push({ file, line, fact: this.bare(fact), how: 'teaches', keyword, block });
    }
  }

  private static depth(code: string, c: Cursor, block?: KyrBlock) {
    const opens = (code.match(/\{/g) ?? []).length, shuts = (code.match(/\}/g) ?? []).length;
    for (let i = opens; i < shuts; i++) { c.stack.pop(); }
    for (let i = shuts; i < opens; i++) {
      c.stack.push(block ?? { head: 'Module', id: '', line: 0 });
    }
  }
}
