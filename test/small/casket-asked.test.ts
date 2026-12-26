import { describe, expect, it } from 'bun:test';
import type { Choice } from '../../src/presentation/choice-list';
import { DeepRooms } from '../../src/world/deep/deep-rooms';
import { MenuTree } from '../../src/frame/menu-tree';
import { PlaceQuestion } from '../../src/frame/place-question';
import { Narrator } from '../../src/presentation/narrator';
import { ScreenModel } from '../../src/ui/screen-model';
import { Tiny } from '../support/tiny';

// A riddle's answers are asked under the riddle, and nothing on the page tells the right one from the wrong (OR-11892):
// a casket's wrong words alone had been marked a risk, so that the right one, the one act with none, was led by itself
// as the thing to do, its riddle never told (a cold play, 26 December). The casket is the generator's own.
const riddle = 'What has hands but can’t clap?', words = ['Drum', 'Saw', 'Pocket', 'Clock'], right = 'Clock';
const casket = [
  ...DeepRooms.section('casket', { id: 'casket', room: 'hall', breath: '1d4', question: riddle, row: 'words' }),
  ...words.flatMap((word, n) => DeepRooms.section(word === right ? 'right' : 'wrong',
    { id: 'casket', room: 'hall', word, n: String(n), unit: 'word' }))].join('\n');
const start = () => Tiny.start(`
  Place hall "the hall" is room.
  Place porch "the porch" is room.
  Passage arch "the arch" is path between hall and porch.
  Company party "You" of 1 at hall.
  ${casket}
  Goal false.`, { horizon: ['belongings', 'probing'], party: [{ name: 'Hild', raceId: 'human', classId: 'warrior' }] });
const frame = (t: Tiny) => {
  const screen = ScreenModel.build(t.campaign), told = { screen, leaf: Narrator.leaf(t.campaign, screen) };
  return { ...told, menu: MenuTree.of(told) };
};
const rows = (t: Tiny) => PlaceQuestion.of(frame(t))!.rows;
const word = (label: string) => words.find(w => label.includes(`“${w}”`));

describe('a casket\'s riddle', () => {
  it('is one row of the scene, none of its answers led or offered before it is read', async () => {
    const t = await start(), all = rows(t);
    expect(all.filter(c => word(c.label))).toEqual([]);
    expect(all.map(c => c.id)).toContain('t__casket#look');
  });
  it('is read whole, its answers under it, every one asked alike', async () => {
    const f = frame(await start()), asked = [0, 1].map(n => PlaceQuestion.asking(f, 't__casket#look', n)!);
    expect(asked[0]!.says).toContain(riddle);
    const answers = asked.flatMap(p => p.rows).filter(c => word(c.label));
    expect(answers.map(c => word(c.label)).sort()).toEqual([...words].sort());
    expect(answers[0]!.grave).toBeTruthy();
    // Whatever else a row says of itself but its own word, all four say the same.
    const drawn = (c: Choice) => JSON.stringify([c.grave, c.risk, c.marks, c.note, c.about, c.teaches, c.own]);
    expect(new Set(answers.map(drawn)).size).toBe(1);
  });
  it('keeps a wrong word down, the rest still asked alike', async () => {
    const t = await start();
    await t.perform('t__casket_word0');
    expect(t.journey.choices().flatMap(c => word(c.label) ?? []).sort()).toEqual(['Clock', 'Pocket', 'Saw']);
  });
});
