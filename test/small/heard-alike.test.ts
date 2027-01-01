import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Tiny } from '../support/tiny';
import { TerminalScene } from '../../src/cli/terminal-scene';
import { HeardAlike } from '../../src/presentation/heard-alike';
import { SceneTold } from '../../src/frame/scene-told';
import { Typography } from '../../src/presentation/typography';
import { DeepSounds } from '../../src/world/deep/deep-sounds';
import type { DeepLayout, DeepRoom } from '../../src/world/deep/deep-layout';

// What is heard alike from two rooms is one telling that names both (OR-12580). The monk's bone hall lies between the
// long gallery and the mourners' hall, the dead in each: "Cold air comes out of the long gallery. Something in there
// breathes out, and never breathes in." was told, and the same two sentences again of the other. Each is a something of
// its own hall: the second hall is named after it, by itself (OR-14391). The generator's own
// sounds (DeepSounds), for a hall between two rooms of one kind of band.
const room = (id: string): DeepRoom => ({ id, level: 0, role: id, x: 0, y: 0, name: id, scene: '', lit: true });
const layout: DeepLayout = { site: 'stair', levels: [{ id: 'halls', index: 0, name: 'the halls', flooded: false,
  rooms: [room('hall'), room('gallery'), room('mourners')] }],
links: [{ id: 'long_way', a: 'hall', b: 'gallery', kind: 'passage', name: 'the long way', minutes: 2 },
  { id: 'low_way', a: 'hall', b: 'mourners', kind: 'passage', name: 'the low way', minutes: 2 }] };
const band = (id: string, at: string, temperament = 'savage') =>
  DeepSounds.lines(layout, { id, room: at, temperament, kind: 'undead' });
const world = (sounds: string[]) => `
  Place mouth "the mouth" is room underground.
  Place hall "the bone hall" is room underground.
  Place gallery "the long gallery" is room underground.
  Place mourners "the mourners' hall" is room underground.
  Passage way_in "the way in" is path between mouth and hall.
  Passage long_way "the long way" is path between hall and gallery.
  Passage low_way "the low way" is path between hall and mourners.
  Observe hall_scene at hall when true "A long hall of niches.".
  Person dead "the restless dead" at gallery { Role "the gallery's dead". Species zombie. Numbers 3. Level 1. Lair gallery. }
  Person mourning "the mourning dead" at mourners { Role "the hall's dead". Species zombie. Numbers 2. Level 1. Lair mourners. }
  Company party "You" of 1 at mouth.
${sounds.join('\n')}
  Goal false.`;
const terminal = (t: Tiny) => {
  const scene = new TerminalScene();
  scene.lines(t.screen, t.leaf, 'arrive');
  return scene.told.at(-1)!.lines.map(l => Typography.curl(l));
};
// The terminal's lines and the scene every other client draws, on coming into the hall.
const come = async (sounds: string[]) => {
  const t = await Tiny.start(world(sounds), { horizon: ['inhabitants', 'canon'],
    party: [{ name: 'Edwy', raceId: 'human', classId: 'monk' }], unread: true });
  await t.perform('go(t__way_in,t__hall)');
  const scene = SceneTold.of({ screen: t.screen, leaf: t.leaf, subjects: [] });
  const page = scene.flatMap(p => p.kind === 'setting' ? [...p.lines, ...p.held] : p.kind === 'life' ? [p.text] : []);
  return { terminal: terminal(t).join(' '), page: page.map(l => Typography.curl(l)).join(' ') };
};
const times = (text: string, words: string) => text.split(words).length - 1;

describe('what is heard alike from two rooms', () => {
  it('is told once, naming both, in the terminal and on the page', async () => {
    const { terminal, page } = await come([...band('dead', 'gallery'), ...band('mourning', 'mourners')]);
    const both = ['Cold air comes out of the long gallery.', 'Cold air comes out of the mourners’ hall too.'];
    for (const told of [terminal, page]) {
      expect([...both, 'Something in there breathes out'].map(x => times(told, x))).toEqual([1, 1, 1]);
    }
  });
  it('stays two tellings where the two are not alike', async () => {
    const { terminal } = await come([...band('dead', 'gallery'), ...band('mourning', 'mourners', 'territorial')]);
    expect(terminal).toContain('Cold air comes out of the long gallery.');
    expect(terminal).toContain('Something is moving in the mourners’ hall.');
  });
  // By the words as they were written (the definition's), the room's name as the company has it.
  const heard = (text: string, ...names: string[]) => {
    const defs = names.map((_, i) => ({ id: `s${i}`, aspect: 'sound', when: { kind: 'true' }, text: text.replace('?', `{r${i}}`) }));
    return HeardAlike.joined(names.map((name, i) => ({ id: `s${i}`, text: text.replace('?', name) })),
      new Map(defs.map(d => [d.id, d])) as never).map(l => l.text);
  };
  it('is joined by "or" where it denies, and never where the room is what the verb is of', () => {
    expect(heard('No sound comes from ?.', 'the crypt', 'the well-room')).toEqual(['No sound comes from the crypt or the well-room.']);
    expect(heard('You hear breathing in ?. It stops when you stop.', 'the crypt', 'the well-room', 'the stair'))
      .toEqual(['You hear breathing in the crypt, the well-room and the stair. It stops when you stop.']);
    expect(heard('Suddenly ? hums.', 'the crypt', 'the well-room')).toHaveLength(2);
  });
  // Every sound the rules know, of two rooms: one being is told of in one room at a time (OR-14391: "Someone is in the
  // oubliette under the mill and the mill yard …, and has stopped to listen.", of a captain in the one and his rider in
  // the other).
  it('puts no one being in two rooms, whatever is heard of it', () => {
    const rules = readFileSync(join(import.meta.dir, '../../data/rules/inhabitants.kyr'), 'utf8');
    const sounds = [...rules.matchAll(/ as sound when comesBeside\([^)]*\) "([^"]*)"/g)].map(m => m[1]!.replace('{?q}', '?'));
    expect(sounds.length).toBeGreaterThan(15);
    const ones = sounds.filter(t => /\b(some(one|thing)|a hoof|a large body)\b/i.test(t));
    const told = ones.map(t => heard(t, 'the crypt', 'the well-room').join(' '));
    expect(told.filter(t => /the crypt and the well-room/.test(t) || !t.includes('the well-room'))).toEqual([]);
    expect(told).toContain('Someone is in the crypt, and has stopped to listen. Someone else is in the well-room.');
    expect(told).toContain('Something is moving in the crypt. It stops when you stop. Something else is moving in the well-room.');
    expect(told).toContain('From the crypt comes the sound of a large body moving, in no hurry. From the well-room comes the same.');
    expect(heard('Someone is in ?, and has stopped to listen.', 'the crypt', 'the stair', 'the well-room')).toEqual(
      ['Someone is in the crypt, and has stopped to listen. Someone else is in the stair. Someone else is in the well-room.']);
  });
});
