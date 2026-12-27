import { expect, it } from 'bun:test';
import animals from '../../data/catalog/animals.json';
import monsters from '../../data/catalog/monsters.json';
import { GlanceLines } from '../../src/presentation/glance-lines';
import { Sentences } from '../../src/presentation/sentences';

// What a creature looks like is said by its first clause as it is met, and never by half of one: "A heavy man-shaped
// body of worked stuff (clay." had stood on the page over the wood golem (impatient-presser-v3-4, P84; OR-10882).
it('cuts no creature\'s looks inside its brackets', () => {
  const species = Object.values(monsters.species as unknown as Record<string, { looks?: string }>);
  const looks = species.flatMap(m => m.looks ?? []);
  expect(looks.length).toBeGreaterThan(50);
  const cut = looks.map(l => GlanceLines.clause(Sentences.split(l)[0]!));
  expect(cut.filter(l => l.split('(').length !== l.split(')').length)).toEqual([]);
  expect(cut).toContain('A heavy man-shaped body of worked stuff (clay, stone, iron)');
});
// Nor between two words for one thing: "A towering grey beast with thick." had stood of "thick, rocky skin", and
// "with a pointed" of a hedgehog's snout. A record is written so that its first clause stands alone (25 December).
it('ends no creature\'s looks on a word that waits for the next', () => {
  const all = [monsters.species, animals.species] as unknown as Record<string, { name: string; looks?: string }>[];
  const kinds = all.flatMap(s => Object.values(s)).filter(k => k.looks);
  const cut = kinds.map(k => GlanceLines.clause(Sentences.split(k.looks!)[0]!, k.name.toLowerCase().split(' ').at(-1)));
  const loose = 'an?|and|with|thick|thin|large|big|small|long|short|tall|pointed|sharp|heavy|pale|dark|bright|eyeless';
  const waits = new RegExp(`\\b(?:${loose}|horned head)$`);
  expect(cut.filter(l => waits.test(l))).toEqual([]);
  // Nor on a sentence of its own: "locatahs. Each is this humanoid is slender" (the second outings, OR-12512).
  expect(cut.filter(l => /^(this|these|it|its) /i.test(l))).toEqual([]);
  expect([cut.length > 120, cut.filter(l => /\bmarsh\b/.test(l))]).toEqual([true, []]);
});
// Nor is a place recalled by a sentence set by a thing it does not name: come back to, the shrine had said only
// "Offerings of salt lie before it", the landing "The town climbs behind it" (a blind player, 27 December: OR-12609).
it('recalls a place by a sentence that stands alone', () => {
  const of = (text: string) => [1, 2, 3].map(n => GlanceLines.recalled(text, n));
  const altar = 'A slab of old stone: the altar of Nodens.', roof = 'The thatch lets rain in, and a bucket stands under the drip.';
  expect(of(`${altar} Offerings of salt lie before it. ${roof}`)).toEqual([altar, roof, altar]);
  expect(of(`${altar} The town climbs behind it.`)).toEqual([altar, altar, altar]);
  expect(of(`${altar} A well stands there with a bucket beside it.`)[1]).toBe('A well stands there with a bucket beside it.');
  // Nor by one that leans on the first by any other word: "Walkways run between them a hand above the surface", of
  // pillars the page had not told of (six second outings, 27 December: OR-12528).
  const pillars = 'A forest of pillars stands in the water.', head = 'On one walkway lies a bronze head off a staff.';
  expect(of(`${pillars} Walkways run between them a hand above the surface. ${head}`)).toEqual([pillars, head, pillars]);
  expect(of(`${pillars} Oak props hold its roof every few paces.`)).toEqual([pillars, pillars, pillars]);
});
