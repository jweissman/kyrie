#!/usr/bin/env bun
// What a client decides that the engine's question should say (AGENTS.md: one projection; the engine owns the
// question; the page invents no controls): each place a client (the painted page, the Spectrum, every file of web/)
// composes, pages or remembers for itself what its rows, their prices or their pages are is a separation finding
// (doc/architecture/bugs.md, the Spectrum's first run: OR-2410 to OR-2418, OR-2551, OR-1455). Counted by kind and by
// file; each count may only fall, and a kind burnt down to nothing stays at nothing. Held by
// test/small/client-decisions against doc/architecture/mission-22/beta/client-decisions.json.
//   bun scripts/client-decisions.ts [--write]
import { readFileSync, writeFileSync } from 'node:fs';
import { Glob } from 'bun';

export type Counts = Record<string, Record<string, number>>;
export class ClientDecisions {
  static readonly file = 'doc/architecture/mission-22/beta/client-decisions.json';
  static readonly scope = ['web/**/*.{ts,tsx}'];
  // Each kind of decision, by what a client writes to make it.
  // in: the files a kind is counted in, where not every file of web/ (the two clients' own, web/reader).
  static readonly kinds: Record<string, { why: string; at: RegExp; in?: RegExp }> = {
    // OR-2551: a trade's wares matched to its rows, its prices read from its words, its pages counted by the client.
    trade: { why: 'a trade paged, matched to its wares or priced from its words by a client (TradeQuestion, OR-2551)',
      at: /\bWares\.of\(|\bZxGrids\.list\(|\bZxTrade\.(wares|coin)\(|\/[^/\n]*\\d\+[^/\n]*coin[^/\n]*\//g },
    // OR-2062: a fight's hand, the pack or the character's page worked out by a client from the screen, not read from
    // the frame's nodes (SheetTree).
    sheets: { why: 'a fight\'s hand, the pack or a character\'s page composed by a client (SheetTree, OR-2062)',
      at: /\bChoiceList\.(combat|pack|party)\(|\bCharacterSheet\.\w+\(|\bMenuModel\.(carried|character)\(/g },
    // OR-1455: what a grave act says when chosen once, put in a client's own words, not the engine's (Grave.said).
    confirm: { why: 'what a grave act says when chosen once, in a client\'s own words (Grave.said, OR-1455)',
      at: /Choose it again|\bGrave\.asked\(/g },
    // OR-2750: how deep, said in a client's own words beside the engine's (Depth.said).
    depth: { why: 'how deep said in a client\'s own words (Depth.said, OR-2750)', at: /'levels?'\s*:\s*'levels?'|levels? down`/g },
    // OR-2410: what a row before play does (the title's, New Game's, Options', the end of a life's) mapped from its id
    // by a client, not sent as the engine's act (PageRow.act, PageActs).
    'page-rows': { why: 'a row before play done by a client from its id, not its act (PageRow.act, OR-2410)',
      at: new RegExp([/\bid\s*===\s*'(options|quit|back|title|load-file|continue|begin|build|set-out-now)'/.source,
        /\bas (Way|Paused|Beginning)\b/.source, /\bEndingPage\.(again|title)\b/.source, /\brow\.setting\b/.source]
        .join('|'), 'g') },
    // OR-2802: which grave act has been chosen once, remembered by a client, not the session's (Question.armed).
    armed: { why: 'which grave act was chosen once, a client\'s memory, not the session\'s (Question.armed, OR-2802)',
      at: /\bconfirming\b/g },
    // OR-2411: creation's cards paged, and its ways out (Back, Another country, Set out now) drawn, by a client.
    creation: { why: 'creation\'s cards paged or its ways out made by a client (CreationPages, OR-2411)',
      at: /['"](Set out now|Another country)['"]|\(more \+ from\)|\(paging\.page \+ from\)/g },
    // OR-2803, its first slice: the scene's marks (the place's, the map's, each row's, each lens's) read from the
    // frame's menu (Frame.menu), not the question (Question.marks), which is to be the one thing on the frame.
    marks: { why: 'the scene\'s marks read from the frame\'s menu, not the question (Question.marks, OR-2803)',
      at: /\bmenu\??!?\.marks\b/g },
    // Its second: every way from here (PlaceWays) read from the frame's menu, not the question (Question.ways).
    ways: { why: 'the ways from here read from the frame\'s menu, not the question (Question.ways, OR-2803)',
      at: /\bmenu\??!?\.ways\b/g },
    // Its third: the resting scene's menu, the pack and the company's pages read from the frame's menu, or the page's
    // menu built from the frame (MenuModel.build), not drawn from the question (Question.resting and books,
    // QuestionMenu.drawn).
    menu: { why: 'the frame\'s menu read, or the page\'s built from the frame, not drawn from the question '
      + '(QuestionMenu.drawn, OR-2803)', at: /\b(frame|next|was|now)\??!?\.menu\b|\bMenuModel\.build\(/g },
    // OR-2412: which page of a new game's opening is up, counted by a client (AppState.prologue and told), not asked
    // by the engine (Question.opening: OpeningQuestion).
    opening: { why: 'the opening\'s page counted by a client, not the engine\'s question (OpeningQuestion, OR-2412)',
      at: /\b(?:s|state)\.(?:prologue|told)\b|\bprologue\??: /g },
    // OR-2413: what the scene tells (the place, who is about, what came of an act, the way here, the dark's note, the
    // first goal, what has changed) composed by a client from the leaf and the glance, not drawn from the question's
    // telling (Question.told: SceneTold), in the two clients' own files.
    told: { why: 'what the scene tells composed by a client, not drawn from the question (SceneTold, OR-2413)',
      at: new RegExp([/\bleaf\??\.(?:glanced|journey|changed|roll)\b/.source, /\bTold\.(?:first|dark|opened)\(/.source,
        /\bgoalSaid\b|\b(?:s|state)\.opened\b/.source, /\bg\??\.(?:came|changed|goal|life)\b/.source].join('|'), 'g'),
      in: /^web\/reader\// },
  };
  static count(root = '.'): Counts {
    const out: Counts = {};
    const files = this.scope.flatMap(g => [...new Glob(g).scanSync(root)]).filter(f => !/\.test\.tsx?$/.test(f));
    for (const f of [...new Set(files)].sort()) {
      const lines = readFileSync(`${root}/${f}`, 'utf8').split('\n').filter(l => !l.trim().startsWith('//'));
      for (const [kind, { at, in: within }] of Object.entries(this.kinds)) {
        if (within && !within.test(f)) { continue; }
        const n = lines.reduce((a, l) => a + [...l.matchAll(at)].length, 0);
        if (n) { (out[kind] ??= {})[f] = n; }
      }
    }
    return out;
  }
  static total(counts: Counts, kind: string): number {
    return Object.values(counts[kind] ?? {}).reduce((a, n) => a + n, 0);
  }
  static main(args: string[]): number {
    const counts = this.count();
    for (const kind of Object.keys(this.kinds)) {
      console.log(`${kind}: ${this.total(counts, kind)}`);
      for (const [f, n] of Object.entries(counts[kind] ?? {})) { console.log(`${String(n).padStart(5)}  ${f}`); }
    }
    if (args.includes('--write')) {
      const kinds = Object.fromEntries(Object.keys(this.kinds).map(k => [k, counts[k] ?? {}]));
      writeFileSync(this.file, `${JSON.stringify({ about: 'What a client decides that the engine\'s question should '
        + 'say, by kind and by file (scripts/client-decisions.ts); each may only fall (test/small/client-decisions).',
      kinds }, null, 1)}\n`);
      console.log(`written: ${this.file}`);
    }
    return 0;
  }
}

if (import.meta.main) { process.exit(ClientDecisions.main(process.argv.slice(2))); }
