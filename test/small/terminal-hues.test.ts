import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Keyed } from '../support/keyed';
import { TerminalWalk } from '../../src/cli/terminal-walk';
import { WalkStyle } from '../../src/cli/walk-style';
import { TerminalColour } from '../../src/cli/terminal-colour';

// The terminal paints a hue only on an Atlas indicator (the owner, 6 December; OR-7703): the thin mark (▎) and the
// pip (▌), and the Atlas's one shade on its sure mark (▪). Every other word is in the stage's neutral inks (ivory,
// dim, faint) or the host's own. A seeded walk, by keys in true colour and in 256, and headless in true colour, each
// SGR colour it writes read with the characters it paints.
const yard = `
  Place reedham "Reedham" is settlement.
  Place yard "the inn-yard" is room within reedham outdoors.
  Place bridge "the bridge over the Reed" is room within reedham outdoors.
  Passage yard_bridge "the bridge road" is path between yard and bridge.
  Company party "You" of 1 at yard.
  Objective father when true "Your father went out by {bridge} with the cart.".
  Goal false.`;
const esc = String.fromCharCode(27), sgr = new RegExp(`${esc}\\[([0-9;]*)m|([^${esc}])`, 'g');
const marks = new Set(['▎', '▌', '▪']);
const cube = (v: number) => v < 48 ? 0 : v < 115 ? 1 : Math.min(5, Math.floor((v - 35) / 40));
const neutral256 = new Set(Object.values(TerminalColour.inks)
  .map(([r, g, b]) => 16 + 36 * cube(r) + 6 * cube(g) + cube(b)));
const inks = new Set(Object.values(TerminalColour.inks).map(c => c.join(';')));
const grey = (r: number, g: number, b: number) => inks.has(`${r};${g};${b}`) || (r === g && g === b);
const isGrey256 = (n: number) => n >= 232 || neutral256.has(n) || (n >= 16 && (() => {
  const c = n - 16; return Math.floor(c / 36) === Math.floor(c / 6) % 6 && Math.floor(c / 6) % 6 === c % 6;
})());
// Each character painted in a hue, with the code that painted it.
function hues(text: string): string[] {
  const found: string[] = [];
  let hue: string | undefined;
  for (const m of text.matchAll(sgr)) {
    if (m[2] !== undefined) {
      if (hue && m[2].trim() && !marks.has(m[2])) { found.push(`${hue} on "${m[2]}"`); }
      continue;
    }
    const p = (m[1] || '0').split(';').map(Number);
    for (let i = 0; i < p.length; i++) {
      const c = p[i]!;
      if (c === 0 || c === 39) { hue = undefined; }
      else if (c === 38 && p[i + 1] === 2) {
        const [r, g, b] = p.slice(i + 2, i + 5) as [number, number, number];
        hue = grey(r, g, b) ? undefined : `38;2;${r};${g};${b}`; i += 4;
      } else if (c === 38 && p[i + 1] === 5) { hue = isGrey256(p[i + 2]!) ? undefined : `38;5;${p[i + 2]}`; i += 2; }
      else if ((c >= 30 && c <= 37) || (c >= 90 && c <= 97) || (c >= 40 && c <= 47) || (c >= 100 && c <= 107)) {
        hue = `${c}`;
      } else if (c === 48) { hue = `48;…`; }
    }
  }
  return found;
}
async function coloured<T>(run: () => Promise<T>): Promise<T> {
  const before = { ...process.env };
  delete process.env.NO_COLOR; process.env.FORCE_COLOR = '1'; process.env.COLORTERM = 'truecolor';
  try { return await run(); } finally {
    for (const k of ['NO_COLOR', 'FORCE_COLOR', 'COLORTERM']) {
      if (before[k] === undefined) { delete process.env[k]; } else { process.env[k] = before[k]; }
    }
  }
}
async function keyed(depth: 'true' | '256') {
  const t = await Tiny.start(yard, { horizon: [] });
  const k = await coloured(() => Keyed.play(t.session, keys, { shows: { depth, unicode: true } }));
  const painted = [...k.frames.flatMap(f => f.raw), ...k.said].join('\n');
  expect(painted).toMatch(new RegExp(`${esc}\\[38;[25];[0-9;]+m▎`));
  expect(hues(painted)).toEqual([]);
}
// The rest unfolded and a wait taken; then the aim taken up by the aims' own key (28 December, DR-510: the way it goes
// by and "Take up this aim" are one row), so that its way is marked.
const keys = ['down', 'down', 'up', 'return', 'down', 'return', 'down', 'down', 'return', 'escape', 'a', 'return'];

describe('the terminal\'s hues (OR-7703)', () => {
  it('reads a hue off an indicator, and refuses it', () => {
    expect(hues('\x1b[38;2;121;174;247m▎\x1b[0m \x1b[38;2;236;230;217mAsk\x1b[39m')).toEqual([]);
    expect(hues('\x1b[38;2;200;160;60mFollowing\x1b[39m')).toEqual(['38;2;200;160;60 on "F"', ...'ollowing'
      .split('').map(c => `38;2;200;160;60 on "${c}"`)]);
    expect(hues('\x1b[31mwait\x1b[0m').length).toBe(4);
  });
  it('paints a hue only on an indicator, played by keys in true colour', () => keyed('true'));
  it('paints a hue only on an indicator, played by keys in 256 colour', () => keyed('256'));
  it('paints a hue only on an indicator, walked headless in true colour', async () => {
    const t = await Tiny.start(yard, { horizon: [] });
    const walked = await coloured(() => TerminalWalk.run(t.session,
      WalkStyle.scripted(['look', 'follow 1', 'look', 'wait', 'look'])));
    const painted = walked.transcript.join('\n');
    expect(painted).toContain('\x1b[38;');
    expect(hues(painted)).toEqual([]);
  });
});
