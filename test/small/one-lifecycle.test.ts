import { describe, expect, it } from 'bun:test';
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PlaySession } from '../../src/session/play-session';

// Commanded is the one public lifecycle of an act (OR-9503; the owner's architecture review of 24 December,
// asks/2026-12-24-arch-review.md §1): a client gives the session one value (Given) and has back one Commanded, its
// receipt, its step, its sealed projection and its telling, and nothing else. The session's older ways in (perform,
// leg and enact) are gone from its public surface, and no client calls them; nor does any client rebuild what came of
// an act from the campaign (the before and after perception, the feedback, the story's entry): the Commanded's telling
// (src/session/command-telling.ts) is the one place they are worked out.
const root = join(import.meta.dir, '../..');
// The clients: the page's engine, the terminal and the runners, the automated players, the scripted journey.
const clients = ['web/engine/**/*.ts', 'src/cli/**/*.ts', 'src/autoplay/**/*.ts', 'src/session/journey*.ts',
  'src/session/step-page.ts', 'bin/**/*.ts'];
const files = () => clients.flatMap(g => [...new Glob(g).scanSync(root)]).sort();
// A session's legacy way in, by any name a client holds its session by (session, s, this.session, t.session...).
const legacy = /\b(?:\w*[sS]ession|s)\??\.(?:perform|leg|enact)\(/;
// What came of an act read again from the campaign: the feedback, the perception before and after, the story's entry.
const rebuilt = /\b(?:ActionFeedbackView\.read|PlayerView\.seen|PlayTranscript\.entry)\(/;
const found = (read: RegExp) => files().flatMap(f => readFileSync(join(root, f), 'utf8').split('\n')
  .flatMap((line, i) => !line.trim().startsWith('//') && read.test(line) ? [`${f}:${i + 1}`] : []));

describe('Commanded, the one public lifecycle of an act', () => {
  it('is the session\'s only way in: perform is its own, leg and enact are gone', () => {
    const text = readFileSync(join(root, 'src/session/play-session.ts'), 'utf8');
    expect(text.match(/^ {2}(?:async )?(?:perform|leg|enact)\(/gm) ?? []).toEqual([]);
    expect(text).toMatch(/^ {2}private async perform\(/m);
    expect(['leg', 'enact'].filter(k => k in PlaySession.prototype)).toEqual([]);
  });
  it('is the only one any client calls', () => {
    expect(files().length).toBeGreaterThan(50);
    expect(found(legacy)).toEqual([]);
  });
  it('tells what came of an act from the command\'s own telling, never from the campaign again', () => {
    expect(found(rebuilt)).toEqual([]);
    const telling = readFileSync(join(root, 'src/session/command-telling.ts'), 'utf8');
    expect(rebuilt.test(telling)).toBe(true);
  });
  it('sees a legacy call, where one is written', () => {
    for (const line of ['await session.leg(id);', 'this.session.perform(c)', 'await s.enact(x)', 't.session?.leg(a)']) {
      expect(legacy.test(line)).toBe(true);
    }
    for (const line of ['this.perform(command)', 'Travel.go({ perform: this.leg.bind(this) })', 's.command({ key })']) {
      expect(legacy.test(line)).toBe(false);
    }
  });
});
