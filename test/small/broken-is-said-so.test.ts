import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Glob } from 'bun';
import { DeepRooms } from '../../src/world/deep/deep-rooms';
import { Tiny } from '../support/tiny';

// An act that breaks a thing, or clears it out of the way, says that it is broken or cleared (OR-13154;
// impatient-presser-v3-10, P54 and P148): "Pull the barricade down" answered "Splintered planks surround the
// barricade.", which reads as if it stood. What a change is told by is the state it leaves the thing in, so each such
// state says what has become of the thing.
const verbs = 'Break|Pull|Push|Smash|Tear|Cut|Knock|Topple|Tip|Hack|Kick|Chop|Shatter|Split|Dig|Burn|Pry|Prise|Lever'
  + '|Force|Batter|Snap|Saw|Heave|Wrench|Drag|Roll|Clear';
const broken = new RegExp(`Change \\w+ "((?:${verbs})\\b[^"]*)" from \\w+ to (\\w+)`, 'g');
// What a broken thing is, or a cleared way, said of it as it is now.
const says = new RegExp([String.raw`\b(?:open|ajar|unlocked|unbarred|broken|cracked|burnt|torn|cut|hacked|dug|struck|prised|rolled|lifted|wound`,
  'wedged|loose|off|out|aside|splinters|silent|slack|shards|stain|moves|free|gap)\\b'].join('|'), 'i');
interface Change { file: string; act: string; left: string }
const changes = (): Change[] => {
  const files = [...new Glob('{generation,situations}/**/*.{kyrt,kyr}').scanSync('data')].sort();
  return files.flatMap(file => [...readFileSync(`data/${file}`, 'utf8').matchAll(/ Thing [^\n]*\{\n([^]*?)\n {2}\}/g)]
    .flatMap(([, body]) => [...body!.matchAll(broken)].flatMap(([, act, to]) => {
      const left = new RegExp(`State ${to} "([^"]*)"`).exec(body!)?.[1];
      return left ? [{ file, act: act!, left }] : [];
    })));
};
describe('a thing broken or cleared', () => {
  // No way is said to be clear: "the way across is clear" had been read as a new way, which no page offered (OR-13443;
  // impatient-presser-v3-11, P68). Nor the room: rats had stood in one that was "clear" (OR-14047).
  it('is said to be so by the page of the act, and no way or room is called clear for it', async () => {
    const device = DeepRooms.placed({ kind: 'barricade', label: 'a wall of hymn-boards', seen: 'Hymn-boards are piled here.' }, 'hall', 1);
    const t = await Tiny.start(['Place hall "the hall" is room.', 'Company party "You" of 1 at hall.', ...device, 'Goal false.'].join('\n'),
      { horizon: ['passages', 'probing'], unread: true });
    await t.play('Pull the wall of hymn-boards down');
    expect(t.journey.latest).toContain('The wall of hymn-boards lies in splinters across the floor.');
  }, 20_000);
  it('is told of by what has become of it, wherever a country has one', () => {
    const all = changes();
    expect(all.length).toBeGreaterThan(30);
    expect(all.filter(c => !says.test(c.left))).toEqual([]);
  });
});
