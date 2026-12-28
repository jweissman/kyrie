#!/usr/bin/env bun
// The forms a talk takes, counted in data's Kyr as written (the owner, 28 December: "questions to the player, skill
// checks posable 'live' in conversation (but also able to gate possible questions/interactions entirely)"; DR-523,
// doc/design/conversation.md). A talk is engaging where the person asks, where a way of answering is tried by a
// faculty, and where a faculty opens a thing to ask; this counts each against the topics there are, by the words the
// forms are written in, without lowering a module. It changes nothing and holds no ratchet.
//   bun scripts/census/talk-forms.ts [--json]
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface TalkFormsRead {
  topics: number; answers: number; questions: number; checked: number; opened: number;
  riddles: number; said: number; tried: number; spoken: number; spokenChecked: number;
}
export class TalkForms {
  // A faculty asked of the company in a thing's condition: a capability, a training, a tongue.
  static readonly faculty = /\b(capable|trained|skilled|proficient|speaks|reads)\(/;
  static files(root = '.'): string[] { return [...new Glob('data/**/*.{kyr,kyrt}').scanSync(root)].sort(); }
  // A declaration's own text, from its head to the brace that closes it (a body on the head's line is the head's).
  static block(lines: readonly string[], at: number): string {
    const head = lines[at]!, indent = /^ */.exec(head)![0];
    if (!head.trimEnd().endsWith('{')) { return head; }
    const end = lines.findIndex((l, i) => i > at && l.startsWith(`${indent}}`));
    return lines.slice(at, end < 0 ? at + 1 : end + 1).join('\n');
  }
  static read(root = '.'): TalkFormsRead {
    const r: TalkFormsRead = { topics: 0, answers: 0, questions: 0, checked: 0, opened: 0, riddles: 0, said: 0,
      tried: 0, spoken: 0, spokenChecked: 0 };
    for (const file of TalkForms.files(root)) {
      const lines = readFileSync(join(root, file), 'utf8').split('\n');
      lines.forEach((line, i) => { TalkForms.count(r, line.trimStart(), () => TalkForms.block(lines, i)); });
    }
    return r;
  }
  private static count(r: TalkFormsRead, line: string, block: () => string): void {
    if (line.startsWith('Topic ')) {
      r.topics += 1;
      r.answers += Number(/ answering /.test(line));
      r.questions += Number(/addressed\(/.test(line) && / once\b/.test(line));
      r.opened += Number(TalkForms.faculty.test(line));
      r.checked += Number(/\bResolve /.test(block()));
    } else if (line.startsWith('Riddle ')) {
      const body = block();
      r.riddles += 1;
      r.tried += (body.match(/^\s*(Answer|Recall) .* by \w+\(/gm) ?? []).length;
      r.said += (body.match(/^\s*Answer /gm) ?? []).length - (body.match(/^\s*Answer .* by \w+\(/gm) ?? []).length;
    } else if (line.startsWith('Action ')) {
      const body = block();
      if (/\bSpeaker /.test(body)) { r.spoken += 1; r.spokenChecked += Number(/\bResolve /.test(body)); }
    }
  }
  static report(r: TalkFormsRead): string {
    const rows: [number, string][] = [[r.topics, 'topics'],
      [r.answers, 'of them answers to a question put to the company'],
      [r.questions, 'of them a question a person puts when greeted'],
      [r.opened, 'of them opened by a faculty of the company'],
      [r.checked, 'of them resolved by a check'],
      [r.riddles, `riddles, with ${r.said} answers said and ${r.tried} tried by a check`],
      [r.spoken, `acts said by a person, ${r.spokenChecked} of them resolved by a check`]];
    return rows.map(([n, said]) => `${`${n}`.padStart(6)}  ${said}`).join('\n');
  }
}
if (import.meta.main) {
  const read = TalkForms.read();
  console.log(process.argv.includes('--json') ? JSON.stringify(read, null, 2) : TalkForms.report(read));
}
