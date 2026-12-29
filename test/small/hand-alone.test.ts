import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Glob } from 'bun';

// Nothing on the page is shown, hidden or moved by a hand alone, and nothing blinks or comes and goes by itself
// (DR-546, OR-13518; the owner, 29 December: "in general _nothing_ should flicker or show only on hover; we should be
// very thoughtful about interaction design like that"). A census of the page's sheets and of its parts, in three lists:
// the rules under a hand that change what is seen or where it stands (a hand may light a thing, by its ink, its ground
// and its edge); the parts that hear a hand come over them before it presses; and the animations that repeat, or take
// a thing away once it has been read. Each is mended, or is named here with why; a name that no longer stands is struck
// out, and the count of them only falls. (What lays a box out again is hover-holds-layout's, for the keys as well.)
class HandAlone {
  // The hand over a thing, in a sheet: hovering, and the marks the page puts on what a hand is over.
  static readonly hand = /:hover|\[data-considered|\.pointed\b/;
  static readonly shows = /^(opacity|visibility|display|content|clip-path|transform|translate|scale|rotate|z-index)$/;
  static readonly hears = new RegExp('onMouse(Enter|Over|Move|Leave)|onPointer(Enter|Over|Leave)'
    + "|'pointer(over|enter|leave)'|'mouse(enter|over|leave)'");
  static sheets(): { file: string; css: string }[] {
    return this.files('css').map(file => ({ file, css: this.read(file).replace(/\/\*[\s\S]*?\*\//g, '') }));
  }
  static files(kind: string): string[] {
    return [...new Glob(`**/*.${kind}`).scanSync('web/reader')].sort();
  }
  // Each file read once, for the four kinds.
  private static readonly kept = new Map<string, string>();
  static read(file: string): string {
    const text = this.kept.get(file) ?? readFileSync(`web/reader/${file}`, 'utf8');
    this.kept.set(file, text);
    return text;
  }
  static *rules(css: string): Generator<{ selector: string; body: string }> {
    for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      yield { selector: m[1]!.trim().replace(/\s+/g, ' '), body: m[2]! };
    }
  }
  static under(css: string): string[] {
    return [...this.rules(css)].filter(r => this.hand.test(r.selector)
      && r.body.split(';').some(d => this.shows.test(d.split(':')[0]!.trim()))).map(r => r.selector);
  }
  // The keyframes that end with a thing unseen, and every rule that runs one of them or repeats any.
  static goes(css: string): string[] {
    const gone = [...css.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)/g)]
      .filter(m => /(?:to|100%)\s*\{[^}]*(?:opacity:\s*0\b|visibility:\s*hidden)/.test(m[2]!)).map(m => m[1]!);
    return [...this.rules(css.replace(/@keyframes\s+[\w-]+\s*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, ''))].filter(r => {
      const run = /(?:^|;)\s*animation\s*:([^;]+)/.exec(r.body)?.[1] ?? '';
      return /\binfinite\b/.test(run) || gone.some(name => new RegExp(`(^|\\s)${name}(\\s|$)`).test(run));
    }).map(r => r.selector);
  }
  static readonly found = {
    rules: () => HandAlone.sheets().flatMap(s => HandAlone.under(s.css).map(x => `${s.file} | ${x}`)),
    parts: () => HandAlone.having(HandAlone.hears),
    goes: () => HandAlone.sheets().flatMap(s => HandAlone.goes(s.css).map(x => `${s.file} | ${x}`)),
    ticks: () => HandAlone.having(/\bsetInterval\(/),
  };
  static having(what: RegExp): string[] {
    return [...this.files('ts'), ...this.files('tsx')].filter(f => what.test(this.read(f))).sort();
  }
}
type Kind = keyof typeof HandAlone.found;
// Where the hand is the keys' own cursor: it comes to a choice as they do, and the choice it is on is said in the one
// line kept for that. Some choice is always the one said, so that the line is never empty; a first press reads it too.
const cursor = 'the hand is the cursor, as the keys are: the choice come to last is the one said';
const named: Record<Kind, Record<string, string>> = {
  rules: {
    'books.css | [data-books].book-page .rows > li:hover > .book-peek':
      'the books\' own card over a linked entry (DR-507, DR-546): its row opens the entry, which says it whole',
    'creation.css | .wheel-emblem[data-considered]:not([data-front])':
      'an emblem in sight at rest, its light brought up as the hand or the keys come to it',
    'rest.css | .rail-mark[data-names]:hover::after, .rail-mark[data-names]:focus-visible::after':
      'the owner asked that a hover name a mark (OR-8537); pressed, its lens says as much at its head',
  },
  parts: {
    'begin-menu.tsx': cursor, 'title-page.tsx': cursor, 'spectrum/zx-rows.tsx': cursor, 'stage/wayfinder.tsx': cursor,
    'creation/calling-wheel.tsx': cursor, 'creation/composed-row.tsx': cursor, 'creation/creation-cards.tsx': cursor,
    'creation/draw-spread.tsx': cursor, 'creation/observatory.tsx': cursor,
    'stage/glance.tsx': 'the more there is to say of a way (how long, why it is shut); the aim\'s until one is come to',
    'stage/fight-moves.tsx': 'a move\'s help, kept until another is come to (OR-7182); its row says its stake at rest',
    'stage/choice-row.tsx': 'the row hands on what its page asks to hear, and hears nothing itself',
    'board/board-hand.ts': 'a place\'s name on the map, which a press on the place says as well: all of them at once hid the land',
    'card-tilt.ts': 'the owner asked for a card\'s slight turn (OR-8188): its face leans, and no word of it moves',
    'held-press.tsx': 'a hold let go of when the hand leaves it',
  },
  goes: {
    'book.css | .board-sign.found i::after, .board-town.found::after': 'once, about a place just found, whose sign stays',
    'creation.css | .obs-drift': 'the sky\'s own turning, seven minutes across: nothing is seen to move',
    'frame.css | .ambient.ambient-was': 'one painting giving way to the next, once',
    'frame.css | .ident': 'the studio\'s mark before the title, once', 'frame.css | .ident .ring-out': 'the studio\'s mark, once',
    'stage.css | .toast-line > span': 'a word of news, kept in the log when it has gone',
  },
  ticks: {
    'author-link.ts': 'draws nothing: an author\'s page asks whether its files have changed',
    'engine-watchdog.ts': 'draws nothing: whether the engine still answers', 'flight-watch.ts': 'draws nothing: the flight record',
    'spectrum/zx-embers.tsx': 'the embers, the one thing that moves behind a page (DR-047)',
    'spectrum/zx-juice.ts': 'a few steps in answer to a press, and then still',
    'spectrum/zx-rows.tsx': 'the gradient of several opportunities, allowed to flow (the owner, 1 December), once in 12 seconds',
  },
};

describe('nothing shows only under a hand, or comes and goes by itself', () => {
  const kinds = Object.keys(named) as Kind[], found = kinds.map(k => ({ k, all: HandAlone.found[k]() }));
  it('shows, hides and moves nothing under a hand alone, and has nothing blink or go, but what is named here with why', () => {
    expect(found.flatMap(({ k, all }) => all.filter(x => !(x in named[k])).map(x => `${k}: ${x}`))).toEqual([]);
  });
  it('keeps no name that no longer stands', () => {
    expect(found.flatMap(({ k, all }) => Object.keys(named[k]).filter(x => !all.includes(x)))).toEqual([]);
  });
  it('names no more of them than it did', () => {
    // Only ever lowered (29 December: 3 rules, 15 parts, 6 that go and 6 that tick, of 14, 19, 10 and 6).
    expect(kinds.reduce((n, k) => n + Object.keys(named[k]).length, 0)).toBeLessThanOrEqual(30);
  });
  it('reads one where it is (the census is not blind)', () => {
    expect(HandAlone.under('.a:hover .b { opacity: 1; } .c:hover { color: red; } .d:not(:hover) { display: none; }'))
      .toEqual(['.a:hover .b', '.d:not(:hover)']);
    expect(HandAlone.goes('@keyframes out { to { opacity: 0; } } @keyframes in { from { opacity: 0; } }'
      + '.a { animation: out 1s; } .b { animation: in 1s; } .c { animation: in 2s infinite; }')).toEqual(['.a', '.c']);
  });
});
