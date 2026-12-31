import { describe, expect, it } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import type { Life } from '../scripts/census/met';
import { MetNight } from '../scripts/census/met-night';
import { AdventureCensus } from '../scripts/adventure-census';
import ratchets from '../ratchets.json';
import { Toward } from './support/toward';

// What the night's sixteen led lives are held to beside what they meet: the lives scripts/census/met-night.ts walks
// (four countries, four callings, a hundred moves each) are read here from its own lines (met.jsonl), so that nothing
// is walked twice. Run by the night's job that walks them ("what led lives meet"); skipped where none are named, and
// red where those named were never read.
//   bun scripts/census/met-night.ts; KYRIE_MET=met.jsonl bun test test/led-lives.test.ts
// - The gold never goes round, nor breaks its contract, nor stops without a word (OR-2430; the owner's play of 1
//   December, a softlock: "stuck in some infinite loop following the gold"): held at none, as over the lives of
//   standings of their own that no one here is made with (test/gold-rounds).
// - On s0 and s4, where the census of adventures entered is kept (OR-8125), its four are led on past the hundred moves
//   until each is in an adventure, or a hundred and twenty moves of open ground are gone: each is given a way toward
//   one, one of four has fallen on the way at most, and three are still at the deep of their own town (Toward). The
//   adventures entered on a country are a ratchet that only rises. A commoner's walk, and a hero's on s7, which are
//   not among these, are test/adventures-entered's.
const from = process.env.KYRIE_MET;
const lives: Life[] = from && existsSync(from) ? MetNight.lives(readFileSync(from, 'utf8')) : [];
const kept = ratchets as unknown as Record<string, { value: number }>;
describe.skipIf(!process.env.KYRIE_MET)('the lives led by night', () => {
  it('are sixteen, each led for some while', () => {
    expect(lives.length).toBe(16);
    expect(lives.filter(l => l.moves < 20).map(l => l.life)).toEqual([]);
  });
  it('are led by gold that never goes round, nor breaks its word, nor stops without one', () => {
    expect(lives.flatMap(l => (l.broken ?? ['its gold was not read']).map(b => `${l.life}: ${b}`))).toEqual([]);
  });
  for (const seed of MetNight.seeds.filter(s => AdventureCensus.seeds.includes(s))) {
    it(`are led into an adventure on ${seed}, who live and are not still at the deep of their own town`, () => {
      const four = lives.filter(l => l.life.startsWith(`${seed} `));
      const said = four.map(({ life, toward: t }) => t ? `${life}: ${t.step} at move ${t.since}, ${t.inside
        ?? `${t.fell ? 'fell' : 'last'} at ${t.at}`}, move ${t.moves}` : `${life}: not read`);
      console.log(said.join('\n'));
      // Every one is given a way toward some adventure, however far it comes; none has all its moves and enters none.
      expect(four.filter(l => (l.toward?.step ?? 'none') === 'none' && !l.toward?.fell), said.join('; ')).toEqual([]);
      const out = four.filter(l => !l.toward?.inside);
      expect(out.filter(l => (l.toward?.moves ?? 0) >= Toward.moves), said.join('; ')).toEqual([]);
      expect(out.filter(l => l.toward?.fell).length, said.join('; ')).toBeLessThanOrEqual(1);
      expect(out.filter(l => !l.toward?.fell).length, said.join('; ')).toBeLessThanOrEqual(3);
      expect(new Set(four.flatMap(l => l.toward?.inside ?? [])).size)
        .toBeGreaterThanOrEqual(kept[`adventure-census.${seed}.entered`]!.value);
    });
  }
});
